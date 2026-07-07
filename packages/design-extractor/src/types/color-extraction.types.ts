import type { ExtractionError } from './extraction.types';
import type { FigmaNodeDocument } from './figma-node.types';
import type { DesignHierarchy } from './hierarchy.types';
import type { ColorDataset } from './color.types';

export interface ColorExtractionInput {
  fileId: string;
  rootNodeId: string;
  rootDocument: FigmaNodeDocument | null;
  hierarchy: DesignHierarchy;
}

export type ColorExtractionResult =
  | { success: true; dataset: ColorDataset }
  | { success: false; error: ExtractionError };
