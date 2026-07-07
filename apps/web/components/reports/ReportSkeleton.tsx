import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { Card } from '@/components/ui/Card';

export function ReportSkeleton() {
  return (
    <SkeletonGroup label="Loading report" className="space-y-6 animate-fade-in">
      {/* Header Skeleton */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-9 w-64 sm:w-96" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-36 mt-2" />
        </div>
        <div className="flex flex-col items-end gap-2">
          <Skeleton className="h-10 w-32 rounded-control" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-1">
        {/* Executive Summary Skeleton */}
        <Card className="p-6 sm:p-8">
          <div className="mb-6 border-b border-ink-100 pb-4">
            <Skeleton className="h-6 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="rounded-control bg-surface-sunken p-5 border border-ink-100 space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[90%]" />
            <Skeleton className="h-4 w-[95%]" />
            <Skeleton className="h-4 w-[80%]" />
          </div>
        </Card>

        {/* UX Scores Skeleton */}
        <Card className="p-6 sm:p-8">
          <div className="mb-6 border-b border-ink-100 pb-4">
            <Skeleton className="h-6 w-32 mb-2" />
            <Skeleton className="h-4 w-72" />
          </div>
          
          <div className="mb-8 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between rounded-control bg-surface-sunken p-6 border border-ink-100">
            <div className="space-y-2">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-12 w-24" />
            </div>
            <Skeleton className="h-8 w-28 rounded-full" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="rounded-control border border-ink-200 bg-surface px-5 py-4 shadow-sm space-y-3">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-3 w-20" />
              </div>
            ))}
          </div>
        </Card>

        {/* Category Breakdown Skeleton */}
        <Card className="p-6 sm:p-8">
          <div className="mb-6 border-b border-ink-100 pb-4">
            <Skeleton className="h-6 w-56 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="w-full rounded-control border border-ink-200 bg-surface px-5 py-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-8" />
                </div>
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </SkeletonGroup>
  );
}