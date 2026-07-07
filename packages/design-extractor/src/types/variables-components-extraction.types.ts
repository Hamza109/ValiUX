import type { ExtractionError } from './extraction.types';
import type { FigmaNodeDocument } from './figma-node.types';
import type { DesignHierarchy } from './hierarchy.types';
import type { VariablesComponentsDataset } from './variables-components.types';

export interface VariablesComponentsExtractionInput {
  fileId: string;
  rootNodeId: string;
  rootDocument: FigmaNodeDocument | null;
  hierarchy: DesignHierarchy;
}

export type VariablesComponentsExtractionResult =
  | { success: true; dataset: VariablesComponentsDataset }
  | { success: false; error: ExtractionError };
