import type { ReactNode } from 'react';

interface ProtectedPlaceholderProps {
  title?: string;
  description: string;
  children?: ReactNode;
}

export function ProtectedPlaceholder({ title, description, children }: ProtectedPlaceholderProps) {
  return (
    <section className="rounded-2xl border border-dashed border-slate-200 bg-white/80 p-8 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
        <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" aria-hidden>
          <path
            d="M12 8v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {title ? <h2 className="mt-4 text-xl font-semibold text-slate-900">{title}</h2> : null}
      <p className={`mx-auto max-w-md text-slate-600 ${title ? 'mt-2' : 'mt-4'}`}>{description}</p>
      {children}
    </section>
  );
}
