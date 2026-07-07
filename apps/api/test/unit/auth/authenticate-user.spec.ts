import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../../../src/modules/auth/auth.service';
import { AUTH_ADAPTER } from '../../../src/modules/auth/adapters/auth-adapter.interface';
import { TokenRevocationRepository } from '../../../src/infrastructure/database/repositories/token-revocation.repository';

describe('AuthService', () => {
  let service: AuthService;
  const mockAdapter = { authenticate: jest.fn() };
  const mockJwt = { signAsync: jest.fn().mockResolvedValue('token-abc') };
  const mockConfig = { get: jest.fn((key: string, def?: unknown) => (key === 'JWT_EXPIRES_IN' ? 86400 : def)) };
  const mockRevocation = {
    revoke: jest.fn().mockResolvedValue(undefined),
    isRevoked: jest.fn().mockResolvedValue(false),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: AUTH_ADAPTER, useValue: mockAdapter },
        { provide: JwtService, useValue: mockJwt },
        { provide: ConfigService, useValue: mockConfig },
        { provide: TokenRevocationRepository, useValue: mockRevocation },
      ],
    }).compile();
    service = module.get(AuthService);
    jest.clearAllMocks();
  });

  it('returns token and user on valid credentials', async () => {
    mockAdapter.authenticate.mockResolvedValue({
      user: { id: 'u1', email: 'a@b.com', displayName: 'Test' },
      roles: ['user'],
    });
    const result = await service.login({ email: 'a@b.com', password: 'password123' });
    expect(result.accessToken).toBe('token-abc');
    expect(result.expiresIn).toBe(86400);
    expect(result.user.email).toBe('a@b.com');
    expect(mockJwt.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: 'u1',
        email: 'a@b.com',
        displayName: 'Test',
        roles: ['user'],
        jti: expect.any(String),
      }),
      { expiresIn: 86400 },
    );
  });

  it('throws UnauthorizedException on invalid credentials', async () => {
    mockAdapter.authenticate.mockResolvedValue(null);
    await expect(service.login({ email: 'a@b.com', password: 'wrong' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('records token revocation on logout', async () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    await service.logout({
      sub: 'u1',
      email: 'a@b.com',
      displayName: 'Test',
      roles: ['user'],
      jti: 'jti-123',
      exp,
      iat: exp - 3600,
    });
    expect(mockRevocation.revoke).toHaveBeenCalledWith(
      'jti-123',
      'u1',
      new Date(exp * 1000),
    );
  });
});
