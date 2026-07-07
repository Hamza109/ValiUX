import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ValidationJob } from '../../../api/src/infrastructure/database/entities/validation-job.entity';
import type { PipelineStageName } from '../pipeline/pipeline.types';

@Injectable()
export class JobStatusUpdater {
  constructor(
    @InjectRepository(ValidationJob)
    private readonly repo: Repository<ValidationJob>,
  ) {}

  async markRunning(jobId: string): Promise<void> {
    await this.repo.update(jobId, {
      status: 'running',
      startedAt: new Date(),
      currentStage: 'url_validation',
      errorCode: null,
      errorMessage: null,
    });
  }

  async updateStage(jobId: string, stage: PipelineStageName): Promise<void> {
    await this.repo.update(jobId, { currentStage: stage });
  }

  async markCompleted(jobId: string): Promise<void> {
    await this.repo.update(jobId, {
      status: 'completed',
      currentStage: 'report_generation',
      completedAt: new Date(),
      errorCode: null,
      errorMessage: null,
    });
  }

  async markFailed(
    jobId: string,
    errorCode: string,
    errorMessage: string,
    stage: PipelineStageName,
  ): Promise<void> {
    await this.repo.update(jobId, {
      status: 'failed',
      currentStage: stage,
      errorCode,
      errorMessage,
      completedAt: new Date(),
    });
  }
}
