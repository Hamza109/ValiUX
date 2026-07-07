export {
  SCORE_TYPES,
  type ScoreMap,
  type ScoreType,
  type ScoringInput,
  type ScoringResult,
} from './types/scoring.types';

export { computeScores } from './compute-scores';
export { dedupFindings, categoryScore } from './compute/dedup-findings';
export { computeOverallUx } from './compute/overall-score';
export { mapRuleFindingToScoreType, mapAiFindingToScoreType } from './mapping/category-to-score';
