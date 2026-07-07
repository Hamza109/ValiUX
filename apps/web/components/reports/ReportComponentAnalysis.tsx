import { ReportSection } from "./ReportSection";

interface ComponentAnalysisItem {
  componentRef?: string;
  componentType?: string;
  findingCount?: number;
  summary?: string;
}

interface ReportComponentAnalysisProps {
  componentAnalysis: unknown[];
}

export function ReportComponentAnalysis({
  componentAnalysis,
}: ReportComponentAnalysisProps) {
  const items = componentAnalysis.filter(
    (item): item is ComponentAnalysisItem =>
      typeof item === "object" && item !== null,
  );

  if (items.length === 0) {
    return null;
  }

  return (
    <ReportSection
      title='Component Analysis'
      description='Findings grouped by component.'
    >
      <div className='overflow-hidden rounded-control border border-ink-200/70 bg-surface'>
        <div className='overflow-x-auto'>
          <table className='min-w-full text-left text-sm'>
            <thead className='border-b border-ink-200/70 bg-surface-sunken text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500'>
              <tr>
                <th scope='col' className='px-4 py-3'>
                  Component
                </th>
                <th scope='col' className='px-4 py-3'>
                  Type
                </th>
                <th scope='col' className='px-4 py-3'>
                  Findings
                </th>
                <th scope='col' className='px-4 py-3'>
                  Summary
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {items.map((item) => (
                <tr
                  key={`${item.componentRef}-${item.componentType}`}
                  className='transition-colors hover:bg-ink-50/50'
                >
                  <td className='px-4 py-3 font-mono text-xs font-medium text-ink-900'>
                    {item.componentRef ?? "—"}
                  </td>
                  <td className='px-4 py-3 text-ink-700'>
                    {item.componentType ?? "—"}
                  </td>
                  <td className='px-4 py-3 text-ink-700'>
                    {item.findingCount ?? 0}
                  </td>
                  <td className='px-4 py-3 text-ink-600'>
                    {item.summary ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ReportSection>
  );
}
