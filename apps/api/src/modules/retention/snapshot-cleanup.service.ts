import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createStorageAdapter,
  type StorageAdapter,
} from '@ux-validator/design-snapshot-storage';
import { DesignSnapshotRepository } from '../../infrastructure/database/repositories/design-snapshot.repository';

@Injectable()
export class SnapshotCleanupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SnapshotCleanupService.name);
  private storage!: StorageAdapter;
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly config: ConfigService,
    private readonly designSnapshotRepository: DesignSnapshotRepository,
  ) {}

  onModuleInit(): void {
    this.storage = createStorageAdapter({
      driver: this.config.get<'filesystem' | 's3'>('DESIGN_SNAPSHOT_STORAGE_DRIVER', 'filesystem'),
      filesystemRoot: this.config.get<string>('DESIGN_SNAPSHOT_FILESYSTEM_ROOT'),
      s3: {
        endpoint: this.config.get<string>('OBJECT_STORAGE_ENDPOINT'),
        region: this.config.get<string>('OBJECT_STORAGE_REGION', 'us-east-1'),
        bucket: this.config.get<string>('OBJECT_STORAGE_BUCKET', 'ux-validator-snapshots'),
        accessKeyId: this.config.get<string>('OBJECT_STORAGE_ACCESS_KEY', ''),
        secretAccessKey: this.config.get<string>('OBJECT_STORAGE_SECRET_KEY', ''),
      },
    });

    const intervalMs = 15 * 60 * 1000;
    this.timer = setInterval(() => {
      void this.cleanupExpiredSnapshots();
    }, intervalMs);
    void this.cleanupExpiredSnapshots();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  async cleanupExpiredSnapshots(batchSize = 50): Promise<number> {
    const expired = await this.designSnapshotRepository.findExpiredBatch(batchSize);
    let removed = 0;

    for (const snapshot of expired) {
      try {
        await this.storage.delete(snapshot.storageRef);
        await this.designSnapshotRepository.deleteById(snapshot.id);
        removed += 1;
        this.logger.log(
          `Removed expired design snapshot jobId=${snapshot.validationJobId} ref=${snapshot.storageRef}`,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to remove expired snapshot id=${snapshot.id}: ${error instanceof Error ? error.message : 'unknown error'}`,
        );
      }
    }

    return removed;
  }
}
