import 'reflect-metadata';
import { config } from 'dotenv';
import { join } from 'path';
import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module';
import { ValidationJobProcessor } from './validation-job.processor';
import { TokenVaultService } from '../../api/src/common/services/token-vault.service';

config({ path: join(__dirname, '../../../.env') });
config();

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(WorkerModule, {
    logger: ['error', 'warn', 'log'],
  });

  await app.get(TokenVaultService).onModuleInit();

  const processor = app.get(ValidationJobProcessor);
  processor.start();

  const shutdown = async () => {
    await app.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((error) => {
  console.error('Worker failed to start', error);
  process.exit(1);
});
