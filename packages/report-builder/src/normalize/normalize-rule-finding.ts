import type { RuleFinding } from '@ux-validator/rule-engine';
import type { ReportFinding } from '../types/report-finding.types';
import { mapSeverity } from './severity';

function hasRequiredText(value: string | undefined): boolean {
  return Boolean(value && value.trim().length > 0);
}

export function normalizeRuleFinding(finding: RuleFinding): ReportFinding | null {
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
    source: 'rule_engine',
    category: finding.category,
    severity: mapSeverity(finding.severity),
    title: finding.title,
    description: finding.description,
    reason: finding.reason,
    recommendation: finding.recommendation,
    impact: finding.impact,
    affectedComponentRef: finding.componentRef.nodeId,
    ruleId: finding.ruleId,
  };
}
