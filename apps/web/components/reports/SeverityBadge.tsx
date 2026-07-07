import type { FindingSeverity } from "@ux-validator/shared-types";
import { getSeverityLabel } from "@/lib/report-labels";

const SEVERITY_STYLES: Record<FindingSeverity, string> = {
  critical: "bg-rose-100 text-rose-800 ring-rose-200",
  high: "bg-orange-100 text-orange-800 ring-orange-200",
  medium: "bg-amber-100 text-amber-900 ring-amber-200",
  low: "bg-sky-100 text-sky-800 ring-sky-200",
  informational: "bg-ink-100 text-ink-700 ring-ink-200",
};

interface SeverityBadgeProps {
  severity: FindingSeverity;
}

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${SEVERITY_STYLES[severity]}`}
    >
      {getSeverityLabel(severity)}
    </span>
  );
}
