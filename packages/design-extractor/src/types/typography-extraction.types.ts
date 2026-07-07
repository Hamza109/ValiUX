import type { ExtractionError } from './extraction.types';
import type { FigmaNodeDocument } from './figma-node.types';
import type { DesignHierarchy } from './hierarchy.types';
import type { TypographyDataset } from './typography.types';

export interface TypographyExtractionInput {
  fileId: string;
  rootNodeId: string;
  rootDocument: FigmaNodeDocument | null;
  hierarchy: DesignHierarchy;
}

export type TypographyExtractionResult =
  | { success: true; dataset: TypographyDataset }
  | { success: false; error: ExtractionError };
