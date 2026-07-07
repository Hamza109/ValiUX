import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { StorageAdapter } from './storage-adapter.interface';

export class FilesystemStorageAdapter implements StorageAdapter {
  constructor(private readonly rootDir: string) {}

  private resolvePath(key: string): string {
    return join(this.rootDir, key);
  }

  async put(key: string, data: Buffer): Promise<void> {
    const path = this.resolvePath(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
  }

  async get(key: string): Promise<Buffer | null> {
    try {
      return await readFile(this.resolvePath(key));
    } catch {
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(this.resolvePath(key));
    } catch {
      // ignore missing files during cleanup
    }
  }
}
