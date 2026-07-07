import type { ReactNode, HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}

export function Card({ children, className = '', interactive = false, ...props }: CardProps) {
  return (
    <div
      className={`rounded-card border border-ink-200/70 bg-surface shadow-card ${
        interactive ? 'transition hover:-translate-y-0.5 hover:shadow-card-hover' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

interface CardEyebrowProps {
  children: ReactNode;
}

export function CardEyebrow({ children }: CardEyebrowProps) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500">
      {children}
    </p>
  );
}
