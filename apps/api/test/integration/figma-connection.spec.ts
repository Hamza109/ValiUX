import { Test, TestingModule } from '@nestjs/testing';
import {
  INestApplication,
  UnprocessableEntityException,
  ValidationPipe,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import request from 'supertest';
import { randomBytes } from 'crypto';
import { API_ERROR_CODES } from '@ux-validator/shared-types';
import { FIGMA_CONNECTOR, MockFigmaConnector } from '@ux-validator/figma-connector';
import { AuthController } from '../../src/modules/auth/auth.controller';
import { AuthService } from '../../src/modules/auth/auth.service';
import { FigmaController } from '../../src/modules/figma/figma.controller';
import { FigmaConnectionService } from '../../src/modules/figma/figma-connection.service';
import { RolesGuard } from '../../src/common/guards/roles.guard';
import { AuthGuard } from '../../src/common/guards/auth.guard';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../src/common/interceptors/response-envelope.interceptor';
import { validationExceptionFactory } from '../../src/common/pipes/validation-exception.factory';
import { AUTH_ADAPTER } from '../../src/modules/auth/adapters/auth-adapter.interface';
import { TokenRevocationRepository } from '../../src/infrastructure/database/repositories/token-revocation.repository';
import { FigmaConnectionRepository } from '../../src/infrastructure/database/repositories/figma-connection.repository';
import { TokenVaultService } from '../../src/common/services/token-vault.service';
import type { FigmaConnectionEntity } from '../../src/infrastructure/database/entities/figma-connection.entity';

describe('Figma Connection (integration)', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  const encryptionKey = randomBytes(32).toString('base64');
  const store = new Map<string, FigmaConnectionEntity>();

  const mockRepo = {
    findByUserId: jest.fn(async (userId: string) => store.get(userId) ?? null),
    upsert: jest.fn(
      async (
        userId: string,
        encryptedToken: string,
        status: 'active' | 'revoked' | 'expired',
        lastVerifiedAt: Date,
      ) => {
        const existing = store.get(userId);
        const row: FigmaConnectionEntity = {
          id: existing?.id ?? `conn-${userId}`,
          userId,
          tokenVaultRef: encryptedToken,
          connectionStatus: status,
          lastVerifiedAt,
          createdAt: existing?.createdAt ?? new Date(),
          updatedAt: new Date(),
        };
        store.set(userId, row);
        return row;
      },
    ),
    deleteByUserId: jest.fn(async (userId: string) => {
      store.delete(userId);
    }),
  };

  const mockAdapter = {
    authenticate: jest.fn().mockResolvedValue({
      user: { id: 'u1', email: 'a@b.com', displayName: 'Test User' },
      roles: ['user'],
    }),
  };
  const mockRevocation = {
    isRevoked: jest.fn().mockResolvedValue(false),
    revoke: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        JwtModule.register({ secret: 'test-secret', signOptions: { expiresIn: 3600 } }),
      ],
      controllers: [AuthController, FigmaController],
      providers: [
        AuthService,
        AuthGuard,
        RolesGuard,
        Reflector,
        FigmaConnectionService,
        TokenVaultService,
        { provide: FigmaConnectionRepository, useValue: mockRepo },
        { provide: FIGMA_CONNECTOR, useClass: MockFigmaConnector },
        { provide: AUTH_ADAPTER, useValue: mockAdapter },
        { provide: TokenRevocationRepository, useValue: mockRevocation },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string, def?: unknown) => {
              if (key === 'FIGMA_TOKEN_ENCRYPTION_KEY') return encryptionKey;
              if (key === 'JWT_EXPIRES_IN') return 3600;
              return def;
            },
          },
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
    moduleRef.get(TokenVaultService).onModuleInit();
    await app.init();
    jwtService = moduleRef.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    store.clear();
    jest.clearAllMocks();
    mockRevocation.isRevoked.mockResolvedValue(false);
  });

  function authHeader(sub = 'user-a') {
    const token = jwtService.sign({
      sub,
      email: 'a@b.com',
      displayName: 'Test User',
      roles: ['user'],
      jti: `jti-${sub}`,
    });
    return `Bearer ${token}`;
  }

  it('PUT with valid PAT returns 200 active metadata', async () => {
    const pat = 'figd_valid_integration_token';
    const res = await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: pat })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.connected).toBe(true);
    expect(res.body.data.status).toBe('active');
    expect(res.body.data.lastVerifiedAt).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toContain(pat);
  });

  it('response body contains no PAT substring after connect', async () => {
    const pat = 'figd_valid_secret_pat_value';
    const res = await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: pat })
      .expect(200);
    expect(JSON.stringify(res.body)).not.toContain(pat);
  });

  it('invalid PAT returns 401 FIGMA_AUTH_FAILED', async () => {
    const res = await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: 'figd_invalid_test' })
      .expect(401);
    expect(res.body.error.code).toBe(API_ERROR_CODES.FIGMA_AUTH_FAILED);
    expect(res.body.error.message).toMatch(/figma token/i);
  });

  it('empty PAT returns 422 FIGMA_TOKEN_INVALID', async () => {
    const res = await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: '' })
      .expect(422);
    expect(res.body.error.code).toBe(API_ERROR_CODES.FIGMA_TOKEN_INVALID);
  });

  it('PAT over 512 chars returns 422 FIGMA_TOKEN_INVALID', async () => {
    const res = await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: `figd_${'x'.repeat(513)}` })
      .expect(422);
    expect(res.body.error.code).toBe(API_ERROR_CODES.FIGMA_TOKEN_INVALID);
  });

  it('verification failure does not persist active connection', async () => {
    await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: 'figd_invalid_test' })
      .expect(401);
    expect(store.size).toBe(0);
  });

  it('GET returns metadata only when connected', async () => {
    const pat = 'figd_valid_get_test';
    await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: pat });

    const res = await request(app.getHttpServer())
      .get('/v1/figma/connection')
      .set('Authorization', authHeader())
      .expect(200);

    expect(res.body.data).toEqual({
      connected: true,
      status: 'active',
      lastVerifiedAt: expect.any(String),
    });
    expect(JSON.stringify(res.body)).not.toContain(pat);
  });

  it('GET returns connected false when no connection', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/figma/connection')
      .set('Authorization', authHeader())
      .expect(200);
    expect(res.body.data).toEqual({
      connected: false,
      status: null,
      lastVerifiedAt: null,
    });
  });

  it('unauthenticated GET returns 401', async () => {
    await request(app.getHttpServer()).get('/v1/figma/connection').expect(401);
  });

  it('connect then update with new valid PAT updates lastVerifiedAt', async () => {
    await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: 'figd_valid_first' })
      .expect(200);

    const first = await request(app.getHttpServer())
      .get('/v1/figma/connection')
      .set('Authorization', authHeader())
      .expect(200);

    await new Promise((resolve) => setTimeout(resolve, 5));

    await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: 'figd_valid_second' })
      .expect(200);

    const second = await request(app.getHttpServer())
      .get('/v1/figma/connection')
      .set('Authorization', authHeader())
      .expect(200);

    expect(store.size).toBe(1);
    expect(second.body.data.lastVerifiedAt).not.toBe(first.body.data.lastVerifiedAt);
  });

  it('failed rotation preserves prior active connection', async () => {
    await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: 'figd_valid_keep' })
      .expect(200);

    await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: 'figd_invalid_rotate' })
      .expect(401);

    const res = await request(app.getHttpServer())
      .get('/v1/figma/connection')
      .set('Authorization', authHeader())
      .expect(200);
    expect(res.body.data.connected).toBe(true);
  });

  it('DELETE returns 204 and subsequent GET is disconnected', async () => {
    await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: 'figd_valid_delete' })
      .expect(200);

    await request(app.getHttpServer())
      .delete('/v1/figma/connection')
      .set('Authorization', authHeader())
      .expect(204);

    const res = await request(app.getHttpServer())
      .get('/v1/figma/connection')
      .set('Authorization', authHeader())
      .expect(200);
    expect(res.body.data.connected).toBe(false);
  });

  it('DELETE on non-existent connection returns 204', async () => {
    await request(app.getHttpServer())
      .delete('/v1/figma/connection')
      .set('Authorization', authHeader())
      .expect(204);
  });

  it('unauthenticated DELETE returns 401', async () => {
    await request(app.getHttpServer()).delete('/v1/figma/connection').expect(401);
  });

  it('User A connection is not visible to User B', async () => {
    await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader('user-a'))
      .send({ personalAccessToken: 'figd_valid_user_a' })
      .expect(200);

    const res = await request(app.getHttpServer())
      .get('/v1/figma/connection')
      .set('Authorization', authHeader('user-b'))
      .expect(200);

    expect(res.body.data.connected).toBe(false);
  });
});
