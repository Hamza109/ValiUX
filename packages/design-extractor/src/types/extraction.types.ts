import type { DesignHierarchy } from './hierarchy.types';
import type { FigmaNodeDocument } from './figma-node.types';

export interface ExtractionInput {
  fileId: string;
  targetNodeId: string;
  rootDocument: FigmaNodeDocument | null;
}

export interface ExtractionError {
  code: string;
  message: string;
  nodeId?: string;
}

export type ExtractionResult =
  | { success: true; hierarchy: DesignHierarchy }
  | { success: false; error: ExtractionError };
