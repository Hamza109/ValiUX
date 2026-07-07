import type { AiFinding } from '@ux-validator/ai-review';
import type { RuleFinding } from '@ux-validator/rule-engine';
import type { ScoreType } from '../types/scoring.types';
import type { ScoringWeightsConfig } from './severity-deduction';
import { severityDeduction } from './severity-deduction';
import { mapAiFindingToScoreType, mapRuleFindingToScoreType } from '../mapping/category-to-score';

export interface MappedFinding {
  source: 'rule_engine' | 'ai_review';
  scoreType: ScoreType;
  severity: string;
  dedupKey: string;
}

export function buildDedupKey(
  source: 'rule_engine' | 'ai_review',
  nodeId: string | undefined,
  issueKey: string,
): string {
  return `${source}:${nodeId ?? 'global'}:${issueKey}`;
}

export function dedupFindings(
  ruleFindings: RuleFinding[],
  aiFindings: AiFinding[],
): MappedFinding[] {
  const mapped: MappedFinding[] = [];
  const seen = new Set<string>();

  for (const finding of ruleFindings) {
    const scoreType = mapRuleFindingToScoreType(finding);
    if (!scoreType) {
      continue;
    }

    const dedupKey = buildDedupKey(
      'rule_engine',
      finding.componentRef.nodeId,
      finding.ruleId,
    );
    if (seen.has(dedupKey)) {
      continue;
    }

    seen.add(dedupKey);
    mapped.push({
      source: 'rule_engine',
      scoreType,
      severity: finding.severity,
      dedupKey,
    });
  }

  for (const finding of aiFindings) {
    const scoreType = mapAiFindingToScoreType(finding);
    if (!scoreType) {
      continue;
    }

    const issueKey = finding.dimension ?? finding.id;
    const dedupKey = buildDedupKey('ai_review', finding.nodeId, issueKey);
    const ruleKey = buildDedupKey(
      'rule_engine',
      finding.nodeId,
      issueKey,
    );
    if (seen.has(dedupKey) || seen.has(ruleKey)) {
      continue;
    }

    seen.add(dedupKey);
    mapped.push({
      source: 'ai_review',
      scoreType,
      severity: finding.severity,
      dedupKey,
    });
  }

  return mapped;
}

export function categoryScore(
  findings: MappedFinding[],
  scoreType: ScoreType,
  config: ScoringWeightsConfig,
): number {
  const applicable = findings.filter((finding) => finding.scoreType === scoreType);
  const totalDeduction = applicable.reduce(
    (sum, finding) => sum + severityDeduction(finding.severity, config),
    0,
  );
  const capped = Math.min(totalDeduction, config.maxDeductionPerCategory);
  return Math.max(0, Math.round(config.baselineScore - capped));
}
