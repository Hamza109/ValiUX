import { Injectable, Logger } from '@nestjs/common';
import type {
  PipelineContext,
  PipelineOrchestratorResult,
  PipelineStage,
  PipelineStageName,
} from './pipeline.types';
import { UrlValidationStage } from './stages/url-validation.stage';
import { FigmaFetchStage } from './stages/figma-fetch.stage';
import { DesignExtractionStage } from './stages/design-extraction.stage';
import { ComponentClassificationStage } from './stages/component-classification.stage';
import { RuleValidationStage } from './stages/rule-validation.stage';
import { AiReviewStage } from './stages/ai-review.stage';
import { ScoringStage } from './stages/scoring.stage';
import { ReportGenerationStage } from './stages/report-generation.stage';
import { JobStatusUpdater } from '../services/job-status-updater';
import { WorkerTokenResolver } from '../services/token-resolver';
import { WorkerReportPersister } from '../services/report-persister';
import { DesignSnapshotService } from './design-snapshot.service';

@Injectable()
export class PipelineOrchestrator {
  private readonly logger = new Logger(PipelineOrchestrator.name);
  private readonly stages: PipelineStage[];

  constructor(
    private readonly jobStatusUpdater: JobStatusUpdater,
    tokenResolver: WorkerTokenResolver,
    reportPersister: WorkerReportPersister,
    designSnapshotService: DesignSnapshotService,
  ) {
    this.stages = [
      new UrlValidationStage(),
      new FigmaFetchStage(tokenResolver),
      new DesignExtractionStage(designSnapshotService),
      new ComponentClassificationStage(),
      new RuleValidationStage(),
      new AiReviewStage(),
      new ScoringStage(),
      new ReportGenerationStage(reportPersister),
    ];
  }

  async run(job: {
    id: string;
    userId: string;
    figmaFileId: string;
    figmaNodeId: string | null;
  }): Promise<PipelineOrchestratorResult> {
    const ctx: PipelineContext = {
      jobId: job.id,
      userId: job.userId,
      figmaFileId: job.figmaFileId,
      figmaNodeId: job.figmaNodeId ?? '',
      ruleFindings: undefined,
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    for (const stage of this.stages) {
      await this.jobStatusUpdater.updateStage(job.id, stage.name);
      this.logger.log(`Job ${job.id} stage=${stage.name}`);

      const result = await stage.execute(ctx);
      if (!result.ok) {
        return {
          success: false,
          errorCode: result.errorCode,
          errorMessage: result.errorMessage,
          failedStage: stage.name,
        };
      }
    }

    if (!ctx.reportId) {
      return {
        success: false,
        errorCode: 'REPORT_GENERATION_FAILED',
        errorMessage: 'Report was not created.',
        failedStage: 'report_generation',
      };
    }

    return { success: true, reportId: ctx.reportId };
  }

  getStageNames(): PipelineStageName[] {
    return this.stages.map((stage) => stage.name);
  }
}
