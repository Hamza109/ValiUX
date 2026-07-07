import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe, HttpException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import request from 'supertest';
import { sign } from 'jsonwebtoken';
import { AuthController } from '../../src/modules/auth/auth.controller';
import { AuthService } from '../../src/modules/auth/auth.service';
import { FigmaController } from '../../src/modules/figma/figma.controller';
import { FigmaConnectionService } from '../../src/modules/figma/figma-connection.service';
import { ValidationController } from '../../src/modules/validation/validation.controller';
import { ValidationService } from '../../src/modules/validation/validation.service';
import { ReportController } from '../../src/modules/report/report.controller';
import { ReportService } from '../../src/modules/report/report.service';
import { RolesGuard } from '../../src/common/guards/roles.guard';
import { HealthController } from '../../src/modules/health/health.controller';
import { AuthGuard } from '../../src/common/guards/auth.guard';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../src/common/interceptors/response-envelope.interceptor';
import { validationExceptionFactory } from '../../src/common/pipes/validation-exception.factory';
import { AUTH_ADAPTER } from '../../src/modules/auth/adapters/auth-adapter.interface';
import { TokenRevocationRepository } from '../../src/infrastructure/database/repositories/token-revocation.repository';

describe('Session Protection (integration)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  const mockAdapter = {
    authenticate: jest.fn().mockResolvedValue({
      user: { id: 'u1', email: 'a@b.com', displayName: 'Test User' },
      roles: ['user'],
    }),
  };
  const mockRevocation = {
    isRevoked: jest.fn().mockResolvedValue(false),
    revoke: jest.fn().mockResolvedValue(undefined),
  };
  const mockValidationService = {
    listForUser: jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 }),
    getJobForUser: jest.fn().mockRejectedValue({
      getStatus: () => 501,
      getResponse: () => ({ code: 'NOT_IMPLEMENTED', message: 'stub' }),
    }),
    createForUser: jest.fn().mockRejectedValue(
      new HttpException(
        {
          code: 'FIGMA_NOT_CONNECTED',
          message: 'Connect your Figma account in Settings before submitting a validation.',
        },
        400,
      ),
    ),
  };
  const mockReportService = {
    getReportForUser: jest.fn().mockRejectedValue({
      getStatus: () => 501,
      getResponse: () => ({ code: 'NOT_IMPLEMENTED', message: 'stub' }),
    }),
    exportReportForUser: jest.fn().mockRejectedValue({
      getStatus: () => 501,
      getResponse: () => ({ code: 'NOT_IMPLEMENTED', message: 'stub' }),
    }),
  };
  const mockFigmaConnectionService = {
    getStatus: jest.fn().mockResolvedValue({
      connected: false,
      status: null,
      lastVerifiedAt: null,
    }),
    connect: jest.fn(),
    disconnect: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        JwtModule.register({
          secret: 'test-secret',
          signOptions: { expiresIn: 3600 },
        }),
      ],
      controllers: [
        AuthController,
        HealthController,
        FigmaController,
        ValidationController,
        ReportController,
      ],
      providers: [
        AuthService,
        AuthGuard,
        RolesGuard,
        Reflector,
        { provide: ValidationService, useValue: mockValidationService },
        { provide: ReportService, useValue: mockReportService },
        { provide: FigmaConnectionService, useValue: mockFigmaConnectionService },
        { provide: AUTH_ADAPTER, useValue: mockAdapter },
        { provide: TokenRevocationRepository, useValue: mockRevocation },
        {
          provide: ConfigService,
          useValue: { get: (key: string, def?: unknown) => (key === 'JWT_EXPIRES_IN' ? 3600 : def) },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        exceptionFactory: validationExceptionFactory,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());
    app.useGlobalGuards(app.get(AuthGuard));
    await app.init();
    jwtService = moduleRef.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockRevocation.isRevoked.mockResolvedValue(false);
  });

  function authHeader() {
    const token = jwtService.sign({
      sub: 'u1',
      email: 'a@b.com',
      displayName: 'Test User',
      roles: ['user'],
      jti: 'jti-test',
    });
    return `Bearer ${token}`;
  }

  it('GET /auth/me returns 401 without token', async () => {
    await request(app.getHttpServer()).get('/v1/auth/me').expect(401);
  });

  it('GET /auth/me returns 200 with valid token', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', authHeader())
      .expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual({
      id: 'u1',
      email: 'a@b.com',
      displayName: 'Test User',
      roles: ['user'],
    });
  });

  it('login user matches GET /auth/me profile', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ email: 'a@b.com', password: 'password123' })
      .expect(201);
    const token = loginRes.body.data.accessToken;
    const meRes = await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(meRes.body.data).toEqual(loginRes.body.data.user);
  });

  it('GET /health succeeds without auth', async () => {
    await request(app.getHttpServer()).get('/v1/health').expect(200);
  });

  it('POST /auth/login succeeds without auth', async () => {
    await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ email: 'a@b.com', password: 'password123' })
      .expect(201);
  });

  it('figma connection returns 401 without auth and 200 metadata with auth', async () => {
    await request(app.getHttpServer()).get('/v1/figma/connection').expect(401);
    const res = await request(app.getHttpServer())
      .get('/v1/figma/connection')
      .set('Authorization', authHeader())
      .expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual({
      connected: false,
      status: null,
      lastVerifiedAt: null,
    });
  });

  it('validation routes return 401 without auth; list returns 200 with auth', async () => {
    await request(app.getHttpServer()).get('/v1/validations').expect(401);
    await request(app.getHttpServer())
      .get('/v1/validations')
      .set('Authorization', authHeader())
      .expect(200);
    await request(app.getHttpServer()).post('/v1/validations').expect(401);
    await request(app.getHttpServer())
      .post('/v1/validations')
      .set('Authorization', authHeader())
      .expect(400);
  });

  it('report routes return 401 without auth and 501 with auth', async () => {
    mockReportService.getReportForUser.mockRejectedValue(
      new HttpException({ code: 'NOT_IMPLEMENTED', message: 'stub' }, 501),
    );
    mockReportService.exportReportForUser.mockRejectedValue(
      new HttpException({ code: 'NOT_IMPLEMENTED', message: 'stub' }, 501),
    );
    await request(app.getHttpServer()).get('/v1/reports/r1').expect(401);
    await request(app.getHttpServer())
      .get('/v1/reports/r1')
      .set('Authorization', authHeader())
      .expect(501);
    await request(app.getHttpServer()).get('/v1/reports/r1/export').expect(401);
    await request(app.getHttpServer())
      .get('/v1/reports/r1/export')
      .set('Authorization', authHeader())
      .expect(501);
  });

  it('revoked token returns 401 on protected endpoint', async () => {
    mockRevocation.isRevoked.mockResolvedValue(true);
    await request(app.getHttpServer())
      .get('/v1/validations')
      .set('Authorization', authHeader())
      .expect(401);
  });

  it('expired token returns 401 on protected endpoint', async () => {
    const expiredToken = sign(
      {
        sub: 'u1',
        email: 'a@b.com',
        displayName: 'Test User',
        roles: ['user'],
        jti: 'expired-jti',
        exp: Math.floor(Date.now() / 1000) - 60,
      },
      'test-secret',
    );
    await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);
  });
});
