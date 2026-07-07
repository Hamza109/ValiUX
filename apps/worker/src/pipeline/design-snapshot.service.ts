import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  buildSnapshotPayload,
  createStorageAdapter,
  serializeSnapshotPayload,
  type StorageAdapter,
} from '@ux-validator/design-snapshot-storage';
import { DesignSnapshotRepository } from '../../../api/src/infrastructure/database/repositories/design-snapshot.repository';
import {
  computeExpiresAt,
  resolveSnapshotTtlHours,
} from '../../../api/src/infrastructure/database/utils/snapshot-ttl.util';
import type { PipelineContext } from './pipeline.types';

@Injectable()
export class DesignSnapshotService {
  private storage!: StorageAdapter;

  constructor(
    private readonly config: ConfigService,
    private readonly designSnapshotRepository: DesignSnapshotRepository,
  ) {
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
  }

  async persistFromContext(ctx: PipelineContext): Promise<void> {
    if (!ctx.extraction) {
      return;
    }

    const existing = await this.designSnapshotRepository.findByJobId(ctx.jobId);
    if (existing) {
      return;
    }

    const payload = buildSnapshotPayload({
      jobId: ctx.jobId,
      figmaFileId: ctx.figmaFileId,
      figmaNodeId: ctx.figmaNodeId,
      extraction: ctx.extraction,
    });

    const storageRef = `${ctx.jobId}.json`;
    await this.storage.put(storageRef, serializeSnapshotPayload(payload));

    const ttlHours = resolveSnapshotTtlHours(
      this.config.get<string>('DESIGN_SNAPSHOT_TTL_HOURS'),
    );

    await this.designSnapshotRepository.create({
      validationJobId: ctx.jobId,
      storageRef,
      retentionPolicy: 'ephemeral',
      expiresAt: computeExpiresAt(ttlHours),
    });
  }
}
