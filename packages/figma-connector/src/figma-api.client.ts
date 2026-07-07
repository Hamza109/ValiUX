/**
 * Figma REST client with bounded retries for transient failures.
 * Retries 5xx and 408 responses up to maxRetries; does not retry 401/403/404/429.
 */
import { FigmaApiError, FigmaAuthError, FigmaFileNotFoundError, FigmaRateLimitError } from './figma-connector.interface';
import type { FigmaDocumentNode } from './figma-frame.discovery';

export interface FigmaMeResponse {
  id: string;
  email?: string;
  handle?: string;
}

export interface FigmaApiClientOptions {
  baseUrl: string;
  maxRetries?: number;
  retryDelayMs?: number;
  fetchFn?: typeof fetch;
  requestTimeoutMs?: number;
}

export interface FigmaNodesFetchOptions extends FigmaApiClientOptions {
  depth?: number;
}

export interface FigmaImageFetchOptions extends FigmaApiClientOptions {
  scale?: number;
  format?: 'png' | 'jpg';
}

export interface FigmaFileDocumentResponse {
  document: FigmaDocumentNode;
}

export interface FigmaImagesResponse {
  err: string | null;
  images: Record<string, string | null>;
}

export interface FigmaNodesResponse {
  nodes: Record<string, { document: FigmaDocumentNode } | null>;
}

const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_RETRY_DELAY_MS = 500;
const DEFAULT_REQUEST_TIMEOUT_MS = 12_000;
const IMAGE_BATCH_SIZE = 50;

function isRetryableStatus(status: number): boolean {
  return status >= 500 || status === 408;
}

function assertFigmaHttpOk(response: Response): void {
  if (response.status === 401 || response.status === 403) {
    throw new FigmaAuthError('Invalid or expired Figma personal access token');
  }

  if (response.status === 404) {
    throw new FigmaFileNotFoundError('Figma file not found or inaccessible');
  }

  if (response.status === 429) {
    const retryAfterHeader = response.headers?.get?.('retry-after');
    const retryAfterSeconds =
      retryAfterHeader !== null && retryAfterHeader !== undefined
        ? Number(retryAfterHeader)
        : undefined;
    throw new FigmaRateLimitError(undefined, {
      retryAfterSeconds: Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : undefined,
      planTier: response.headers?.get?.('x-figma-plan-tier') ?? undefined,
    });
  }

  if (isRetryableStatus(response.status)) {
    return;
  }

  if (!response.ok) {
    throw new FigmaApiError('Figma API returned an unexpected error');
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeNodeIdForMatch(id: string): string {
  return id.trim().replace(/-/g, ':');
}

export function resolveImageUrl(
  images: Record<string, string | null | undefined>,
  nodeId: string,
): string | null {
  const normalized = normalizeNodeIdForMatch(nodeId);
  const direct = images[nodeId] ?? images[normalized];
  if (direct) {
    return direct;
  }

  for (const [key, url] of Object.entries(images)) {
    if (url && normalizeNodeIdForMatch(key) === normalized) {
      return url;
    }
  }

  return null;
}

export function resolveNodeEntry(
  nodes: Record<string, { document: FigmaDocumentNode } | null | undefined>,
  nodeId: string,
): { document: FigmaDocumentNode } | null {
  const normalized = normalizeNodeIdForMatch(nodeId);
  const direct = nodes[nodeId] ?? nodes[normalized];
  if (direct) {
    return direct;
  }

  for (const [key, value] of Object.entries(nodes)) {
    if (value && normalizeNodeIdForMatch(key) === normalized) {
      return value;
    }
  }

  return null;
}

function getRetryDelayMs(
  status: number | undefined,
  response: Response | undefined,
  attempt: number,
  retryDelayMs: number,
): number {
  if (status === 429) {
    const retryAfter = response?.headers?.get?.('retry-after');
    if (retryAfter) {
      const seconds = Number(retryAfter);
      if (Number.isFinite(seconds) && seconds > 0) {
        return seconds * 1000;
      }
    }
    return retryDelayMs * 2 ** (attempt + 1);
  }

  return retryDelayMs * (attempt + 1);
}

function isAbortError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'AbortError' || error.name === 'TimeoutError')
  );
}

function figmaFetch(
  fetchFn: typeof fetch,
  url: string,
  token: string,
  requestTimeoutMs: number,
): Promise<Response> {
  return fetchFn(url, {
    method: 'GET',
    headers: {
      'X-Figma-Token': token,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(requestTimeoutMs),
  });
}

export async function fetchFigmaMe(
  token: string,
  options: FigmaApiClientOptions,
): Promise<FigmaMeResponse> {
  const fetchFn = options.fetchFn ?? fetch;
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const retryDelayMs = options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
  const requestTimeoutMs = options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const url = `${options.baseUrl.replace(/\/$/, '')}/v1/me`;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await figmaFetch(fetchFn, url, token, requestTimeoutMs);

      assertFigmaHttpOk(response);

      if (isRetryableStatus(response.status)) {
        if (attempt < maxRetries) {
          await sleep(retryDelayMs * (attempt + 1));
          continue;
        }
        throw new FigmaApiError('Figma API is temporarily unavailable');
      }

      const body = (await response.json()) as FigmaMeResponse;
      if (!body?.id) {
        throw new FigmaApiError('Figma API returned an invalid response');
      }

      return body;
    } catch (error) {
      lastError = error;
      if (error instanceof FigmaAuthError || error instanceof FigmaApiError || error instanceof FigmaRateLimitError) {
        throw error;
      }
      if (attempt < maxRetries) {
        await sleep(retryDelayMs * (attempt + 1));
        continue;
      }
      throw new FigmaApiError('Unable to reach Figma API');
    }
  }

  throw lastError instanceof Error ? lastError : new FigmaApiError('Unable to reach Figma API');
}

export async function fetchFigmaFile(
  token: string,
  fileId: string,
  options: FigmaApiClientOptions,
): Promise<void> {
  await fetchFigmaFileDocument(token, fileId, { ...options, depth: 1 });
}

export async function fetchFigmaFileDocument(
  token: string,
  fileId: string,
  options: FigmaApiClientOptions & { depth?: number },
): Promise<FigmaFileDocumentResponse> {
  const fetchFn = options.fetchFn ?? fetch;
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const retryDelayMs = options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
  const requestTimeoutMs = options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const depthQuery = options.depth ? `?depth=${options.depth}` : '';
  const url = `${options.baseUrl.replace(/\/$/, '')}/v1/files/${encodeURIComponent(fileId)}${depthQuery}`;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await figmaFetch(fetchFn, url, token, requestTimeoutMs);

      assertFigmaHttpOk(response);

      if (isRetryableStatus(response.status)) {
        if (attempt < maxRetries) {
          await sleep(retryDelayMs * (attempt + 1));
          continue;
        }
        throw new FigmaApiError('Figma API is temporarily unavailable');
      }

      const body = (await response.json()) as FigmaFileDocumentResponse;
      if (!body?.document) {
        throw new FigmaApiError('Figma API returned an invalid response');
      }

      return body;
    } catch (error) {
      lastError = error;
      if (
        error instanceof FigmaAuthError ||
        error instanceof FigmaFileNotFoundError ||
        error instanceof FigmaApiError ||
        error instanceof FigmaRateLimitError
      ) {
        throw error;
      }
      if (attempt < maxRetries) {
        await sleep(retryDelayMs * (attempt + 1));
        continue;
      }
      throw new FigmaApiError('Unable to reach Figma API');
    }
  }

  throw lastError instanceof Error ? lastError : new FigmaApiError('Unable to reach Figma API');
}

export async function fetchFigmaFileNodes(
  token: string,
  fileId: string,
  nodeIds: string[],
  options: FigmaNodesFetchOptions,
): Promise<FigmaNodesResponse> {
  if (nodeIds.length === 0) {
    throw new FigmaFileNotFoundError('Figma frame not found or inaccessible');
  }

  const fetchFn = options.fetchFn ?? fetch;
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const retryDelayMs = options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
  const requestTimeoutMs = options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const queryParts = [`ids=${nodeIds.join(',')}`];
  if (options.depth !== undefined) {
    queryParts.push(`depth=${options.depth}`);
  }
  const url = `${options.baseUrl.replace(/\/$/, '')}/v1/files/${encodeURIComponent(fileId)}/nodes?${queryParts.join('&')}`;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    let response: Response | undefined;
    try {
      response = await figmaFetch(fetchFn, url, token, requestTimeoutMs);

      assertFigmaHttpOk(response);

      if (isRetryableStatus(response.status)) {
        if (attempt < maxRetries) {
          await sleep(getRetryDelayMs(response.status, response, attempt, retryDelayMs));
          continue;
        }
        throw new FigmaApiError('Figma API is temporarily unavailable');
      }

      const body = (await response.json()) as FigmaNodesResponse;
      if (!body?.nodes) {
        throw new FigmaApiError('Figma API returned an invalid response');
      }

      return body;
    } catch (error) {
      lastError = error;
      if (
        error instanceof FigmaAuthError ||
        error instanceof FigmaFileNotFoundError ||
        error instanceof FigmaApiError ||
        error instanceof FigmaRateLimitError
      ) {
        throw error;
      }
      if (attempt < maxRetries) {
        await sleep(getRetryDelayMs(response?.status, response, attempt, retryDelayMs));
        continue;
      }
      throw new FigmaApiError('Unable to reach Figma API');
    }
  }

  throw lastError instanceof Error ? lastError : new FigmaApiError('Unable to reach Figma API');
}

export async function fetchFigmaFrameImages(
  token: string,
  fileId: string,
  nodeIds: string[],
  options: FigmaImageFetchOptions,
): Promise<Map<string, string | null>> {
  const result = new Map<string, string | null>();
  if (nodeIds.length === 0) {
    return result;
  }

  const fetchFn = options.fetchFn ?? fetch;
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const retryDelayMs = options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
  const requestTimeoutMs = options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const scale = options.scale ?? 1;
  const format = options.format ?? 'png';
  const base = options.baseUrl.replace(/\/$/, '');

  for (let offset = 0; offset < nodeIds.length; offset += IMAGE_BATCH_SIZE) {
    const batch = nodeIds.slice(offset, offset + IMAGE_BATCH_SIZE);
    const idsParam = batch.join(',');
    const url = `${base}/v1/images/${encodeURIComponent(fileId)}?ids=${idsParam}&format=${format}&scale=${scale}`;

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        const response = await figmaFetch(fetchFn, url, token, requestTimeoutMs);

        assertFigmaHttpOk(response);

        if (isRetryableStatus(response.status)) {
          if (attempt < maxRetries) {
            await sleep(retryDelayMs * (attempt + 1));
            continue;
          }
          throw new FigmaApiError('Figma API is temporarily unavailable');
        }

        const body = (await response.json()) as FigmaImagesResponse;
        if (body.err && attempt < maxRetries) {
          await sleep(retryDelayMs * (attempt + 1));
          continue;
        }

        for (const nodeId of batch) {
          result.set(nodeId, resolveImageUrl(body.images ?? {}, nodeId));
        }
        break;
      } catch (error) {
        if (
          error instanceof FigmaAuthError ||
          error instanceof FigmaFileNotFoundError ||
          error instanceof FigmaApiError ||
          error instanceof FigmaRateLimitError
        ) {
          throw error;
        }
        if (attempt < maxRetries) {
          await sleep(retryDelayMs * (attempt + 1));
          continue;
        }
        throw new FigmaApiError('Unable to reach Figma API');
      }
    }
  }

  return result;
}

const IMAGE_SCALE_FALLBACKS = [1, 0.5, 0.25] as const;

export async function fetchFigmaFrameImagesWithFallback(
  token: string,
  fileId: string,
  nodeIds: string[],
  options: FigmaApiClientOptions,
): Promise<Map<string, string | null>> {
  const result = new Map<string, string | null>();
  for (const nodeId of nodeIds) {
    result.set(nodeId, null);
  }

  if (nodeIds.length === 0) {
    return result;
  }

  let pending = [...nodeIds];

  for (const scale of IMAGE_SCALE_FALLBACKS) {
    if (pending.length === 0) {
      break;
    }

    try {
      const batchResult = await fetchFigmaFrameImages(token, fileId, pending, {
        ...options,
        scale,
      });
      const stillPending: string[] = [];

      for (const nodeId of pending) {
        const url = batchResult.get(nodeId) ?? null;
        if (url) {
          result.set(nodeId, url);
        } else {
          stillPending.push(nodeId);
        }
      }

      pending = stillPending;
    } catch (error) {
      if (
        error instanceof FigmaAuthError ||
        error instanceof FigmaFileNotFoundError ||
        error instanceof FigmaApiError ||
        error instanceof FigmaRateLimitError
      ) {
        throw error;
      }
    }
  }

  return result;
}
