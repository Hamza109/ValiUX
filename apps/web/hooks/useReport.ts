'use client';

import { useQuery } from '@tanstack/react-query';
import { getReport } from '@/services/report.service';

export function useReport(reportId: string) {
  return useQuery({
    queryKey: ['report', reportId],
    queryFn: () => getReport(reportId),
    enabled: Boolean(reportId),
    retry: false,
  });
}
