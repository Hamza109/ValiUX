import { Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { Queue } from 'bullmq';
import { API_ERROR_CODES } from '@ux-validator/shared-types';
import { VALIDATION_JOB_QUEUE } from '../queue/queue.module';
import type { ValidationJobQueuePayload } from '../queue/validation-job.queue';

@Injectable()
export class ValidationQueueService {
  private readonly logger = new Logger(ValidationQueueService.name);

  constructor(
    @Inject(VALIDATION_JOB_QUEUE)
    private readonly queue: Queue<ValidationJobQueuePayload>,
  ) {}

  async enqueue(jobId: string): Promise<void> {
    try {
      await this.queue.add('process', { jobId }, { removeOnComplete: true, removeOnFail: false });
    } catch (error) {
      this.logger.error(`Failed to enqueue validation job ${jobId}`, error);
      throw new ServiceUnavailableException({
        code: API_ERROR_CODES.QUEUE_UNAVAILABLE,
        message: 'Validation queue is temporarily unavailable. Please try again shortly.',
      });
    }
  }
}
