'use client';

import { useQuery } from '@tanstack/react-query';
import type { ValidationJobDetail } from '@ux-validator/shared-types';
import { getValidationJob } from '@/services/validation.service';

const POLL_INTERVAL_MS = 2000;

function shouldPoll(status?: ValidationJobDetail['status']): number | false {
  if (status === 'queued' || status === 'running') {
    return POLL_INTERVAL_MS;
  }
  return false;
}

export function useValidationJob(jobId: string) {
  return useQuery({
    queryKey: ['validation', 'job', jobId],
    queryFn: () => getValidationJob(jobId),
    enabled: Boolean(jobId),
    retry: false,
    refetchInterval: (query) => shouldPoll(query.state.data?.status),
  });
}
