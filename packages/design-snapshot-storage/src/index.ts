import { join } from 'node:path';
import { FilesystemStorageAdapter } from './filesystem-storage.adapter';
import { S3StorageAdapter } from './s3-storage.adapter';
import type { StorageAdapter } from './storage-adapter.interface';

export type StorageDriver = 'filesystem' | 's3';

export interface CreateStorageAdapterOptions {
  driver?: StorageDriver;
  filesystemRoot?: string;
  s3?: {
    endpoint?: string;
    region: string;
    bucket: string;
    accessKeyId: string;
    secretAccessKey: string;
  };
}

export function createStorageAdapter(options: CreateStorageAdapterOptions): StorageAdapter {
  const driver = options.driver ?? 'filesystem';

  if (driver === 's3') {
    if (!options.s3) {
      throw new Error('S3 storage driver requires s3 configuration.');
    }
    return new S3StorageAdapter({
      endpoint: options.s3.endpoint,
      region: options.s3.region,
      bucket: options.s3.bucket,
      accessKeyId: options.s3.accessKeyId,
      secretAccessKey: options.s3.secretAccessKey,
    });
  }

  return new FilesystemStorageAdapter(
    options.filesystemRoot ?? join(process.cwd(), '.data', 'design-snapshots'),
  );
}

export * from './snapshot-payload.types';
export * from './storage-adapter.interface';
export * from './filesystem-storage.adapter';
export * from './s3-storage.adapter';
