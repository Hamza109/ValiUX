import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../../../src/common/guards/roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  const mockReflector = { getAllAndOverride: jest.fn() };

  const createContext = (roles?: string[]) => {
    const request = { user: roles ? { roles } : undefined };
    return {
      switchToHttp: () => ({ getRequest: () => request }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as unknown as ExecutionContext;
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: mockReflector }],
    }).compile();
    guard = module.get(RolesGuard);
    jest.clearAllMocks();
  });

  it('allows access when no roles are required', () => {
    mockReflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('allows access when user has required role', () => {
    mockReflector.getAllAndOverride.mockReturnValue(['user']);
    expect(guard.canActivate(createContext(['user']))).toBe(true);
  });

  it('denies access when user lacks required role', () => {
    mockReflector.getAllAndOverride.mockReturnValue(['admin']);
    expect(() => guard.canActivate(createContext(['user']))).toThrow(ForbiddenException);
  });

  it('denies access when user has no roles', () => {
    mockReflector.getAllAndOverride.mockReturnValue(['user']);
    expect(() => guard.canActivate(createContext())).toThrow(ForbiddenException);
  });
});
