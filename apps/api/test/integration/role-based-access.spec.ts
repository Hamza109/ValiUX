import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import request from 'supertest';
import { AuthController } from '../../src/modules/auth/auth.controller';
import { AuthService } from '../../src/modules/auth/auth.service';
import { ValidationController } from '../../src/modules/validation/validation.controller';
import { ValidationService } from '../../src/modules/validation/validation.service';
import { ReportController } from '../../src/modules/report/report.controller';
import { ReportService } from '../../src/modules/report/report.service';
import { ResourceOwnershipService } from '../../src/common/services/resource-ownership.service';
import { AuthGuard } from '../../src/common/guards/auth.guard';
import { RolesGuard } from '../../src/common/guards/roles.guard';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../src/common/interceptors/response-envelope.interceptor';
import { AUTH_ADAPTER } from '../../src/modules/auth/adapters/auth-adapter.interface';
import { TokenRevocationRepository } from '../../src/infrastructure/database/repositories/token-revocation.repository';
import type { ValidationJob } from '../../src/infrastructure/database/entities/validation-job.entity';
import type { Report } from '../../src/infrastructure/database/entities/report.entity';

/** Known fixture UUIDs — must match infra/seeds/dev-test-resources.sql */
export const FIXTURE = {
  USER_A_ID: '11111111-1111-4111-8111-111111111111',
  USER_B_ID: '22222222-2222-4222-8222-222222222222',
  USER_A_JOB_ID: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaa1',
  USER_A_REPORT_ID: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaa2',
  USER_B_JOB_ID: 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbb1',
  USER_B_REPORT_ID: 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbb2',
  MISSING_JOB_ID: 'cccccccc-cccc-4ccc-cccc-ccccccccccc1',
} as const;

describe('Role-Based Access (integration)', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  const jobs: Record<string, ValidationJob> = {
    [FIXTURE.USER_A_JOB_ID]: {
      id: FIXTURE.USER_A_JOB_ID,
      userId: FIXTURE.USER_A_ID,
      figmaFileId: 'figma-file-a',
      figmaNodeId: 'node-a',
      figmaUrl: 'https://www.figma.com/file/figma-file-a',
      status: 'completed',
      currentStage: null,
      errorCode: null,
      errorMessage: null,
      startedAt: null,
      completedAt: null,
      createdAt: new Date(),
      report: { id: FIXTURE.USER_A_REPORT_ID },
    } as ValidationJob,
    [FIXTURE.USER_B_JOB_ID]: {
      id: FIXTURE.USER_B_JOB_ID,
      userId: FIXTURE.USER_B_ID,
      figmaFileId: 'figma-file-b',
      figmaNodeId: 'node-b',
      figmaUrl: 'https://www.figma.com/file/figma-file-b',
      status: 'completed',
      currentStage: null,
      errorCode: null,
      errorMessage: null,
      startedAt: null,
      completedAt: null,
      createdAt: new Date(),
    } as ValidationJob,
  };

  const reports: Record<string, Pick<Report, 'id' | 'userId'>> = {
    [FIXTURE.USER_A_REPORT_ID]: {
      id: FIXTURE.USER_A_REPORT_ID,
      userId: FIXTURE.USER_A_ID,
    },
    [FIXTURE.USER_B_REPORT_ID]: {
      id: FIXTURE.USER_B_REPORT_ID,
      userId: FIXTURE.USER_B_ID,
    },
  };

  const mockJobRepo = {
    findById: jest.fn(async (id: string) => jobs[id] ?? null),
    findByIdWithReport: jest.fn(async (id: string) => jobs[id] ?? null),
    findByUserId: jest.fn(async (userId: string) => {
      const items = Object.values(jobs).filter((job) => job.userId === userId);
      return { items, total: items.length };
    }),
  };

  const mockReportRepo = {
    findById: jest.fn(async (id: string) => reports[id] ?? null),
  };

  const mockAdapter = {
    authenticate: jest.fn().mockResolvedValue({
      user: { id: FIXTURE.USER_A_ID, email: 'a@b.com', displayName: 'User A' },
      roles: ['user'],
    }),
  };

  const mockRevocation = {
    isRevoked: jest.fn().mockResolvedValue(false),
    revoke: jest.fn().mockResolvedValue(undefined),
  };

  beforeAll(async () => {
    const ownership = new ResourceOwnershipService(mockJobRepo as never, mockReportRepo as never);
    const mockFigmaConnection = {
      getStatus: jest.fn().mockResolvedValue({
        connected: false,
        status: null,
        lastVerifiedAt: null,
      }),
    };
    const mockTokenVault = { resolveToken: jest.fn() };
    const validationService = new ValidationService(
      ownership,
      mockJobRepo as never,
      mockFigmaConnection as never,
      mockTokenVault as never,
      { enqueue: jest.fn().mockResolvedValue(undefined) } as never,
    );
    const reportService = new ReportService(
      ownership,
      mockReportRepo as never,
      { generate: jest.fn() } as never,
    );

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        JwtModule.register({
          secret: 'test-secret',
          signOptions: { expiresIn: 3600 },
        }),
      ],
      controllers: [AuthController, ValidationController, ReportController],
      providers: [
        AuthService,
        { provide: ValidationService, useValue: validationService },
        { provide: ReportService, useValue: reportService },
        AuthGuard,
        RolesGuard,
        Reflector,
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
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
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

  function authHeader(userId: string) {
    const token = jwtService.sign({
      sub: userId,
      email: userId === FIXTURE.USER_A_ID ? 'designer@test.com' : 'designer-b@test.com',
      displayName: 'Test User',
      roles: ['user'],
      jti: `jti-${userId}`,
    });
    return `Bearer ${token}`;
  }

  it('GET /validations/:jobId returns 403 for other user job', async () => {
    const res = await request(app.getHttpServer())
      .get(`/v1/validations/${FIXTURE.USER_B_JOB_ID}`)
      .set('Authorization', authHeader(FIXTURE.USER_A_ID))
      .expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('GET /reports/:reportId returns 403 for other user report', async () => {
    const res = await request(app.getHttpServer())
      .get(`/v1/reports/${FIXTURE.USER_B_REPORT_ID}`)
      .set('Authorization', authHeader(FIXTURE.USER_A_ID))
      .expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('GET /reports/:reportId/export returns 403 for other user report', async () => {
    const res = await request(app.getHttpServer())
      .get(`/v1/reports/${FIXTURE.USER_B_REPORT_ID}/export`)
      .set('Authorization', authHeader(FIXTURE.USER_A_ID))
      .expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('cross-user access returns 403 not 401', async () => {
    const res = await request(app.getHttpServer())
      .get(`/v1/validations/${FIXTURE.USER_B_JOB_ID}`)
      .set('Authorization', authHeader(FIXTURE.USER_A_ID))
      .expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(res.body.error.code).not.toBe('UNAUTHORIZED');
  });

  it('non-existent jobId returns 404', async () => {
    const res = await request(app.getHttpServer())
      .get(`/v1/validations/${FIXTURE.MISSING_JOB_ID}`)
      .set('Authorization', authHeader(FIXTURE.USER_A_ID))
      .expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('GET /validations returns only owning user jobs', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/validations')
      .set('Authorization', authHeader(FIXTURE.USER_A_ID))
      .expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].id).toBe(FIXTURE.USER_A_JOB_ID);
    expect(res.body.data.items.map((item: { id: string }) => item.id)).not.toContain(
      FIXTURE.USER_B_JOB_ID,
    );
  });

  it('GET /validations returns empty list when user owns no jobs', async () => {
    const orphanUserId = '33333333-3333-4333-8333-333333333333';
    const res = await request(app.getHttpServer())
      .get('/v1/validations')
      .set('Authorization', authHeader(orphanUserId))
      .expect(200);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.total).toBe(0);
  });

  it('owned job returns job detail after ownership check passes', async () => {
    const res = await request(app.getHttpServer())
      .get(`/v1/validations/${FIXTURE.USER_A_JOB_ID}`)
      .set('Authorization', authHeader(FIXTURE.USER_A_ID))
      .expect(200);
    expect(res.body.data).toMatchObject({
      jobId: FIXTURE.USER_A_JOB_ID,
      status: 'completed',
    });
  });
});
