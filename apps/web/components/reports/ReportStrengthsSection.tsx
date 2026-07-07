import { ReportSection } from "./ReportSection";

function toTextItems(items: unknown[]): string[] {
  return items.map((item) => {
    if (typeof item === "string") {
      return item;
    }
    if (item && typeof item === "object" && "title" in item) {
      const record = item as { title?: string; description?: string };
      return record.description
        ? `${record.title ?? "Item"}: ${record.description}`
        : (record.title ?? JSON.stringify(item));
    }
    return String(item);
  });
}

interface ReportStrengthsSectionProps {
  strengths: unknown[];
}

export function ReportStrengthsSection({
  strengths,
}: ReportStrengthsSectionProps) {
  const items = toTextItems(strengths);
  if (items.length === 0) {
    return null;
  }

  return (
    <ReportSection
      title='Strengths'
      description='Positive patterns identified during validation.'
    >
      <ul className='space-y-2'>
        {items.map((item, index) => {
          const titleMatch = item.match(/^(.*?):\s(.*)$/);
          const title = titleMatch ? titleMatch[1] : null;
          const description = titleMatch ? titleMatch[2] : item;

          return (
            <li key={index} className='flex items-start gap-3 rounded-control bg-emerald-50/50 p-3 border border-emerald-100'>
              <svg viewBox="0 0 20 20" fill="currentColor" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden>
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
              </svg>
              <div>
                {title ? <p className="text-sm font-semibold text-emerald-900">{title}</p> : null}
                <p className={`text-sm text-emerald-800 ${title ? 'mt-0.5' : ''}`}>{description}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </ReportSection>
  );
}

interface ReportImprovementAreasProps {
  improvementAreas: unknown[];
}

export function ReportImprovementAreas({
  improvementAreas,
}: ReportImprovementAreasProps) {
  const items = toTextItems(improvementAreas);
  if (items.length === 0) {
    return null;
  }

  return (
    <ReportSection
      title='Improvement Areas'
      description='High-impact areas to address first.'
    >
      <ul className='space-y-2'>
        {items.map((item, index) => {
          const titleMatch = item.match(/^(.*?):\s(.*)$/);
          const title = titleMatch ? titleMatch[1] : null;
          const description = titleMatch ? titleMatch[2] : item;

          return (
            <li key={index} className='flex items-start gap-3 rounded-control bg-amber-50/50 p-3 border border-amber-100'>
              <svg viewBox="0 0 20 20" fill="currentColor" className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden>
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
              <div>
                {title ? <p className="text-sm font-semibold text-amber-900">{title}</p> : null}
                <p className={`text-sm text-amber-800 ${title ? 'mt-0.5' : ''}`}>{description}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </ReportSection>
  );
}
