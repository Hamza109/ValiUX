import { ReportSection } from "./ReportSection";

interface ReportValidationSummaryProps {
  validationSummary: Record<string, unknown>;
}

function formatEntry(key: string, value: unknown): string {
  if (value === null || value === undefined) {
    return "—";
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
}

export function ReportValidationSummary({
  validationSummary,
}: ReportValidationSummaryProps) {
  const entries = Object.entries(validationSummary).filter(
    ([key]) => key !== "scores",
  );

  if (entries.length === 0) {
    return null;
  }

  return (
    <ReportSection
      title='Validation Summary'
      description='Pipeline execution metadata.'
    >
      <dl className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        {entries.map(([key, value]) => (
          <div key={key} className='rounded-control border border-ink-100 bg-surface-sunken px-4 py-3'>
            <dt className='text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500'>
              {key.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}
            </dt>
            <dd className='mt-1.5 text-sm font-medium text-ink-900 break-all'>
              {formatEntry(key, value)}
            </dd>
          </div>
        ))}
      </dl>
    </ReportSection>
  );
}
