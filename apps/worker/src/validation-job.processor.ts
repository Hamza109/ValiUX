import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Worker } from 'bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { sanitizeForLog } from '@ux-validator/shared-utils';
import { VALIDATION_JOBS_QUEUE } from '../../api/src/modules/queue/validation-job.queue';
import type { ValidationJobQueuePayload } from '../../api/src/modules/queue/validation-job.queue';
import { ValidationJob } from '../../api/src/infrastructure/database/entities/validation-job.entity';
import { PipelineOrchestrator } from './pipeline/pipeline.orchestrator';
import { JobStatusUpdater } from './services/job-status-updater';

@Injectable()
export class ValidationJobProcessor implements OnModuleDestroy {
  private readonly logger = new Logger(ValidationJobProcessor.name);
  private worker!: Worker<ValidationJobQueuePayload>;

  constructor(
    private readonly config: ConfigService,
    private readonly orchestrator: PipelineOrchestrator,
    private readonly jobStatusUpdater: JobStatusUpdater,
    @InjectRepository(ValidationJob)
    private readonly jobRepo: Repository<ValidationJob>,
  ) {}

  start(): void {
    const redisUrl = this.config.get<string>('REDIS_URL', 'redis://localhost:6379');

    this.worker = new Worker<ValidationJobQueuePayload>(
      VALIDATION_JOBS_QUEUE,
      async (job) => this.processJob(job.data.jobId),
      { connection: { url: redisUrl, maxRetriesPerRequest: null } },
    );

    this.worker.on('failed', (job, error) => {
      this.logger.error(
        `Queue job failed jobId=${job?.data.jobId}`,
        sanitizeForLog(error),
      );
    });
  }

  async processJob(jobId: string): Promise<void> {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) {
      this.logger.warn(`Validation job not found: ${jobId}`);
      return;
    }

    if (!job.figmaNodeId) {
      await this.jobStatusUpdater.markFailed(
        jobId,
        'INVALID_JOB_TARGET',
        'Validation job is missing figmaNodeId.',
        'url_validation',
      );
      return;
    }

    await this.jobStatusUpdater.markRunning(jobId);

    const result = await this.orchestrator.run(job);
    if (!result.success) {
      await this.jobStatusUpdater.markFailed(
        jobId,
        result.errorCode,
        result.errorMessage,
        result.failedStage,
      );
      return;
    }

    await this.jobStatusUpdater.markCompleted(jobId);
    this.logger.log(`Validation job completed jobId=${jobId} reportId=${result.reportId}`);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.worker) {
      await this.worker.close();
    }
  }
}
