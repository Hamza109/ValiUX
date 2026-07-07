import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Restricts a route to users whose JWT `roles` claim includes at least one of the given roles.
 *
 * MVP (US-004 / OQ-05): all authenticated users carry the `user` role; extended admin/operator
 * permission matrices are deferred to a future story.
 *
 * @example
 * ```ts
 * @Roles('user')
 * @UseGuards(AuthGuard, RolesGuard)
 * @Get(':jobId')
 * getJob() { ... }
 * ```
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
