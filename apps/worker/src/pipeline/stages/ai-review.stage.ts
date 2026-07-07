import { runAiReview } from '@ux-validator/ai-review';
import type { PipelineContext, PipelineStage, StageResult } from '../pipeline.types';

export class AiReviewStage implements PipelineStage {
  readonly name = 'ai_review' as const;

  async execute(ctx: PipelineContext): Promise<StageResult> {
    if (!ctx.extraction) {
      return { ok: true };
    }

    const result = await runAiReview({
      jobId: ctx.jobId,
      extraction: ctx.extraction,
      classification: ctx.classification?.dataset,
      ruleFindings: ctx.ruleFindings ?? [],
    });

    if (!result.success) {
      return { ok: true };
    }

    ctx.aiFindings = result.findings;
    ctx.aiFindingCount = result.findings.length;
    return { ok: true };
  }
}
