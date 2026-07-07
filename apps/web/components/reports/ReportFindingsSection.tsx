import type { ReportFindingDetail } from "@ux-validator/shared-types";
import { findingMatchesCategories } from "@/lib/score-category-mapping";
import { ReportSection } from "./ReportSection";
import { SeverityBadge } from "./SeverityBadge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface ReportFindingsSectionProps {
  findings: ReportFindingDetail[];
  categoryFilter?: string[];
  activeFilterLabel?: string | null;
  onClearFilter?: () => void;
}

export function ReportFindingsSection({
  findings,
  categoryFilter,
  activeFilterLabel,
  onClearFilter,
}: ReportFindingsSectionProps) {
  const filtered = categoryFilter
    ? findings.filter((finding) =>
        findingMatchesCategories(finding.category, categoryFilter),
      )
    : findings;

  return (
    <ReportSection
      id='report-findings'
      title='Detected Issues'
      description='Prioritized findings from rule validation and AI review.'
    >
      {activeFilterLabel && onClearFilter ? (
        <div className='mb-6 flex flex-wrap items-center gap-3 rounded-control bg-brand-50 px-4 py-3 border border-brand-100'>
          <span className='text-sm text-brand-800'>
            Filtered by <strong className="font-semibold">{activeFilterLabel}</strong>
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilter}
            className="ml-auto text-brand-700 hover:bg-brand-100"
          >
            Clear filter
          </Button>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="rounded-control border border-dashed border-ink-300 bg-surface-sunken px-6 py-10 text-center">
          <p className='text-sm text-ink-600'>
            {categoryFilter
              ? "No findings match this category. Try another score or clear the filter."
              : "No issues detected. Your design passed all prioritized checks."}
          </p>
        </div>
      ) : (
        <ul className='space-y-4'>
          {filtered.map((finding) => (
            <li key={finding.id}>
              <Card className='p-5 sm:p-6'>
                <div className='flex flex-wrap items-center gap-3'>
                  <SeverityBadge severity={finding.severity} />
                  <span className='text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500'>
                    {finding.category}
                  </span>
                  <span className='ml-auto rounded bg-ink-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-600'>
                    {finding.source === "rule_engine" ? "Rule" : "AI"}
                  </span>
                </div>
                <h3 className='mt-3 text-base font-semibold text-ink-900'>
                  {finding.title}
                </h3>
                <p className='mt-1.5 text-sm text-ink-700'>
                  {finding.description}
                </p>
                <details className='group mt-4'>
                  <summary className='inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded'>
                    View details
                    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden>
                      <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                    </svg>
                  </summary>
                  <div className='mt-4 space-y-3 rounded-control bg-surface-sunken p-4 text-sm text-ink-700 border border-ink-100'>
                    <p>
                      <span className='font-semibold text-ink-900 block mb-0.5'>Reason</span>{" "}
                      {finding.reason}
                    </p>
                    <p>
                      <span className='font-semibold text-ink-900 block mb-0.5'>
                        Recommendation
                      </span>{" "}
                      {finding.recommendation}
                    </p>
                    <p>
                      <span className='font-semibold text-ink-900 block mb-0.5'>Impact</span>{" "}
                      {finding.impact}
                    </p>
                    {finding.affectedComponentRef ? (
                      <p>
                        <span className='font-semibold text-ink-900 block mb-0.5'>
                          Component
                        </span>{" "}
                        <code className="rounded bg-ink-200/50 px-1.5 py-0.5 font-mono text-xs">{finding.affectedComponentRef}</code>
                      </p>
                    ) : null}
                  </div>
                </details>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </ReportSection>
  );
}
