import { Global, Inject, Module, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import {
  VALIDATION_JOBS_QUEUE,
  type ValidationJobQueuePayload,
} from './validation-job.queue';

export const VALIDATION_JOB_QUEUE = Symbol('VALIDATION_JOB_QUEUE');

@Global()
@Module({
  providers: [
    {
      provide: VALIDATION_JOB_QUEUE,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const redisUrl = config.get<string>('REDIS_URL', 'redis://localhost:6379');
        return new Queue<ValidationJobQueuePayload>(VALIDATION_JOBS_QUEUE, {
          connection: { url: redisUrl, maxRetriesPerRequest: null },
        });
      },
    },
  ],
  exports: [VALIDATION_JOB_QUEUE],
})
export class QueueModule implements OnModuleDestroy {
  constructor(
    @Inject(VALIDATION_JOB_QUEUE)
    private readonly queue: Queue<ValidationJobQueuePayload>,
  ) {}

  async onModuleDestroy(): Promise<void> {
    await this.queue.close();
  }
}
