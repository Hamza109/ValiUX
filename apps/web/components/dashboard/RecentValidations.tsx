'use client';

import Link from 'next/link';
import type { ValidationJobStatus } from '@ux-validator/shared-types';
import { Card, CardEyebrow } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { ValidationJobStatusBadge } from '@/components/validations/ValidationJobStatusBadge';
import { useValidationJobs } from '@/hooks/useValidationJobs';

const MAX_RECENT = 5;

function shortenUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const name = parsed.pathname.split('/').filter(Boolean)[2] ?? parsed.pathname;
    return decodeURIComponent(name).replace(/-/g, ' ').slice(0, 48);
  } catch {
    return url.slice(0, 48);
  }
}

export function RecentValidations() {
  const { data, isLoading, isError, refetch } = useValidationJobs(1, MAX_RECENT);

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <CardEyebrow>Recent activity</CardEyebrow>
        <Link
          href="/validations"
          className="text-sm font-medium text-brand-700 hover:text-brand-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
        >
          View all
        </Link>
      </div>

      {isLoading ? (
        <SkeletonGroup label="Loading recent validations" className="mt-4 space-y-3">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </SkeletonGroup>
      ) : null}

      {isError ? (
        <div className="mt-4 flex flex-col items-start gap-2">
          <p className="text-sm text-ink-500">Recent validations could not be loaded.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-sm font-medium text-brand-700 hover:text-brand-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
          >
            Try again
          </button>
        </div>
      ) : null}

      {!isLoading && !isError && (data?.items.length ?? 0) === 0 ? (
        <EmptyState
          className="mt-4 border-0 bg-transparent px-0 py-6"
          title="No validations yet"
          description="Submit a Figma frame above to run your first UX check. Results will appear here."
        />
      ) : null}

      {!isLoading && !isError && data && data.items.length > 0 ? (
        <ul className="mt-4 divide-y divide-ink-100">
          {data.items.slice(0, MAX_RECENT).map((job) => {
            const href =
              job.status === 'completed' && job.reportId
                ? `/reports/${job.reportId}`
                : `/validations/${job.id}`;
            return (
              <li key={job.id}>
                <Link
                  href={href}
                  className="group flex items-center justify-between gap-4 rounded-control px-2 py-3 transition hover:bg-ink-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-800 group-hover:text-ink-900">
                      {shortenUrl(job.figmaUrl)}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-400">
                      {new Date(job.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <ValidationJobStatusBadge status={job.status as ValidationJobStatus} />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </Card>
  );
}
