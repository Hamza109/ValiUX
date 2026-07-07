export interface FigmaVerifyResult {
  figmaUserId: string;
  email?: string;
  handle?: string;
}

export interface ParsedFigmaUrl {
  fileId: string;
  nodeId: string | null;
  rawUrl: string;
}

export class FigmaUrlParseError extends Error {
  constructor(message = 'Invalid Figma URL') {
    super(message);
    this.name = 'FigmaUrlParseError';
  }
}

export class FigmaAuthError extends Error {
  constructor(message = 'Figma authentication failed') {
    super(message);
    this.name = 'FigmaAuthError';
  }
}

export class FigmaFileNotFoundError extends Error {
  constructor(message = 'Figma file not found or inaccessible') {
    super(message);
    this.name = 'FigmaFileNotFoundError';
  }
}

export class FigmaApiError extends Error {
  constructor(message = 'Figma API is temporarily unavailable') {
    super(message);
    this.name = 'FigmaApiError';
  }
}

export class FigmaRateLimitError extends Error {
  readonly retryAfterSeconds?: number;
  readonly planTier?: string;

  constructor(
    message = 'Figma API rate limit exceeded. Wait a minute and try again.',
    options?: { retryAfterSeconds?: number; planTier?: string },
  ) {
    super(message);
    this.name = 'FigmaRateLimitError';
    this.retryAfterSeconds = options?.retryAfterSeconds;
    this.planTier = options?.planTier;
  }
}

export function formatFigmaRateLimitMessage(error: FigmaRateLimitError): string {
  if (
    error.planTier === 'starter' &&
    error.retryAfterSeconds !== undefined &&
    error.retryAfterSeconds > 3600
  ) {
    return (
      'This community/Starter file has hit Figma’s monthly API limit (~6 image requests/month). ' +
      'Duplicate the file into your paid workspace, or wait until the limit resets.'
    );
  }

  if (error.retryAfterSeconds !== undefined && error.retryAfterSeconds > 3600) {
    const days = Math.ceil(error.retryAfterSeconds / 86_400);
    return `Figma API limit reached for this file. Try again in about ${days} day(s).`;
  }

  if (error.retryAfterSeconds !== undefined && error.retryAfterSeconds > 60) {
    const minutes = Math.ceil(error.retryAfterSeconds / 60);
    return `Figma rate limit reached. Try again in about ${minutes} minute(s).`;
  }

  if (error.retryAfterSeconds !== undefined && error.retryAfterSeconds > 0) {
    return `Figma rate limit reached. Try again in ${error.retryAfterSeconds} seconds.`;
  }

  return error.message;
}

export interface FigmaFrameSummary {
  id: string;
  name: string;
  pageName: string;
  previewUrl?: string;
}

export interface FigmaConnector {
  verifyConnection(token: string): Promise<FigmaVerifyResult>;
  verifyFileAccess(token: string, fileId: string, nodeId?: string): Promise<void>;
  listTopLevelFrames(token: string, fileId: string): Promise<FigmaFrameSummary[]>;
  getFramePreviewUrls(
    token: string,
    fileId: string,
    nodeIds: string[],
  ): Promise<Map<string, string | null>>;
}

export const FIGMA_CONNECTOR = Symbol('FIGMA_CONNECTOR');
