import Link from 'next/link';
import type { ReactNode } from 'react';

interface QuickActionCardProps {
  href: string;
  title: string;
  description: string;
  icon: ReactNode;
  accent: 'violet' | 'sky' | 'rose';
}

const accentStyles = {
  violet: 'from-brand-500/10 to-brand-500/0 border-brand-200/70',
  sky: 'from-sky-500/10 to-sky-500/0 border-sky-200/70',
  rose: 'from-rose-500/10 to-rose-500/0 border-rose-200/70',
};

export function QuickActionCard({ href, title, description, icon, accent }: QuickActionCardProps) {
  return (
    <Link
      href={href}
      className={`group relative overflow-hidden rounded-card border bg-surface bg-gradient-to-br p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${accentStyles[accent]}`}
    >
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-control bg-surface shadow-sm ring-1 ring-ink-900/5">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-ink-900">{title}</h3>
      <p className="mt-1 text-sm text-ink-500">{description}</p>
      <span className="mt-4 inline-flex items-center text-sm font-medium text-ink-700 transition-transform group-hover:translate-x-0.5">
        Open
        <svg viewBox="0 0 20 20" fill="currentColor" className="ml-1 h-4 w-4" aria-hidden>
          <path
            fillRule="evenodd"
            d="M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z"
            clipRule="evenodd"
          />
        </svg>
      </span>
    </Link>
  );
}
