import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../../../src/modules/auth/auth.service';
import { AUTH_ADAPTER } from '../../../src/modules/auth/adapters/auth-adapter.interface';
import { TokenRevocationRepository } from '../../../src/infrastructure/database/repositories/token-revocation.repository';
import type { JwtPayload } from '../../../src/modules/auth/types/jwt-payload';

describe('AuthService.getMe', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: AUTH_ADAPTER, useValue: { authenticate: jest.fn() } },
        { provide: JwtService, useValue: { signAsync: jest.fn() } },
        { provide: ConfigService, useValue: { get: jest.fn() } },
        { provide: TokenRevocationRepository, useValue: { revoke: jest.fn(), isRevoked: jest.fn() } },
      ],
    }).compile();
    service = module.get(AuthService);
  });

  it('maps JWT payload to MeResponseData', () => {
    const payload: JwtPayload = {
      sub: 'user-1',
      email: 'designer@test.com',
      displayName: 'Designer',
      roles: ['user'],
      jti: 'jti-1',
      exp: 9999999999,
      iat: 1000,
    };
    expect(service.getMe(payload)).toEqual({
      id: 'user-1',
      email: 'designer@test.com',
      displayName: 'Designer',
      roles: ['user'],
    });
  });
});
