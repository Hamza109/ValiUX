interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div
      aria-hidden
      className={`relative overflow-hidden rounded-control bg-ink-100 ${className}`}
    >
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
    </div>
  );
}

interface SkeletonGroupProps {
  label?: string;
  children: React.ReactNode;
  className?: string;
}

export function SkeletonGroup({ label = 'Loading', children, className = '' }: SkeletonGroupProps) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className={className}>
      {children}
      <span className="sr-only">{label}…</span>
    </div>
  );
}
