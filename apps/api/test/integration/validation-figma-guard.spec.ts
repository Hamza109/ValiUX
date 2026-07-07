import { Test, TestingModule } from '@nestjs/testing';
import {
  INestApplication,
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
import { ValidationController } from '../../src/modules/validation/validation.controller';
import { ValidationService } from '../../src/modules/validation/validation.service';
import { ValidationQueueService } from '../../src/modules/validation/validation-queue.service';
import { RolesGuard } from '../../src/common/guards/roles.guard';
import { AuthGuard } from '../../src/common/guards/auth.guard';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from '../../src/common/interceptors/response-envelope.interceptor';
import { validationExceptionFactory } from '../../src/common/pipes/validation-exception.factory';
import { AUTH_ADAPTER } from '../../src/modules/auth/adapters/auth-adapter.interface';
import { TokenRevocationRepository } from '../../src/infrastructure/database/repositories/token-revocation.repository';
import { FigmaConnectionRepository } from '../../src/infrastructure/database/repositories/figma-connection.repository';
import { ValidationJobRepository } from '../../src/infrastructure/database/repositories/validation-job.repository';
import { ReportRepository } from '../../src/infrastructure/database/repositories/report.repository';
import { ResourceOwnershipService } from '../../src/common/services/resource-ownership.service';
import { TokenVaultService } from '../../src/common/services/token-vault.service';
import type { FigmaConnectionEntity } from '../../src/infrastructure/database/entities/figma-connection.entity';
import type { ValidationJob } from '../../src/infrastructure/database/entities/validation-job.entity';

describe('Validation Figma guard (integration)', () => {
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

  const mockValidationJobRepo = {
    findByUserId: jest.fn(async () => ({ items: [], total: 0 })),
    create: jest.fn(async (data: Partial<ValidationJob>) => ({
      id: 'job-guard-1',
      userId: data.userId!,
      figmaFileId: data.figmaFileId!,
      figmaNodeId: data.figmaNodeId ?? null,
      figmaUrl: data.figmaUrl!,
      status: data.status ?? 'queued',
      currentStage: null,
      errorCode: null,
      errorMessage: null,
      startedAt: null,
      completedAt: null,
      createdAt: new Date(),
    } as ValidationJob)),
  };

  const mockReportRepo = {
    findByJobId: jest.fn(),
  };

  const mockOwnership = {
    assertJobOwner: jest.fn(),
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
      controllers: [AuthController, FigmaController, ValidationController],
      providers: [
        AuthService,
        AuthGuard,
        RolesGuard,
        Reflector,
        FigmaConnectionService,
        ValidationService,
        TokenVaultService,
        { provide: ValidationQueueService, useValue: { enqueue: jest.fn().mockResolvedValue(undefined) } },
        { provide: FigmaConnectionRepository, useValue: mockRepo },
        { provide: ValidationJobRepository, useValue: mockValidationJobRepo },
        { provide: ReportRepository, useValue: mockReportRepo },
        { provide: ResourceOwnershipService, useValue: mockOwnership },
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

  it('disconnected user POST /validations returns 400 FIGMA_NOT_CONNECTED', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/validations')
      .set('Authorization', authHeader())
      .send({ figmaUrl: 'https://www.figma.com/design/abc123' })
      .expect(400);

    expect(res.body.error.code).toBe(API_ERROR_CODES.FIGMA_NOT_CONNECTED);
    expect(res.body.error.message).toMatch(/connect your figma account/i);
  });

  it('connected user POST /validations with file-only URL returns 400 FIGMA_FRAME_REQUIRED', async () => {
    await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: 'figd_valid_validation_guard' })
      .expect(200);

    const res = await request(app.getHttpServer())
      .post('/v1/validations')
      .set('Authorization', authHeader())
      .send({ figmaUrl: 'https://www.figma.com/design/abc123' })
      .expect(400);

    expect(res.body.error.code).toBe(API_ERROR_CODES.FIGMA_FRAME_REQUIRED);
  });

  it('connected user POST /validations with frame URL returns 202 queued', async () => {
    await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: 'figd_valid_validation_guard' })
      .expect(200);

    const res = await request(app.getHttpServer())
      .post('/v1/validations')
      .set('Authorization', authHeader())
      .send({
        figmaUrl: 'https://www.figma.com/design/abc123/My-Design?node-id=1-2',
      })
      .expect(202);

    expect(res.body.data.status).toBe('queued');
    expect(res.body.data.figmaNodeId).toBe('1:2');
    expect(mockValidationJobRepo.create).toHaveBeenCalled();
  });
});
