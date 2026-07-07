import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigModule } from '@nestjs/config';
import request from 'supertest';
import { API_ERROR_CODES } from '@ux-validator/shared-types';
import { ValidationController } from '../../src/modules/validation/validation.controller';
import { ValidationService } from '../../src/modules/validation/validation.service';
import { ValidationQueueService } from '../../src/modules/validation/validation-queue.service';
import { RolesGuard } from '../../src/common/guards/roles.guard';
import { AuthGuard } from '../../src/common/guards/auth.guard';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../src/common/interceptors/response-envelope.interceptor';
import { validationExceptionFactory } from '../../src/common/pipes/validation-exception.factory';
import { ValidationJobRepository } from '../../src/infrastructure/database/repositories/validation-job.repository';
import { ReportRepository } from '../../src/infrastructure/database/repositories/report.repository';
import { ResourceOwnershipService } from '../../src/common/services/resource-ownership.service';
import { TokenVaultService } from '../../src/common/services/token-vault.service';
import { FigmaConnectionService } from '../../src/modules/figma/figma-connection.service';
import { TokenRevocationRepository } from '../../src/infrastructure/database/repositories/token-revocation.repository';
import type { ValidationJob } from '../../src/infrastructure/database/entities/validation-job.entity';

describe('GET /validations/:jobId (integration)', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  const jobs = new Map<string, ValidationJob>();

  const mockValidationJobRepo = {
    findById: jest.fn(async (id: string) => jobs.get(id) ?? null),
    findByIdWithReport: jest.fn(async (id: string) => jobs.get(id) ?? null),
  };

  const mockOwnership = {
    assertJobOwner: jest.fn(async (userId: string, jobId: string) => {
      const job = jobs.get(jobId);
      if (!job) {
        throw { response: { statusCode: 404 } };
      }
      if (job.userId !== userId) {
        throw { response: { statusCode: 403 } };
      }
    }),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        JwtModule.register({ secret: 'test-secret', signOptions: { expiresIn: 3600 } }),
      ],
      controllers: [ValidationController],
      providers: [
        AuthGuard,
        RolesGuard,
        Reflector,
        ValidationService,
        { provide: ValidationQueueService, useValue: { enqueue: jest.fn() } },
        { provide: ValidationJobRepository, useValue: mockValidationJobRepo },
        { provide: ReportRepository, useValue: {} },
        { provide: ResourceOwnershipService, useValue: mockOwnership },
        { provide: TokenVaultService, useValue: {} },
        { provide: FigmaConnectionService, useValue: {} },
        { provide: TokenRevocationRepository, useValue: { isRevoked: jest.fn().mockResolvedValue(false) } },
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
    jobs.clear();
    jest.clearAllMocks();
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

  it('returns queued status', async () => {
    jobs.set('job-1', {
      id: 'job-1',
      userId: 'user-a',
      figmaFileId: 'abc',
      figmaNodeId: '1:2',
      figmaUrl: 'https://figma.com/design/abc?node-id=1-2',
      status: 'queued',
      currentStage: null,
      errorCode: null,
      errorMessage: null,
      startedAt: null,
      completedAt: null,
      createdAt: new Date(),
    } as ValidationJob);

    const res = await request(app.getHttpServer())
      .get('/v1/validations/job-1')
      .set('Authorization', authHeader())
      .expect(200);

    expect(res.body.data).toEqual({ jobId: 'job-1', status: 'queued' });
  });

  it('returns running status with progress', async () => {
    jobs.set('job-2', {
      id: 'job-2',
      userId: 'user-a',
      status: 'running',
      currentStage: 'design_extraction',
      startedAt: new Date('2026-07-06T10:00:00.000Z'),
      completedAt: null,
      errorCode: null,
      errorMessage: null,
    } as ValidationJob);

    const res = await request(app.getHttpServer())
      .get('/v1/validations/job-2')
      .set('Authorization', authHeader())
      .expect(200);

    expect(res.body.data.status).toBe('running');
    expect(res.body.data.progress).toMatchObject({
      stage: 'design_extraction',
      percentComplete: 38,
    });
  });

  it('returns completed status with reportId', async () => {
    jobs.set('job-3', {
      id: 'job-3',
      userId: 'user-a',
      status: 'completed',
      currentStage: 'report_generation',
      startedAt: new Date('2026-07-06T10:00:00.000Z'),
      completedAt: new Date('2026-07-06T10:00:15.000Z'),
      report: { id: 'report-1' },
    } as ValidationJob);

    const res = await request(app.getHttpServer())
      .get('/v1/validations/job-3')
      .set('Authorization', authHeader())
      .expect(200);

    expect(res.body.data).toMatchObject({
      status: 'completed',
      reportId: 'report-1',
    });
  });

  it('returns failed status with error', async () => {
    jobs.set('job-4', {
      id: 'job-4',
      userId: 'user-a',
      status: 'failed',
      currentStage: 'figma_fetch',
      errorCode: API_ERROR_CODES.FIGMA_AUTH_FAILED,
      errorMessage: 'Figma authentication failed.',
      startedAt: new Date('2026-07-06T10:00:00.000Z'),
      completedAt: new Date('2026-07-06T10:00:05.000Z'),
    } as ValidationJob);

    const res = await request(app.getHttpServer())
      .get('/v1/validations/job-4')
      .set('Authorization', authHeader())
      .expect(200);

    expect(res.body.data).toMatchObject({
      status: 'failed',
      error: {
        code: API_ERROR_CODES.FIGMA_AUTH_FAILED,
        message: 'Figma authentication failed.',
      },
    });
  });
});
