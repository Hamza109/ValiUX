import type {
  DesignHierarchy,
  LayoutDataset,
  MediaDataset,
  VariablesComponentsDataset,
} from '@ux-validator/design-extractor';

import type { ContentClassifiedComponent } from './classified-component.types';
import type { ClassificationError } from './interactive-classification.types';

export interface ContentClassificationInput {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  hierarchy: DesignHierarchy;
  variablesComponents: VariablesComponentsDataset;
  media: MediaDataset;
  layout?: LayoutDataset;
}

export interface ContentClassificationDataset {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  classifiedComponents: ContentClassifiedComponent[];
  classifiedAt: string;
}

export type ContentClassificationResult =
  | { success: true; dataset: ContentClassificationDataset }
  | { success: false; error: ClassificationError };
