import { computeScores } from '@ux-validator/scoring';
import type { PipelineContext, PipelineStage, StageResult } from '../pipeline.types';

export class ScoringStage implements PipelineStage {
  readonly name = 'scoring' as const;

  async execute(ctx: PipelineContext): Promise<StageResult> {
    const result = computeScores({
      jobId: ctx.jobId,
      ruleFindings: ctx.ruleFindings ?? [],
      aiFindings: ctx.aiFindings ?? [],
      ruleFindingCount: ctx.ruleFindingCount,
      aiFindingCount: ctx.aiFindingCount,
    });

    ctx.scores = result.scores;
    return { ok: true };
  }
}
