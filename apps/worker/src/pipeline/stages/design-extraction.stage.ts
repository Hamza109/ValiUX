import { extractDesignFromFigmaResponse } from '@ux-validator/design-extractor';
import type { DesignSnapshotService } from '../design-snapshot.service';
import type { PipelineContext, PipelineStage, StageResult } from '../pipeline.types';
import { mapExtractionFailure } from '../utils/error-mapper';

export class DesignExtractionStage implements PipelineStage {
  readonly name = 'design_extraction' as const;

  constructor(private readonly designSnapshotService?: DesignSnapshotService) {}

  async execute(ctx: PipelineContext): Promise<StageResult> {
    if (!ctx.figmaNodesResponse) {
      return {
        ok: false,
        errorCode: 'DESIGN_EXTRACTION_FAILED',
        errorMessage: 'Figma node data is missing before design extraction.',
      };
    }

    const result = extractDesignFromFigmaResponse(
      ctx.figmaFileId,
      ctx.figmaNodeId,
      ctx.figmaNodesResponse,
    );

    if (!result.success) {
      const mapped = mapExtractionFailure(result.error.message);
      return { ok: false, ...mapped };
    }

    ctx.extraction = result;
    if (this.designSnapshotService) {
      await this.designSnapshotService.persistFromContext(ctx);
    }
    return { ok: true };
  }
}
