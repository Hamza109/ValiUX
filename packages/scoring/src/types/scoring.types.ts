import type { AiFinding } from '@ux-validator/ai-review';
import type { RuleFinding } from '@ux-validator/rule-engine';
import type { ScoringWeightsConfig } from '../compute/severity-deduction';

export const SCORE_TYPES = [
  'overall_ux',
  'accessibility',
  'visual_design',
  'consistency',
  'content',
  'heuristic',
] as const;

export type ScoreType = (typeof SCORE_TYPES)[number];

export type ScoreMap = Record<ScoreType, number>;

export interface ScoringInput {
  jobId: string;
  ruleFindings?: RuleFinding[];
  aiFindings?: AiFinding[];
  ruleFindingCount?: number;
  aiFindingCount?: number;
  config?: ScoringWeightsConfig;
}

export interface ScoringResult {
  success: true;
  scores: ScoreMap;
}
