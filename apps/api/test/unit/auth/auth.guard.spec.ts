import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { AuthGuard } from '../../../src/common/guards/auth.guard';
import { TokenRevocationRepository } from '../../../src/infrastructure/database/repositories/token-revocation.repository';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  const mockReflector = { getAllAndOverride: jest.fn().mockReturnValue(false) };
  const mockJwt = { verify: jest.fn() };
  const mockRevocation = { isRevoked: jest.fn() };

  const createContext = (authHeader?: string) => {
    const request = { headers: { authorization: authHeader }, user: undefined };
    return {
      switchToHttp: () => ({ getRequest: () => request }),
      getHandler: () => ({}),
      getClass: () => ({}),
      request,
    } as unknown as ExecutionContext & { request: { user?: unknown } };
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthGuard,
        { provide: Reflector, useValue: mockReflector },
        { provide: JwtService, useValue: mockJwt },
        { provide: TokenRevocationRepository, useValue: mockRevocation },
      ],
    }).compile();
    guard = module.get(AuthGuard);
    jest.clearAllMocks();
    mockReflector.getAllAndOverride.mockReturnValue(false);
  });

  it('rejects requests without Authorization header', async () => {
    const ctx = createContext();
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects malformed Bearer token', async () => {
    mockJwt.verify.mockImplementation(() => {
      throw new Error('invalid');
    });
    const ctx = createContext('Bearer not-a-valid-jwt');
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects revoked tokens', async () => {
    mockJwt.verify.mockReturnValue({
      sub: 'u1',
      jti: 'revoked-jti',
      exp: 9999999999,
    });
    mockRevocation.isRevoked.mockResolvedValue(true);
    const ctx = createContext('Bearer token');
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('allows valid non-revoked tokens', async () => {
    const payload = { sub: 'u1', jti: 'active-jti', exp: 9999999999 };
    mockJwt.verify.mockReturnValue(payload);
    mockRevocation.isRevoked.mockResolvedValue(false);
    const ctx = createContext('Bearer token');
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(ctx.request.user).toEqual(payload);
  });
});
