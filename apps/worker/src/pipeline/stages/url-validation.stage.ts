import type { PipelineContext, PipelineStage, StageResult } from '../pipeline.types';

export class UrlValidationStage implements PipelineStage {
  readonly name = 'url_validation' as const;

  async execute(ctx: PipelineContext): Promise<StageResult> {
    if (!ctx.figmaFileId || !ctx.figmaNodeId) {
      return {
        ok: false,
        errorCode: 'INVALID_JOB_TARGET',
        errorMessage: 'Validation job is missing figmaFileId or figmaNodeId.',
      };
    }

    return { ok: true };
  }
}
