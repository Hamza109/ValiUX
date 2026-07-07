export type LoginRedirectReason = 'signed_out' | 'auth_required';

const LOGIN_MESSAGES: Record<LoginRedirectReason, string> = {
  signed_out: 'You have been signed out.',
  auth_required: 'Please sign in to continue.',
};

export const ACCESS_DENIED_MESSAGE =
  'You do not have permission to view this resource.';

export function getLoginMessage(reason: string | null): string | null {
  if (!reason) return null;
  if (reason in LOGIN_MESSAGES) {
    return LOGIN_MESSAGES[reason as LoginRedirectReason];
  }
  return null;
}
