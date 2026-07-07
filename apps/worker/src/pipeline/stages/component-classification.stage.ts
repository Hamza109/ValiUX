import {
  classifyComponents,
  toComponentClassificationInput,
} from '@ux-validator/component-classifier';
import type { PipelineContext, PipelineStage, StageResult } from '../pipeline.types';
import { mapClassificationFailure } from '../utils/error-mapper';

export class ComponentClassificationStage implements PipelineStage {
  readonly name = 'component_classification' as const;

  async execute(ctx: PipelineContext): Promise<StageResult> {
    if (!ctx.extraction) {
      return {
        ok: false,
        errorCode: 'COMPONENT_CLASSIFICATION_FAILED',
        errorMessage: 'Design extraction output is missing before classification.',
      };
    }

    const input = toComponentClassificationInput(ctx.extraction);
    const result = classifyComponents(input);

    if (!result.success) {
      const mapped = mapClassificationFailure(result.error.message);
      return { ok: false, ...mapped };
    }

    ctx.classification = result;
    return { ok: true };
  }
}
