'use client';

import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import type { ApiErrorEnvelope } from '@ux-validator/shared-types';
import { listFigmaFrames } from '@/services/figma-frames.service';
import { getFigmaErrorMessage } from '@/lib/figma-messages';

export function useFigmaFrames(fileId: string | null) {
  return useQuery({
    queryKey: ['figma-frames', fileId],
    queryFn: () => listFigmaFrames(fileId!),
    enabled: Boolean(fileId),
    retry: false,
  });
}

export function getFigmaFramesErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorEnvelope>(error)) {
    return getFigmaErrorMessage(
      error.response?.data?.error?.code,
      error.response?.data?.error?.message,
    );
  }
  return getFigmaErrorMessage(undefined, 'Unable to load frames. Please try again.');
}
