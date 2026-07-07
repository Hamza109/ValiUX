import { buildReport, mergeFindings } from '@ux-validator/report-builder';
import type { ReportPersister } from '../../services/report-persister';
import type { PipelineContext, PipelineStage, StageResult } from '../pipeline.types';

export class ReportGenerationStage implements PipelineStage {
  readonly name = 'report_generation' as const;

  constructor(private readonly reportPersister: ReportPersister) {}

  async execute(ctx: PipelineContext): Promise<StageResult> {
    if (!ctx.scores) {
      return {
        ok: false,
        errorCode: 'REPORT_GENERATION_FAILED',
        errorMessage: 'Scores are missing before report generation.',
      };
    }

    const classifiedCount =
      (ctx.classification?.dataset.interactive.classifiedComponents.length ?? 0) +
      (ctx.classification?.dataset.navigation.classifiedComponents.length ?? 0) +
      (ctx.classification?.dataset.content.classifiedComponents.length ?? 0);

    const findings = mergeFindings(ctx.ruleFindings ?? [], ctx.aiFindings ?? []);

    const payload = buildReport({
      jobId: ctx.jobId,
      scores: ctx.scores,
      classifiedComponentCount: classifiedCount,
      findings,
    });

    const report = await this.reportPersister.createFromPayload(
      ctx.jobId,
      ctx.userId,
      payload,
    );

    ctx.reportId = report.id;
    return { ok: true };
  }
}
