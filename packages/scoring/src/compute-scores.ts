import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AiFinding } from '@ux-validator/ai-review';
import type { RuleFinding } from '@ux-validator/rule-engine';
import {
  categoryScore,
  dedupFindings,
} from './compute/dedup-findings';
import { computeOverallUx } from './compute/overall-score';
import type { ScoringWeightsConfig } from './compute/severity-deduction';
import type { ScoreMap, ScoringInput, ScoringResult } from './types/scoring.types';
import { SCORE_TYPES } from './types/scoring.types';

function loadWeightsConfig(): ScoringWeightsConfig {
  const configPath = join(__dirname, 'config', 'scoring-weights.v1.json');
  return JSON.parse(readFileSync(configPath, 'utf-8')) as ScoringWeightsConfig;
}

export function computeScores(input: ScoringInput): ScoringResult {
  const config = input.config ?? loadWeightsConfig();
  const ruleFindings = input.ruleFindings ?? [];
  const aiFindings = input.aiFindings ?? [];
  const mapped = dedupFindings(ruleFindings, aiFindings);

  const partialScores = {
    accessibility: categoryScore(mapped, 'accessibility', config),
    visual_design: categoryScore(mapped, 'visual_design', config),
    consistency: categoryScore(mapped, 'consistency', config),
    content: categoryScore(mapped, 'content', config),
    heuristic: categoryScore(mapped, 'heuristic', config),
  } satisfies Omit<ScoreMap, 'overall_ux'>;

  const scores: ScoreMap = {
    ...partialScores,
    overall_ux: computeOverallUx({
      ...partialScores,
      overall_ux: 0,
    }),
  };

  for (const type of SCORE_TYPES) {
    const value = scores[type];
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      scores[type] = Math.max(0, Math.min(100, Math.round(value)));
    }
  }

  return { success: true, scores };
}

export type { RuleFinding, AiFinding };
