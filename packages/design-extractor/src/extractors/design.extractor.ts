import { toExtractionInput } from '../adapters/figma-node.adapter';
import type { FigmaNodesResponse } from '../adapters/figma-node.adapter';
import type { ExtractionError, ExtractionInput } from '../types/extraction.types';
import type { DesignHierarchy } from '../types/hierarchy.types';
import type { ColorDataset } from '../types/color.types';
import type { LayoutDataset } from '../types/layout.types';
import type { MediaDataset } from '../types/media.types';
import type { TypographyDataset } from '../types/typography.types';
import type { VariablesComponentsDataset } from '../types/variables-components.types';
import { extractColors } from './color.extractor';
import { extractHierarchy } from './hierarchy.extractor';
import { extractLayout } from './layout.extractor';
import { extractMedia } from './media.extractor';
import { extractTypography } from './typography.extractor';
import { extractVariablesAndComponents } from './variables-components.extractor';

export type DesignExtractionInput = ExtractionInput;

/**
 * Full design extraction composer.
 *
 * Pipeline: hierarchy → typography → colors → layout (US-013) → media (US-014)
 * → variables/components (US-015).
 *
 * Media constraint context is joined from layout — not duplicated on MediaEntry.
 * Component instance media icons are joined by `instanceNodeId` / child `nodeId` —
 * not duplicated on ComponentInstanceEntry.
 *
 * OQ-01: Variables/components MVP reads subtree `boundVariables` from nodes API.
 * US-035 MAY enrich via `GET /v1/files/{file_key}/variables/local` (optional).
 */
export type DesignExtractionResult =
  | {
      success: true;
      hierarchy: DesignHierarchy;
      typography: TypographyDataset;
      colors: ColorDataset;
      layout: LayoutDataset;
      media: MediaDataset;
      variablesComponents: VariablesComponentsDataset;
    }
  | { success: false; error: ExtractionError };

export function extractDesign(input: DesignExtractionInput): DesignExtractionResult {
  const hierarchyResult = extractHierarchy(input);

  if (!hierarchyResult.success) {
    return { success: false, error: hierarchyResult.error };
  }

  const typographyResult = extractTypography({
    fileId: input.fileId,
    rootNodeId: input.targetNodeId,
    rootDocument: input.rootDocument,
    hierarchy: hierarchyResult.hierarchy,
  });

  if (!typographyResult.success) {
    return { success: false, error: typographyResult.error };
  }

  const colorResult = extractColors({
    fileId: input.fileId,
    rootNodeId: input.targetNodeId,
    rootDocument: input.rootDocument,
    hierarchy: hierarchyResult.hierarchy,
  });

  if (!colorResult.success) {
    return { success: false, error: colorResult.error };
  }

  const layoutResult = extractLayout({
    fileId: input.fileId,
    rootNodeId: input.targetNodeId,
    rootDocument: input.rootDocument,
    hierarchy: hierarchyResult.hierarchy,
  });

  if (!layoutResult.success) {
    return { success: false, error: layoutResult.error };
  }

  const mediaResult = extractMedia({
    fileId: input.fileId,
    rootNodeId: input.targetNodeId,
    rootDocument: input.rootDocument,
    hierarchy: hierarchyResult.hierarchy,
    layout: layoutResult.dataset,
  });

  if (!mediaResult.success) {
    return { success: false, error: mediaResult.error };
  }

  const variablesComponentsResult = extractVariablesAndComponents({
    fileId: input.fileId,
    rootNodeId: input.targetNodeId,
    rootDocument: input.rootDocument,
    hierarchy: hierarchyResult.hierarchy,
  });

  if (!variablesComponentsResult.success) {
    return { success: false, error: variablesComponentsResult.error };
  }

  return {
    success: true,
    hierarchy: hierarchyResult.hierarchy,
    typography: typographyResult.dataset,
    colors: colorResult.dataset,
    layout: layoutResult.dataset,
    media: mediaResult.dataset,
    variablesComponents: variablesComponentsResult.dataset,
  };
}

export function extractDesignFromFigmaResponse(
  fileId: string,
  targetNodeId: string,
  nodesResponse: FigmaNodesResponse,
): DesignExtractionResult {
  return extractDesign(toExtractionInput(fileId, targetNodeId, nodesResponse));
}
