import type { AiFinding } from '@ux-validator/ai-review';
import type { RuleFinding } from '@ux-validator/rule-engine';
import type { ReportFinding } from '../types/report-finding.types';
import { normalizeAiFinding } from './normalize-ai-finding';
import { normalizeRuleFinding } from './normalize-rule-finding';
import { sortFindingsBySeverity } from './severity';

export function mergeFindings(
  ruleFindings: RuleFinding[],
  aiFindings: AiFinding[],
): ReportFinding[] {
  const merged: ReportFinding[] = [];
  const seen = new Set<string>();

  for (const finding of ruleFindings) {
    const normalized = normalizeRuleFinding(finding);
    if (!normalized) {
      continue;
    }

    const key = `${normalized.source}:${normalized.affectedComponentRef ?? 'global'}:${normalized.ruleId ?? normalized.id}`;
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    merged.push(normalized);
  }

  for (const finding of aiFindings) {
    const normalized = normalizeAiFinding(finding);
    if (!normalized) {
      continue;
    }

    const key = `${normalized.source}:${normalized.affectedComponentRef ?? 'global'}:${normalized.dimension ?? normalized.id}`;
    const ruleKey = `rule_engine:${normalized.affectedComponentRef ?? 'global'}:${normalized.dimension ?? normalized.id}`;
    if (seen.has(key) || seen.has(ruleKey)) {
      continue;
    }

    seen.add(key);
    merged.push(normalized);
  }

  return sortFindingsBySeverity(merged);
}
