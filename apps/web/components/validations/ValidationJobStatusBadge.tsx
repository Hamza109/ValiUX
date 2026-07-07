import type { ValidationJobStatus } from '@ux-validator/shared-types';

const STATUS_STYLES: Record<
  ValidationJobStatus,
  { label: string; className: string; dot: string }
> = {
  queued: {
    label: 'Queued',
    className: 'bg-ink-100 text-ink-700 ring-ink-200',
    dot: 'bg-ink-400',
  },
  running: {
    label: 'Running',
    className: 'bg-brand-100 text-brand-800 ring-brand-200',
    dot: 'bg-brand-500 animate-pulse',
  },
  completed: {
    label: 'Completed',
    className: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    dot: 'bg-emerald-500',
  },
  failed: {
    label: 'Failed',
    className: 'bg-rose-100 text-rose-800 ring-rose-200',
    dot: 'bg-rose-500',
  },
};

const FALLBACK_STYLE = STATUS_STYLES.queued;

interface ValidationJobStatusBadgeProps {
  status: ValidationJobStatus;
}

export function ValidationJobStatusBadge({ status }: ValidationJobStatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? { ...FALLBACK_STYLE, label: status };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${style.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden />
      {style.label}
    </span>
  );
}
