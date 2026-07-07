import { runRuleValidation, RULE_VALIDATION_FAILED } from '@ux-validator/rule-engine';
import type { PipelineContext, PipelineStage, StageResult } from '../pipeline.types';

export class RuleValidationStage implements PipelineStage {
  readonly name = 'rule_validation' as const;

  async execute(ctx: PipelineContext): Promise<StageResult> {
    if (!ctx.extraction) {
      return {
        ok: false,
        errorCode: RULE_VALIDATION_FAILED,
        errorMessage: 'Design extraction result is required before rule validation',
      };
    }

    const classifiedCount = ctx.classification?.dataset.interactive.classifiedComponents.length ?? 0;
    const result = runRuleValidation({
      jobId: ctx.jobId,
      typography: ctx.extraction.typography,
      colors: ctx.extraction.colors,
      layout: ctx.extraction.layout,
      hierarchy: ctx.extraction.hierarchy,
      classification: ctx.classification?.dataset,
      variablesComponents: ctx.extraction.variablesComponents,
      classifiedComponentCount: classifiedCount,
    });

    if (!result.success) {
      return {
        ok: false,
        errorCode: result.errorCode,
        errorMessage: result.errorMessage,
      };
    }

    ctx.ruleFindings = result.findings;
    ctx.ruleFindingCount = result.findings.length;
    return { ok: true };
  }
}
