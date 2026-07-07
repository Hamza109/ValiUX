import {
  EXTRACTION_MALFORMED_NODE,
  EXTRACTION_ROOT_NOT_FOUND,
} from '../errors/extraction-error.codes';
import { mapFigmaMediaNode } from '../mappers/figma-media.mapper';
import type { LayoutDataset } from '../types/layout.types';
import type { MediaDataset, MediaEntry } from '../types/media.types';
import type {
  MediaExtractionInput,
  MediaExtractionResult,
} from '../types/media-extraction.types';
import type { FigmaNodeDocument } from '../types/figma-node.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

function validateRootDocument(
  rootDocument: FigmaNodeDocument | null,
  normalizedRootNodeId: string,
): MediaExtractionResult | null {
  if (!rootDocument) {
    return {
      success: false,
      error: {
        code: EXTRACTION_ROOT_NOT_FOUND,
        message: `Target node ${normalizedRootNodeId} was not found in the Figma response`,
        nodeId: normalizedRootNodeId,
      },
    };
  }

  if (!rootDocument.id || typeof rootDocument.id !== 'string') {
    return {
      success: false,
      error: {
        code: EXTRACTION_MALFORMED_NODE,
        message: 'Figma node is missing a valid id field',
        nodeId: rootDocument.id,
      },
    };
  }

  const rootNormalizedId = normalizeNodeId(rootDocument.id);
  if (rootNormalizedId !== normalizedRootNodeId) {
    return {
      success: false,
      error: {
        code: EXTRACTION_ROOT_NOT_FOUND,
        message: `Target node ${normalizedRootNodeId} was not found in the Figma response`,
        nodeId: normalizedRootNodeId,
      },
    };
  }

  return null;
}

/**
 * Derives whether a media node has layout constraints via US-013 layout join.
 * Does NOT duplicate constraint data on MediaEntry.
 */
export function deriveHasConstraints(
  nodeId: string,
  layout?: LayoutDataset,
): boolean {
  return (
    layout?.entries.some(
      (entry) => entry.nodeId === nodeId && entry.constraints != null,
    ) ?? false
  );
}

function collectMediaFromNode(
  node: FigmaNodeDocument,
  parentId: string | null,
  entries: MediaEntry[],
  layout?: LayoutDataset,
): void {
  const entry = mapFigmaMediaNode(node, parentId);
  if (entry) {
    if (layout) {
      entry.hasConstraints = deriveHasConstraints(entry.nodeId, layout);
    }
    entries.push(entry);
  }

  const normalizedId = normalizeNodeId(node.id);
  const children = node.children ?? [];

  for (const child of children) {
    collectMediaFromNode(child, normalizedId, entries, layout);
  }
}

export function extractMedia(input: MediaExtractionInput): MediaExtractionResult {
  const { fileId, rootNodeId, rootDocument, hierarchy, layout } = input;
  const normalizedRootNodeId = normalizeNodeId(rootNodeId);
  const normalizedHierarchyRootId = normalizeNodeId(hierarchy.rootNodeId);

  if (normalizedHierarchyRootId !== normalizedRootNodeId) {
    return {
      success: false,
      error: {
        code: EXTRACTION_ROOT_NOT_FOUND,
        message: `Hierarchy rootNodeId ${normalizedHierarchyRootId} does not match extraction rootNodeId ${normalizedRootNodeId}`,
        nodeId: normalizedRootNodeId,
      },
    };
  }

  const rootValidationError = validateRootDocument(rootDocument, normalizedRootNodeId);
  if (rootValidationError) {
    return rootValidationError;
  }

  const entries: MediaEntry[] = [];
  collectMediaFromNode(rootDocument!, null, entries, layout);

  const dataset: MediaDataset = {
    fileId,
    rootNodeId: normalizedRootNodeId,
    hierarchyRootNodeId: normalizedHierarchyRootId,
    entries,
    extractedAt: new Date().toISOString(),
    ...(layout ? { layoutRootNodeId: layout.rootNodeId } : {}),
  };

  return { success: true, dataset };
}
