export type ScoringSeverity =
  | 'critical'
  | 'high'
  | 'medium'
  | 'low'
  | 'info'
  | 'informational';

export interface ScoringWeightsConfig {
  version: string;
  severityDeductions: Record<ScoringSeverity, number>;
  maxDeductionPerCategory: number;
  baselineScore: number;
}

export function severityDeduction(
  severity: string,
  config: ScoringWeightsConfig,
): number {
  const key = severity === 'info' ? 'info' : severity;
  return config.severityDeductions[key as ScoringSeverity] ?? 0;
}
