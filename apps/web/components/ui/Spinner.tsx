interface SpinnerProps {
  size?: 'sm' | 'md';
  className?: string;
}

const SIZE = {
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
} as const;

export function Spinner({ size = 'sm', className = '' }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block ${SIZE[size]} animate-spin rounded-full border-current border-t-transparent ${className}`}
    />
  );
}
