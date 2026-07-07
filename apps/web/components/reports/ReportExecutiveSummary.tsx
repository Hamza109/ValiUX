import { ReportSection } from "./ReportSection";

interface ReportExecutiveSummaryProps {
  summary: string;
}

export function ReportExecutiveSummary({
  summary,
}: ReportExecutiveSummaryProps) {
  return (
    <ReportSection
      title='Executive Summary'
      description='High-level overview of validation results.'
    >
      <div className="rounded-control bg-surface-sunken p-5 text-sm leading-relaxed text-ink-700 border border-ink-100">
        {summary}
      </div>
    </ReportSection>
  );
}
