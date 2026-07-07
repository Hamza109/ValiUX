import type { ExtractionError } from './extraction.types';
import type { FigmaNodeDocument } from './figma-node.types';
import type { DesignHierarchy } from './hierarchy.types';
import type { LayoutDataset } from './layout.types';
import type { MediaDataset } from './media.types';

export interface MediaExtractionInput {
  fileId: string;
  rootNodeId: string;
  rootDocument: FigmaNodeDocument | null;
  hierarchy: DesignHierarchy;
  /** Optional US-013 layout dataset for `hasConstraints` join — no constraint duplication. */
  layout?: LayoutDataset;
}

export type MediaExtractionResult =
  | { success: true; dataset: MediaDataset }
  | { success: false; error: ExtractionError };
