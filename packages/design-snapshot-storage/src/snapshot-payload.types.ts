import type { DesignExtractionResult } from '@ux-validator/design-extractor';

export const SNAPSHOT_PAYLOAD_VERSION = 1 as const;

export interface SnapshotPayload {
  version: typeof SNAPSHOT_PAYLOAD_VERSION;
  jobId: string;
  figmaFileId: string;
  figmaNodeId: string;
  extraction: Extract<DesignExtractionResult, { success: true }>;
  capturedAt: string;
}

const SENSITIVE_KEYS = new Set(['token', 'authorization', 'password', 'pat', 'apiKey']);

export function buildSnapshotPayload(input: {
  jobId: string;
  figmaFileId: string;
  figmaNodeId: string;
  extraction: Extract<DesignExtractionResult, { success: true }>;
}): SnapshotPayload {
  return {
    version: SNAPSHOT_PAYLOAD_VERSION,
    jobId: input.jobId,
    figmaFileId: input.figmaFileId,
    figmaNodeId: input.figmaNodeId,
    extraction: stripSensitiveFields(input.extraction),
    capturedAt: new Date().toISOString(),
  };
}

function stripSensitiveFields<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((entry) => stripSensitiveFields(entry)) as T;
  }
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(key)) {
        continue;
      }
      result[key] = stripSensitiveFields(nested);
    }
    return result as T;
  }
  return value;
}

export function serializeSnapshotPayload(payload: SnapshotPayload): Buffer {
  return Buffer.from(JSON.stringify(payload), 'utf-8');
}

export function deserializeSnapshotPayload(buffer: Buffer): SnapshotPayload {
  return JSON.parse(buffer.toString('utf-8')) as SnapshotPayload;
}
