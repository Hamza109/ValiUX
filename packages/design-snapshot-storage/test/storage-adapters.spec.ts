import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FilesystemStorageAdapter } from '../src/filesystem-storage.adapter';
import {
  buildSnapshotPayload,
  deserializeSnapshotPayload,
  serializeSnapshotPayload,
} from '../src/snapshot-payload.types';

const extractionInput = {
  success: true,
  token: 'secret-token',
  typography: {
    fileId: 'file-1',
    rootNodeId: '10:100',
    hierarchyRootNodeId: '10:100',
    entries: [],
    extractedAt: '2026-07-06T00:00:00.000Z',
  },
  hierarchy: {
    fileId: 'file-1',
    rootNodeId: '10:100',
    nodes: [],
    extractedAt: '2026-07-06T00:00:00.000Z',
  },
  colors: {
    fileId: 'file-1',
    rootNodeId: '10:100',
    hierarchyRootNodeId: '10:100',
    entries: [],
    contrastPairs: [],
    extractedAt: '2026-07-06T00:00:00.000Z',
  },
  layout: {
    fileId: 'file-1',
    rootNodeId: '10:100',
    hierarchyRootNodeId: '10:100',
    entries: [],
    extractedAt: '2026-07-06T00:00:00.000Z',
  },
  media: {
    fileId: 'file-1',
    rootNodeId: '10:100',
    hierarchyRootNodeId: '10:100',
    entries: [],
    extractedAt: '2026-07-06T00:00:00.000Z',
  },
  variablesComponents: {
    fileId: 'file-1',
    rootNodeId: '10:100',
    hierarchyRootNodeId: '10:100',
    bindings: [],
    instances: [],
    definitions: [],
    extractedAt: '2026-07-06T00:00:00.000Z',
  },
};

describe('FilesystemStorageAdapter', () => {
  let rootDir: string;
  let adapter: FilesystemStorageAdapter;

  beforeEach(async () => {
    rootDir = await mkdtemp(join(tmpdir(), 'snapshot-storage-'));
    adapter = new FilesystemStorageAdapter(rootDir);
  });

  afterEach(async () => {
    await rm(rootDir, { recursive: true, force: true });
  });

  it('put/get/delete roundtrip and strips sensitive fields', async () => {
    const payload = buildSnapshotPayload({
      jobId: 'job-1',
      figmaFileId: 'file-1',
      figmaNodeId: '10:100',
      extraction: extractionInput as never,
    });

    expect(JSON.stringify(payload)).not.toContain('secret-token');

    const buffer = serializeSnapshotPayload(payload);
    await adapter.put('job-1.json', buffer);

    const loaded = await adapter.get('job-1.json');
    expect(loaded).not.toBeNull();

    const parsed = deserializeSnapshotPayload(loaded!);
    expect(parsed.jobId).toBe('job-1');
    expect((parsed.extraction as { token?: string }).token).toBeUndefined();

    await adapter.delete('job-1.json');
    expect(await adapter.get('job-1.json')).toBeNull();
  });
});
