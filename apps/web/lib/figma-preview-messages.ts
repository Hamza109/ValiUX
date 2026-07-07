import axios from 'axios';
import type { ApiErrorEnvelope } from '@ux-validator/shared-types';
import { getFigmaErrorMessage } from '@/lib/figma-messages';

export function getFigmaPreviewErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorEnvelope>(error)) {
    return getFigmaErrorMessage(
      error.response?.data?.error?.code,
      error.response?.data?.error?.message,
    );
  }

  return getFigmaErrorMessage(undefined, 'Preview unavailable for this frame.');
}
