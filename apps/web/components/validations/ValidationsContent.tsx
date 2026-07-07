'use client';

import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { ProtectedPlaceholder } from '@/components/layout/ProtectedPlaceholder';
import { ValidationHistoryEmpty } from '@/components/validations/ValidationHistoryEmpty';
import { ValidationJobList } from '@/components/validations/ValidationJobList';
import { ValidationsFigmaStatus } from '@/components/validations/ValidationsFigmaStatus';
import { useValidationJobsPaginated } from '@/hooks/useValidationJobs';
import { getErrorMessage } from '@/services/api';
import { Button } from '@/components/ui/Button';

export function ValidationsContent() {
  const { data, isLoading, error, page, setPage, totalPages } = useValidationJobsPaginated();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pipeline"
        title="Validation History"
        description="Review past validation jobs and return to reports without re-running checks."
      />
      <ValidationsFigmaStatus />
      <div className="flex justify-end">
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center rounded-control font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 text-brand-700 hover:bg-brand-50 focus-visible:ring-brand-500 px-3 py-1.5 text-sm gap-1.5"
        >
          New validation →
        </Link>
      </div>

      {isLoading ? (
        <ProtectedPlaceholder title="Loading history" description="Fetching your validation jobs…" />
      ) : null}

      {error ? (
        <ProtectedPlaceholder
          title="Unable to load history"
          description={getErrorMessage(error, 'Validation history could not be loaded.')}
        />
      ) : null}

      {!isLoading && !error && data?.items.length === 0 ? <ValidationHistoryEmpty /> : null}

      {!isLoading && !error && data && data.items.length > 0 ? (
        <div className="space-y-4">
          <ValidationJobList items={data.items} />
          {totalPages > 1 ? (
            <div className="flex items-center justify-between">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <p className="text-sm text-ink-600">
                Page {page} of {totalPages}
              </p>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
