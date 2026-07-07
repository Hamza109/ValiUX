import {
  EXTRACTION_MALFORMED_NODE,
  EXTRACTION_ROOT_NOT_FOUND,
} from '../errors/extraction-error.codes';
import { mapFigmaLayoutNode } from '../mappers/figma-layout.mapper';
import type { LayoutDataset, LayoutEntry } from '../types/layout.types';
import type {
  LayoutExtractionInput,
  LayoutExtractionResult,
} from '../types/layout-extraction.types';
import type { FigmaNodeDocument } from '../types/figma-node.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

function validateRootDocument(
  rootDocument: FigmaNodeDocument | null,
  normalizedRootNodeId: string,
): LayoutExtractionResult | null {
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

function collectLayoutFromNode(
  node: FigmaNodeDocument,
  parentId: string | null,
  entries: LayoutEntry[],
): void {
  const entry = mapFigmaLayoutNode(node, parentId);
  if (entry) {
    entries.push(entry);
  }

  const normalizedId = normalizeNodeId(node.id);
  const children = node.children ?? [];

  for (const child of children) {
    collectLayoutFromNode(child, normalizedId, entries);
  }
}

export function extractLayout(input: LayoutExtractionInput): LayoutExtractionResult {
  const { fileId, rootNodeId, rootDocument, hierarchy } = input;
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

  const entries: LayoutEntry[] = [];
  collectLayoutFromNode(rootDocument!, null, entries);

  const dataset: LayoutDataset = {
    fileId,
    rootNodeId: normalizedRootNodeId,
    hierarchyRootNodeId: normalizedHierarchyRootId,
    entries,
    extractedAt: new Date().toISOString(),
  };

  return { success: true, dataset };
}
