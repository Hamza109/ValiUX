import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { JwtPayload } from '../../modules/auth/types/jwt-payload';

export function getCurrentUserFromContext(ctx: ExecutionContext): JwtPayload {
  const request = ctx.switchToHttp().getRequest<{ user: JwtPayload }>();
  return request.user;
}

/**
 * Injects the authenticated JWT payload from `request.user` (set by AuthGuard).
 * Use `payload.sub` as the resource owner id in downstream features (US-004+).
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtPayload => getCurrentUserFromContext(ctx),
);
