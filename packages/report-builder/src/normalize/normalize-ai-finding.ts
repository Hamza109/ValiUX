import type { AiFinding } from '@ux-validator/ai-review';
import type { ReportFinding } from '../types/report-finding.types';
import { mapSeverity } from './severity';

function hasRequiredText(value: string | undefined, minLength = 10): boolean {
  return Boolean(value && value.trim().length >= minLength);
}

export function normalizeAiFinding(finding: AiFinding): ReportFinding | null {
  if (
    !hasRequiredText(finding.description) ||
    !hasRequiredText(finding.reason) ||
    !hasRequiredText(finding.recommendation) ||
    !hasRequiredText(finding.impact)
  ) {
    return null;
  }

  return {
    id: finding.id,
    source: 'ai_review',
    category: finding.category,
    severity: mapSeverity(finding.severity),
    title: finding.title,
    description: finding.description,
    reason: finding.reason!,
    recommendation: finding.recommendation!,
    impact: finding.impact!,
    affectedComponentRef: finding.nodeId,
    dimension: finding.dimension,
  };
}
