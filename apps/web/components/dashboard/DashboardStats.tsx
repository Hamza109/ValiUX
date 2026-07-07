'use client';

import { Card, CardEyebrow } from '@/components/ui/Card';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { useValidationJobs } from '@/hooks/useValidationJobs';

interface StatDefinition {
  label: string;
  value: string;
  hint: string;
  tone: 'brand' | 'success' | 'danger' | 'neutral';
}

const TONE_VALUE_STYLES: Record<StatDefinition['tone'], string> = {
  brand: 'text-brand-700',
  success: 'text-emerald-700',
  danger: 'text-rose-700',
  neutral: 'text-ink-900',
};

export function DashboardStats() {
  const { data, isLoading, isError, refetch } = useValidationJobs(1, 100);

  if (isLoading) {
    return (
      <Card className="p-5">
        <CardEyebrow>At a glance</CardEyebrow>
        <SkeletonGroup label="Loading workspace stats" className="mt-4 grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </SkeletonGroup>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="p-5">
        <CardEyebrow>At a glance</CardEyebrow>
        <div className="mt-4 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-500">Workspace stats are unavailable right now.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-sm font-medium text-brand-700 hover:text-brand-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
          >
            Try again
          </button>
        </div>
      </Card>
    );
  }

  const items = data?.items ?? [];
  const completed = items.filter((job) => job.status === 'completed').length;
  const failed = items.filter((job) => job.status === 'failed').length;
  const active = items.filter(
    (job) => job.status === 'queued' || job.status === 'running',
  ).length;

  const stats: StatDefinition[] = [
    {
      label: 'Total validations',
      value: String(data?.total ?? items.length),
      hint: items.length === 0 ? 'Run your first check' : 'All time',
      tone: 'neutral',
    },
    {
      label: 'Completed reports',
      value: String(completed),
      hint: completed === 0 ? 'No reports yet' : 'Ready to review',
      tone: 'success',
    },
    {
      label: active > 0 ? 'In progress' : 'Failed jobs',
      value: active > 0 ? String(active) : String(failed),
      hint: active > 0 ? 'Currently running' : failed === 0 ? 'All clear' : 'Needs attention',
      tone: active > 0 ? 'brand' : failed > 0 ? 'danger' : 'neutral',
    },
  ];

  return (
    <Card className="p-5">
      <CardEyebrow>At a glance</CardEyebrow>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-control border border-ink-200/60 bg-surface-sunken/60 px-4 py-3"
          >
            <dt className="text-xs font-medium text-ink-500">{stat.label}</dt>
            <dd className={`mt-1 text-2xl font-bold tabular-nums ${TONE_VALUE_STYLES[stat.tone]}`}>
              {stat.value}
            </dd>
            <p className="text-xs text-ink-400">{stat.hint}</p>
          </div>
        ))}
      </dl>
    </Card>
  );
}
