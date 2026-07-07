import {
  EXTRACTION_MALFORMED_NODE,
  EXTRACTION_ROOT_NOT_FOUND,
} from '../errors/extraction-error.codes';
import {
  mapFigmaSolidPaint,
  mapNonSolidPaint,
  normalizeFigmaColor,
  computePaintAlpha,
} from '../mappers/figma-paint.mapper';
import { resolveContrastPairs } from '../resolvers/contrast-pair.resolver';
import type { ColorDataset, ColorEntry } from '../types/color.types';
import type {
  ColorExtractionInput,
  ColorExtractionResult,
} from '../types/color-extraction.types';
import type { FigmaNodeDocument, FigmaPaint } from '../types/figma-node.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

function validateRootDocument(
  rootDocument: FigmaNodeDocument | null,
  normalizedRootNodeId: string,
): ColorExtractionResult | null {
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

function isVisiblePaint(paint: FigmaPaint): boolean {
  return paint.visible !== false;
}

function collectPaintsFromNode(
  node: FigmaNodeDocument,
  parentId: string | null,
  entries: ColorEntry[],
): ColorExtractionResult | null {
  const fills = node.fills ?? [];
  const fillUsage = node.type === 'TEXT' ? 'text' : 'fill';

  for (let index = 0; index < fills.length; index += 1) {
    const paint = fills[index];
    if (!isVisiblePaint(paint)) {
      continue;
    }

    if (paint.type === 'SOLID') {
      const mappingResult = mapFigmaSolidPaint(node, paint, fillUsage, index, parentId);
      if ('skipped' in mappingResult) {
        continue;
      }

      if (!mappingResult.success) {
        return { success: false, error: mappingResult.error };
      }

      entries.push(mappingResult.entry);
      continue;
    }

    const metadataEntry = mapNonSolidPaint(node, paint, fillUsage, index, parentId);
    if (metadataEntry) {
      entries.push(metadataEntry);
    }
  }

  const strokes = node.strokes ?? [];
  for (let index = 0; index < strokes.length; index += 1) {
    const paint = strokes[index];
    if (!isVisiblePaint(paint)) {
      continue;
    }

    if (paint.type === 'SOLID') {
      const mappingResult = mapFigmaSolidPaint(node, paint, 'stroke', index, parentId);
      if ('skipped' in mappingResult) {
        continue;
      }

      if (!mappingResult.success) {
        return { success: false, error: mappingResult.error };
      }

      entries.push(mappingResult.entry);
      continue;
    }

    const metadataEntry = mapNonSolidPaint(node, paint, 'stroke', index, parentId);
    if (metadataEntry) {
      entries.push(metadataEntry);
    }
  }

  if (node.type === 'FRAME' && node.backgroundColor) {
    const syntheticPaint: FigmaPaint = { type: 'SOLID', color: node.backgroundColor };
    const alpha = computePaintAlpha(syntheticPaint, node.backgroundColor);
    if (alpha > 0) {
      const nodeId = normalizeNodeId(node.id);
      entries.push({
        nodeId,
        name: typeof node.name === 'string' ? node.name : '',
        parentNodeId: parentId ? normalizeNodeId(parentId) : null,
        usage: 'background',
        color: normalizeFigmaColor(node.backgroundColor, alpha),
        paintType: 'SOLID',
      });
    }
  }

  const normalizedId = normalizeNodeId(node.id);
  const children = node.children ?? [];

  for (const child of children) {
    const childError = collectPaintsFromNode(child, normalizedId, entries);
    if (childError) {
      return childError;
    }
  }

  return null;
}

export function extractColors(input: ColorExtractionInput): ColorExtractionResult {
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

  const entries: ColorEntry[] = [];
  const traversalError = collectPaintsFromNode(rootDocument!, null, entries);
  if (traversalError) {
    return traversalError;
  }

  const contrastPairs = resolveContrastPairs(entries, rootDocument!);

  const dataset: ColorDataset = {
    fileId,
    rootNodeId: normalizedRootNodeId,
    hierarchyRootNodeId: normalizedHierarchyRootId,
    entries,
    contrastPairs,
    extractedAt: new Date().toISOString(),
  };

  return { success: true, dataset };
}
