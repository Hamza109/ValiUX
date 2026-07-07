import {
  fetchFigmaFileDocument,
  fetchFigmaFileNodes,
  fetchFigmaFrameImages,
  fetchFigmaFrameImagesWithFallback,
  fetchFigmaFile,
  fetchFigmaMe,
  resolveNodeEntry,
} from './figma-api.client';
import { discoverTopLevelFrames, normalizeNodeId } from './figma-frame.discovery';
import {
  FigmaApiError,
  FigmaAuthError,
  FigmaFileNotFoundError,
  FigmaRateLimitError,
  type FigmaConnector,
  type FigmaFrameSummary,
  type FigmaVerifyResult,
} from './figma-connector.interface';

export interface FigmaConnectorImplOptions {
  baseUrl: string;
  fetchFn?: typeof fetch;
}

export class FigmaConnectorImpl implements FigmaConnector {
  private readonly baseUrl: string;
  private readonly fetchFn?: typeof fetch;

  constructor(options: FigmaConnectorImplOptions) {
    this.baseUrl = options.baseUrl;
    this.fetchFn = options.fetchFn;
  }

  async verifyConnection(token: string): Promise<FigmaVerifyResult> {
    const me = await fetchFigmaMe(token, {
      baseUrl: this.baseUrl,
      fetchFn: this.fetchFn,
      maxRetries: 2,
      retryDelayMs: 1000,
    });

    return {
      figmaUserId: me.id,
      email: me.email,
      handle: me.handle,
    };
  }

  async verifyFileAccess(token: string, fileId: string, nodeId?: string): Promise<void> {
    const clientOptions = {
      baseUrl: this.baseUrl,
      fetchFn: this.fetchFn,
    };

    if (nodeId) {
      const normalizedNodeId = normalizeNodeId(nodeId);
      const { nodes } = await fetchFigmaFileNodes(token, fileId, [normalizedNodeId], {
        ...clientOptions,
        depth: 1,
        maxRetries: 0,
        requestTimeoutMs: 8_000,
      });
      if (!resolveNodeEntry(nodes, normalizedNodeId)?.document) {
        throw new FigmaFileNotFoundError('Figma frame not found or inaccessible');
      }
      return;
    }

    await fetchFigmaFile(token, fileId, clientOptions);
  }

  async listTopLevelFrames(token: string, fileId: string): Promise<FigmaFrameSummary[]> {
    const { document } = await fetchFigmaFileDocument(token, fileId, {
      baseUrl: this.baseUrl,
      fetchFn: this.fetchFn,
      depth: 2,
    });

    return discoverTopLevelFrames(document);
  }

  async getFramePreviewUrls(
    token: string,
    fileId: string,
    nodeIds: string[],
  ): Promise<Map<string, string | null>> {
    if (nodeIds.length === 0) {
      return new Map();
    }

    try {
      if (nodeIds.length === 1) {
        return await fetchFigmaFramePreviewImages(token, fileId, nodeIds, {
          baseUrl: this.baseUrl,
          fetchFn: this.fetchFn,
        });
      }

      return await fetchFigmaFrameImagesWithFallback(token, fileId, nodeIds, {
        baseUrl: this.baseUrl,
        fetchFn: this.fetchFn,
        maxRetries: 0,
      });
    } catch (error) {
      if (
        error instanceof FigmaAuthError ||
        error instanceof FigmaFileNotFoundError ||
        error instanceof FigmaRateLimitError ||
        error instanceof FigmaApiError
      ) {
        throw error;
      }

      const fallback = new Map<string, string | null>();
      for (const nodeId of nodeIds) {
        fallback.set(nodeId, null);
      }
      return fallback;
    }
  }
}

async function fetchFigmaFramePreviewImages(
  token: string,
  fileId: string,
  nodeIds: string[],
  options: { baseUrl: string; fetchFn?: typeof fetch },
): Promise<Map<string, string | null>> {
  const clientOptions = {
    ...options,
    maxRetries: 0,
    format: 'png' as const,
  };

  const initial = await fetchFigmaFrameImages(token, fileId, nodeIds, {
    ...clientOptions,
    scale: 0.5,
  });

  const pending = nodeIds.filter((nodeId) => !initial.get(nodeId));
  if (pending.length === 0) {
    return initial;
  }

  const retry = await fetchFigmaFrameImages(token, fileId, pending, {
    ...clientOptions,
    scale: 0.25,
  });

  for (const [nodeId, url] of retry) {
    if (url) {
      initial.set(nodeId, url);
    }
  }

  return initial;
}
