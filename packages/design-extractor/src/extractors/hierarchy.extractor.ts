import {
  EXTRACTION_EMPTY_DOCUMENT,
  EXTRACTION_MALFORMED_NODE,
  EXTRACTION_ROOT_NOT_FOUND,
} from '../errors/extraction-error.codes';
import type { ExtractionInput, ExtractionResult } from '../types/extraction.types';
import type { FigmaNodeDocument } from '../types/figma-node.types';
import type { DesignHierarchy, HierarchyNode, HierarchyNodeType } from '../types/hierarchy.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

const HIERARCHY_TYPES = new Set<HierarchyNodeType>(['FRAME', 'GROUP']);

function isHierarchyType(type: string): type is HierarchyNodeType {
  return HIERARCHY_TYPES.has(type as HierarchyNodeType);
}

function validateNodeFields(node: FigmaNodeDocument): ExtractionResult | null {
  if (!node.id || typeof node.id !== 'string') {
    return {
      success: false,
      error: {
        code: EXTRACTION_MALFORMED_NODE,
        message: 'Figma node is missing a valid id field',
        nodeId: node.id,
      },
    };
  }

  if (!node.name || typeof node.name !== 'string') {
    return {
      success: false,
      error: {
        code: EXTRACTION_MALFORMED_NODE,
        message: 'Figma node is missing a valid name field',
        nodeId: normalizeNodeId(node.id),
      },
    };
  }

  if (!node.type || typeof node.type !== 'string') {
    return {
      success: false,
      error: {
        code: EXTRACTION_MALFORMED_NODE,
        message: 'Figma node is missing a valid type field',
        nodeId: normalizeNodeId(node.id),
      },
    };
  }

  return null;
}

function collectHierarchyNodes(
  node: FigmaNodeDocument,
  parentId: string | null,
  depth: number,
  nodes: HierarchyNode[],
): ExtractionResult | null {
  const validationError = validateNodeFields(node);
  if (validationError) {
    return validationError;
  }

  const normalizedId = normalizeNodeId(node.id);
  const childIds: string[] = [];

  if (isHierarchyType(node.type)) {
    nodes.push({
      id: normalizedId,
      name: node.name,
      type: node.type,
      parentId,
      childIds,
      depth,
    });
  }

  const children = node.children ?? [];
  for (const child of children) {
    const childValidationError = validateNodeFields(child);
    if (childValidationError) {
      return childValidationError;
    }

    const childNormalizedId = normalizeNodeId(child.id);
    if (isHierarchyType(child.type)) {
      childIds.push(childNormalizedId);
    }

    const childError = collectHierarchyNodes(
      child,
      isHierarchyType(node.type) ? normalizedId : parentId,
      isHierarchyType(node.type) ? depth + 1 : depth,
      nodes,
    );
    if (childError) {
      return childError;
    }
  }

  return null;
}

export function extractHierarchy(input: ExtractionInput): ExtractionResult {
  const { fileId, targetNodeId, rootDocument } = input;
  const normalizedTargetId = normalizeNodeId(targetNodeId);

  if (!rootDocument) {
    return {
      success: false,
      error: {
        code: EXTRACTION_ROOT_NOT_FOUND,
        message: `Target node ${normalizedTargetId} was not found in the Figma response`,
        nodeId: normalizedTargetId,
      },
    };
  }

  const rootValidationError = validateNodeFields(rootDocument);
  if (rootValidationError) {
    return rootValidationError;
  }

  const rootNormalizedId = normalizeNodeId(rootDocument.id);
  if (rootNormalizedId !== normalizedTargetId) {
    return {
      success: false,
      error: {
        code: EXTRACTION_ROOT_NOT_FOUND,
        message: `Target node ${normalizedTargetId} was not found in the Figma response`,
        nodeId: normalizedTargetId,
      },
    };
  }

  const nodes: HierarchyNode[] = [];
  const traversalError = collectHierarchyNodes(rootDocument, null, 0, nodes);
  if (traversalError) {
    return traversalError;
  }

  if (nodes.length === 0) {
    return {
      success: false,
      error: {
        code: EXTRACTION_EMPTY_DOCUMENT,
        message: 'Target node subtree contains no frame or group hierarchy nodes',
        nodeId: normalizedTargetId,
      },
    };
  }

  const hierarchy: DesignHierarchy = {
    fileId,
    rootNodeId: normalizedTargetId,
    nodes,
    extractedAt: new Date().toISOString(),
  };

  return { success: true, hierarchy };
}
