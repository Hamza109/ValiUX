import type { ReactNode } from 'react';

type AlertTone = 'error' | 'warning' | 'success' | 'info';

interface AlertProps {
  tone: AlertTone;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

const TONE_STYLES: Record<
  AlertTone,
  { container: string; icon: string; title: string; body: string; path: string }
> = {
  error: {
    container: 'border-rose-200 bg-rose-50',
    icon: 'text-rose-600',
    title: 'text-rose-900',
    body: 'text-rose-800',
    path: 'M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z',
  },
  warning: {
    container: 'border-amber-200 bg-amber-50',
    icon: 'text-amber-600',
    title: 'text-amber-900',
    body: 'text-amber-800',
    path: 'M12 8v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  },
  success: {
    container: 'border-emerald-200 bg-emerald-50',
    icon: 'text-emerald-600',
    title: 'text-emerald-900',
    body: 'text-emerald-800',
    path: 'm9 12.5 2 2 4-4M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  },
  info: {
    container: 'border-brand-200 bg-brand-50',
    icon: 'text-brand-600',
    title: 'text-brand-900',
    body: 'text-brand-800',
    path: 'M12 16v-4m0-4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  },
};

export function Alert({ tone, title, children, action, className = '' }: AlertProps) {
  const styles = TONE_STYLES[tone];
  const role = tone === 'error' || tone === 'warning' ? 'alert' : 'status';

  return (
    <div
      role={role}
      aria-live={role === 'status' ? 'polite' : undefined}
      className={`flex gap-3 rounded-control border p-4 ${styles.container} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={`mt-0.5 h-5 w-5 shrink-0 ${styles.icon}`}
        aria-hidden
      >
        <path d={styles.path} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="min-w-0 flex-1">
        {title ? <p className={`text-sm font-semibold ${styles.title}`}>{title}</p> : null}
        <div className={`text-sm ${styles.body} ${title ? 'mt-0.5' : ''}`}>{children}</div>
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
    </div>
  );
}
