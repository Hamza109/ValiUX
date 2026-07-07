'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import type { ApiErrorEnvelope } from '@ux-validator/shared-types';
import {
  connectFigma,
  disconnectFigma,
  getConnection,
} from '@/services/figma-connection.service';
import { getFigmaErrorMessage, FIGMA_CONNECT_FALLBACK_MESSAGE } from '@/lib/figma-messages';

export function useFigmaConnection() {
  const queryClient = useQueryClient();

  const statusQuery = useQuery({
    queryKey: ['figma', 'connection'],
    queryFn: getConnection,
    refetchOnWindowFocus: true,
  });

  const connectMutation = useMutation({
    mutationFn: (personalAccessToken: string) => connectFigma({ personalAccessToken }),
    onSuccess: (data) => {
      queryClient.setQueryData(['figma', 'connection'], data);
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: disconnectFigma,
    onSuccess: () => {
      queryClient.setQueryData(['figma', 'connection'], {
        connected: false,
        status: null,
        lastVerifiedAt: null,
      });
    },
  });

  const connectError = connectMutation.error
    ? getConnectErrorMessage(connectMutation.error)
    : null;

  return {
    connection: statusQuery.data,
    isLoading: statusQuery.isLoading,
    isFetching: statusQuery.isFetching,
    isError: statusQuery.isError,
    error: statusQuery.error,
    connect: connectMutation.mutateAsync,
    isConnecting: connectMutation.isPending,
    connectError,
    disconnect: disconnectMutation.mutateAsync,
    isDisconnecting: disconnectMutation.isPending,
    disconnectError: disconnectMutation.error
      ? getConnectErrorMessage(disconnectMutation.error)
      : null,
    refetch: statusQuery.refetch,
  };
}

function getConnectErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorEnvelope>(error)) {
    if (error.code === 'ECONNABORTED') {
      return 'Figma verification timed out. You may be rate-limited — wait a minute and try again.';
    }
    if (!error.response) {
      return 'Unable to reach the server. Check your connection and try again.';
    }
    return getFigmaErrorMessage(
      error.response.data?.error?.code,
      error.response.data?.error?.message,
    );
  }
  return FIGMA_CONNECT_FALLBACK_MESSAGE;
}
