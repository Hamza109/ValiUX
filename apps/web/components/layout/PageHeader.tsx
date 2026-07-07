interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
}

export function PageHeader({ eyebrow, title, description }: PageHeaderProps) {
  return (
    <header className="mb-8">
      {eyebrow ? (
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600">
          {eyebrow}
        </p>
      ) : null}
      <h1
        className={`font-bold tracking-tight text-ink-900 ${eyebrow ? 'mt-2 text-3xl' : 'text-3xl sm:text-4xl'}`}
      >
        {title}
      </h1>
      {description ? <p className="mt-2 max-w-2xl text-ink-500">{description}</p> : null}
    </header>
  );
}
