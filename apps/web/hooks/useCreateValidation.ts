'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import type { ApiErrorEnvelope } from '@ux-validator/shared-types';
import { createValidation } from '@/services/validation.service';
import { getFigmaErrorMessage } from '@/lib/figma-messages';

export function useCreateValidation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (figmaUrl: string) => createValidation(figmaUrl),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['validations'] });
    },
  });
}

export function getValidationSubmitErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorEnvelope>(error)) {
    return getFigmaErrorMessage(
      error.response?.data?.error?.code,
      error.response?.data?.error?.message,
    );
  }
  return getFigmaErrorMessage(undefined, 'Unable to submit validation. Please try again.');
}
