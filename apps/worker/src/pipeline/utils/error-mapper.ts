import {
  FigmaApiError,
  FigmaAuthError,
  FigmaFileNotFoundError,
  FigmaRateLimitError,
} from '@ux-validator/figma-connector';
import { getJobErrorMessage } from '@ux-validator/shared-types';

export function mapFigmaError(error: unknown): { errorCode: string; errorMessage: string } {
  if (error instanceof FigmaAuthError) {
    return {
      errorCode: 'FIGMA_AUTH_FAILED',
      errorMessage: getJobErrorMessage('FIGMA_AUTH_FAILED').message,
    };
  }

  if (error instanceof FigmaFileNotFoundError) {
    return {
      errorCode: 'FIGMA_FILE_NOT_FOUND',
      errorMessage: getJobErrorMessage('FIGMA_FILE_NOT_FOUND').message,
    };
  }

  if (error instanceof FigmaRateLimitError) {
    return {
      errorCode: 'FIGMA_RATE_LIMITED',
      errorMessage: getJobErrorMessage('FIGMA_RATE_LIMITED').message,
    };
  }

  if (error instanceof FigmaApiError) {
    return {
      errorCode: 'FIGMA_API_ERROR',
      errorMessage: getJobErrorMessage('FIGMA_API_ERROR').message,
    };
  }

  return {
    errorCode: 'PIPELINE_FAILED',
    errorMessage: getJobErrorMessage('PIPELINE_FAILED').message,
  };
}

export function mapExtractionFailure(message: string): { errorCode: string; errorMessage: string } {
  return {
    errorCode: 'DESIGN_EXTRACTION_FAILED',
    errorMessage: message || getJobErrorMessage('DESIGN_EXTRACTION_FAILED').message,
  };
}

export function mapClassificationFailure(message: string): {
  errorCode: string;
  errorMessage: string;
} {
  return {
    errorCode: 'COMPONENT_CLASSIFICATION_FAILED',
    errorMessage: message || getJobErrorMessage('COMPONENT_CLASSIFICATION_FAILED').message,
  };
}
