import type { ExtractionInput } from '../types/extraction.types';
import type { FigmaNodeDocument } from '../types/figma-node.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

/**
 * Minimal shape of `fetchFigmaFileNodes` response from `@ux-validator/figma-connector`.
 * Kept local to avoid a package dependency and circular imports.
 *
 * OQ-01 (Figma nodes API depth): `GET /v1/files/{file_key}/nodes?ids={node_id}` returns
 * the requested node and its full descendant subtree by default. Unlike `GET /v1/files/{key}`
 * (which accepts an optional `depth` query param), the nodes endpoint has no depth parameter —
 * callers receive the complete subtree for typical frame nesting. If Figma ever truncates
 * deeply nested trees, the worker (US-035) would need supplemental fetches; no depth param
 * is available on this endpoint today.
 */
export interface FigmaNodesResponse {
  nodes: Record<string, { document: FigmaNodeDocument } | null>;
}

export function toExtractionInput(
  fileId: string,
  targetNodeId: string,
  nodesResponse: FigmaNodesResponse,
): ExtractionInput {
  const normalizedTargetId = normalizeNodeId(targetNodeId);
  const nodeEntry = nodesResponse.nodes[normalizedTargetId] ?? nodesResponse.nodes[targetNodeId];
  const rootDocument = nodeEntry?.document ?? null;

  return {
    fileId,
    targetNodeId: normalizedTargetId,
    rootDocument,
  };
}
