import { getJobErrorMessage } from '@ux-validator/shared-types';

export { getJobErrorMessage };

export function getJobErrorHint(code: string): string | undefined {
  return getJobErrorMessage(code).recoveryHint;
}
