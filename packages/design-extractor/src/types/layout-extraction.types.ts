import type { ExtractionError } from './extraction.types';
import type { FigmaNodeDocument } from './figma-node.types';
import type { DesignHierarchy } from './hierarchy.types';
import type { LayoutDataset } from './layout.types';

export interface LayoutExtractionInput {
  fileId: string;
  rootNodeId: string;
  rootDocument: FigmaNodeDocument | null;
  hierarchy: DesignHierarchy;
}

export type LayoutExtractionResult =
  | { success: true; dataset: LayoutDataset }
  | { success: false; error: ExtractionError };
