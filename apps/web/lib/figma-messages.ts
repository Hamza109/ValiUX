export const FIGMA_ERROR_CODES = {
  AUTH_FAILED: 'FIGMA_AUTH_FAILED',
  TOKEN_INVALID: 'FIGMA_TOKEN_INVALID',
  API_ERROR: 'FIGMA_API_ERROR',
  RATE_LIMITED: 'FIGMA_RATE_LIMITED',
  NOT_CONNECTED: 'FIGMA_NOT_CONNECTED',
  INVALID_URL: 'INVALID_FIGMA_URL',
  FRAME_REQUIRED: 'FIGMA_FRAME_REQUIRED',
  FILE_NOT_FOUND: 'FIGMA_FILE_NOT_FOUND',
  NO_FRAMES: 'FIGMA_NO_FRAMES',
} as const;

export const FIGMA_NOT_CONNECTED_MESSAGE =
  'Connect your Figma account in Settings before submitting a validation.';

export const FIGMA_CONNECT_AUTH_FAILED_MESSAGE =
  'Your Figma token could not be verified. Check the token and try again.';

export const FIGMA_ERROR_MESSAGES: Record<string, string> = {
  [FIGMA_ERROR_CODES.AUTH_FAILED]: FIGMA_CONNECT_AUTH_FAILED_MESSAGE,
  [FIGMA_ERROR_CODES.TOKEN_INVALID]:
    'Enter a valid Figma personal access token (up to 512 characters).',
  [FIGMA_ERROR_CODES.API_ERROR]:
    'Figma is temporarily unavailable. Please try again in a few minutes.',
  [FIGMA_ERROR_CODES.RATE_LIMITED]:
    'Figma rate limit reached. Wait a minute and try again, or use a file in your own workspace.',
  [FIGMA_ERROR_CODES.NOT_CONNECTED]: FIGMA_NOT_CONNECTED_MESSAGE,
  [FIGMA_ERROR_CODES.INVALID_URL]:
    'Enter a valid Figma design or frame URL (https://www.figma.com/design/… with node-id).',
  [FIGMA_ERROR_CODES.FRAME_REQUIRED]:
    'Paste a frame URL that includes node-id, or use frame selection when available.',
  [FIGMA_ERROR_CODES.FILE_NOT_FOUND]:
    'This Figma file was not found or you do not have access to it.',
  [FIGMA_ERROR_CODES.NO_FRAMES]:
    'No top-level frames were found in this file. Add frames to your pages or paste a frame URL with node-id.',
};

export const FIGMA_CONNECT_FALLBACK_MESSAGE =
  'Unable to update Figma connection. Please try again.';

export function getFigmaErrorMessage(code: string | undefined, fallback?: string): string {
  if (fallback) {
    return fallback;
  }
  if (code && FIGMA_ERROR_MESSAGES[code]) {
    return FIGMA_ERROR_MESSAGES[code];
  }
  return FIGMA_CONNECT_FALLBACK_MESSAGE;
}
