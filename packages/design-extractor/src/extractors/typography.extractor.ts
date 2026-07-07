import {
  EXTRACTION_MALFORMED_NODE,
  EXTRACTION_ROOT_NOT_FOUND,
} from '../errors/extraction-error.codes';
import { mapFigmaTextNodeToEntry } from '../mappers/figma-text-style.mapper';
import type { FigmaNodeDocument } from '../types/figma-node.types';
import type { TypographyDataset } from '../types/typography.types';
import type {
  TypographyExtractionInput,
  TypographyExtractionResult,
} from '../types/typography-extraction.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

function validateRootDocument(
  rootDocument: FigmaNodeDocument | null,
  normalizedRootNodeId: string,
): TypographyExtractionResult | null {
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

function collectTextNodes(
  node: FigmaNodeDocument,
  parentId: string | null,
  textNodes: Array<{ node: FigmaNodeDocument; parentNodeId: string }>,
): TypographyExtractionResult | null {
  if (node.type === 'TEXT') {
    if (!parentId) {
      return {
        success: false,
        error: {
          code: EXTRACTION_MALFORMED_NODE,
          message: 'TEXT node at subtree root is missing a parent reference',
          nodeId: normalizeNodeId(node.id),
        },
      };
    }

    textNodes.push({ node, parentNodeId: parentId });
  }

  const normalizedId = normalizeNodeId(node.id);
  const children = node.children ?? [];

  for (const child of children) {
    const childError = collectTextNodes(child, normalizedId, textNodes);
    if (childError) {
      return childError;
    }
  }

  return null;
}

export function extractTypography(input: TypographyExtractionInput): TypographyExtractionResult {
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

  const textNodes: Array<{ node: FigmaNodeDocument; parentNodeId: string }> = [];
  const traversalError = collectTextNodes(rootDocument!, null, textNodes);
  if (traversalError) {
    return traversalError;
  }

  const entries = [];
  for (const { node, parentNodeId } of textNodes) {
    const mappingResult = mapFigmaTextNodeToEntry(node, parentNodeId);
    if (!mappingResult.success) {
      return { success: false, error: mappingResult.error };
    }

    entries.push(mappingResult.entry);
  }

  const dataset: TypographyDataset = {
    fileId,
    rootNodeId: normalizedRootNodeId,
    hierarchyRootNodeId: normalizedHierarchyRootId,
    entries,
    extractedAt: new Date().toISOString(),
  };

  return { success: true, dataset };
}
