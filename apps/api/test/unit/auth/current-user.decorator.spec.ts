import { ExecutionContext } from '@nestjs/common';
import { getCurrentUserFromContext } from '../../../src/common/decorators/current-user.decorator';
import type { JwtPayload } from '../../../src/modules/auth/types/jwt-payload';

describe('CurrentUser decorator', () => {
  it('returns request.user from execution context', () => {
    const payload: JwtPayload = {
      sub: 'u1',
      email: 'a@b.com',
      displayName: 'Test',
      roles: ['user'],
      jti: 'jti-1',
      exp: 9999,
      iat: 1000,
    };
    const request = { user: payload };
    const ctx = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    const factory = getCurrentUserFromContext;
    expect(factory(ctx)).toEqual(payload);
  });
});
