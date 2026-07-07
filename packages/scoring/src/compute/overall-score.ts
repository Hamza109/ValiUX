import type { ScoreMap } from '../types/scoring.types';

const CATEGORY_SCORE_TYPES = [
  'accessibility',
  'visual_design',
  'consistency',
  'content',
  'heuristic',
] as const;

export function computeOverallUx(scores: ScoreMap): number {
  const values = CATEGORY_SCORE_TYPES.map((type) => scores[type]);
  const total = values.reduce((sum, value) => sum + value, 0);
  return Math.round(total / values.length);
}
