import { ReportSection } from "./ReportSection";

function toRecommendationItems(items: unknown[]): string[] {
  return items.map((item) => {
    if (typeof item === "string") {
      return item;
    }
    if (item && typeof item === "object") {
      const record = item as {
        title?: string;
        description?: string;
        priority?: string;
      };
      const prefix = record.priority ? `[${record.priority}] ` : "";
      if (record.title && record.description) {
        return `${prefix}${record.title}: ${record.description}`;
      }
      return (
        prefix + (record.title ?? record.description ?? JSON.stringify(item))
      );
    }
    return String(item);
  });
}

interface ReportRecommendationsSectionProps {
  recommendations: unknown[];
}

export function ReportRecommendationsSection({
  recommendations,
}: ReportRecommendationsSectionProps) {
  const items = toRecommendationItems(recommendations);
  if (items.length === 0) {
    return null;
  }

  return (
    <ReportSection
      title='Recommendations'
      description='Actionable next steps for your design.'
    >
      <ul className='space-y-3'>
        {items.map((item, index) => {
          // Parse out priority if present
          const priorityMatch = item.match(/^\[(.*?)\] (.*)$/);
          const priority = priorityMatch ? priorityMatch[1] : null;
          const text = priorityMatch ? priorityMatch[2] : item;
          
          // Parse out title if present
          const titleMatch = text.match(/^(.*?):\s(.*)$/);
          const title = titleMatch ? titleMatch[1] : null;
          const description = titleMatch ? titleMatch[2] : text;

          return (
            <li key={index} className='flex gap-4 rounded-control bg-surface-sunken p-4 border border-ink-100'>
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                {index + 1}
              </div>
              <div>
                {title ? (
                  <p className="text-sm font-semibold text-ink-900">
                    {priority ? <span className="mr-2 inline-flex items-center rounded-sm bg-ink-200 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-700">{priority}</span> : null}
                    {title}
                  </p>
                ) : null}
                <p className={`text-sm text-ink-700 ${title ? 'mt-1' : ''}`}>{description}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </ReportSection>
  );
}
