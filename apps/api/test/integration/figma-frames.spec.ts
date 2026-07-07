import { Test, TestingModule } from '@nestjs/testing';
import {
  BadGatewayException,
  BadRequestException,
  INestApplication,
  NotFoundException,
  UnauthorizedException,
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
import { FigmaFramesController } from '../../src/modules/figma/figma-frames.controller';
import { FigmaConnectionService } from '../../src/modules/figma/figma-connection.service';
import { FigmaFramesService } from '../../src/modules/figma/figma-frames.service';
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

describe('GET /figma/files/:fileId/frames (integration)', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  const encryptionKey = randomBytes(32).toString('base64');
  const connectionStore = new Map<string, FigmaConnectionEntity>();

  const mockFigmaRepo = {
    findByUserId: jest.fn(async (userId: string) => connectionStore.get(userId) ?? null),
    upsert: jest.fn(
      async (
        userId: string,
        encryptedToken: string,
        status: 'active' | 'revoked' | 'expired',
        lastVerifiedAt: Date,
      ) => {
        const existing = connectionStore.get(userId);
        const row: FigmaConnectionEntity = {
          id: existing?.id ?? `conn-${userId}`,
          userId,
          tokenVaultRef: encryptedToken,
          connectionStatus: status,
          lastVerifiedAt,
          createdAt: existing?.createdAt ?? new Date(),
          updatedAt: new Date(),
        };
        connectionStore.set(userId, row);
        return row;
      },
    ),
    deleteByUserId: jest.fn(async (userId: string) => {
      connectionStore.delete(userId);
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
      controllers: [AuthController, FigmaController, FigmaFramesController],
      providers: [
        AuthService,
        AuthGuard,
        RolesGuard,
        Reflector,
        FigmaConnectionService,
        FigmaFramesService,
        TokenVaultService,
        { provide: FigmaConnectionRepository, useValue: mockFigmaRepo },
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
    connectionStore.clear();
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

  async function connectFigma(token = 'figd_valid_frames_test') {
    await request(app.getHttpServer())
      .put('/v1/figma/connection')
      .set('Authorization', authHeader())
      .send({ personalAccessToken: token })
      .expect(200);
  }

  it('returns 200 with frames and preview URLs for connected user', async () => {
    await connectFigma();

    const res = await request(app.getHttpServer())
      .get('/v1/figma/files/abc123/frames')
      .set('Authorization', authHeader())
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.frames).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: '1:2',
          name: 'Login Screen',
          pageName: 'Mobile',
          previewUrl: expect.stringContaining('figma-alpha-api'),
        }),
      ]),
    );
    expect(JSON.stringify(res.body)).not.toMatch(/figd_valid/);
  });

  it('returns 404 FIGMA_NO_FRAMES when file has no top-level frames', async () => {
    await connectFigma();

    const res = await request(app.getHttpServer())
      .get('/v1/figma/files/noframes/frames')
      .set('Authorization', authHeader())
      .expect(404);

    expect(res.body.error.code).toBe(API_ERROR_CODES.FIGMA_NO_FRAMES);
  });

  it('returns 400 FIGMA_NOT_CONNECTED when disconnected', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/figma/files/abc123/frames')
      .set('Authorization', authHeader())
      .expect(400);

    expect(res.body.error.code).toBe(API_ERROR_CODES.FIGMA_NOT_CONNECTED);
  });

  it('returns 401 FIGMA_AUTH_FAILED when token is invalid for file access', async () => {
    await connectFigma('figd_valid_connect_invalid_file');

    const res = await request(app.getHttpServer())
      .get('/v1/figma/files/abc123/frames')
      .set('Authorization', authHeader())
      .expect(401);

    expect(res.body.error.code).toBe(API_ERROR_CODES.FIGMA_AUTH_FAILED);
  });

  it('returns 404 FIGMA_FILE_NOT_FOUND for inaccessible file', async () => {
    await connectFigma();

    const res = await request(app.getHttpServer())
      .get('/v1/figma/files/notfound/frames')
      .set('Authorization', authHeader())
      .expect(404);

    expect(res.body.error.code).toBe(API_ERROR_CODES.FIGMA_FILE_NOT_FOUND);
  });

  it('returns 200 with preview URL for a frame node', async () => {
    await connectFigma();

    const res = await request(app.getHttpServer())
      .get('/v1/figma/files/abc123/preview')
      .query({ nodeId: '1-2' })
      .set('Authorization', authHeader())
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.previewUrl).toEqual(expect.stringContaining('figma-alpha-api'));
  });

  it('returns null preview URL when image generation fails', async () => {
    await connectFigma('figd_valid_preview_fail');

    const res = await request(app.getHttpServer())
      .get('/v1/figma/files/previewfail/preview')
      .query({ nodeId: '1:2' })
      .set('Authorization', authHeader())
      .expect(200);

    expect(res.body.data.previewUrl).toBeNull();
  });
});
