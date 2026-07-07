import type { FigmaConnectionResponse } from '@ux-validator/shared-types';

export function canSubmitValidation(connection: FigmaConnectionResponse | undefined): boolean {
  return connection?.connected === true;
}
