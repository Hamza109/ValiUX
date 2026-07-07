import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";

interface ReportSectionProps {
  id?: string;
  title: string;
  description?: string;
  children: ReactNode;
}

export function ReportSection({
  id,
  title,
  description,
  children,
}: ReportSectionProps) {
  return (
    <Card
      id={id}
      aria-labelledby={id ? `${id}-heading` : undefined}
      className='p-6 sm:p-8'
    >
      <div className='mb-6 border-b border-ink-100 pb-4'>
        <h2
          id={id ? `${id}-heading` : undefined}
          className='text-lg font-semibold text-ink-900'
        >
          {title}
        </h2>
        {description ? (
          <p className='mt-1 text-sm text-ink-500'>{description}</p>
        ) : null}
      </div>
      {children}
    </Card>
  );
}
