import type {
  DesignHierarchy,
  LayoutDataset,
  VariablesComponentsDataset,
} from '@ux-validator/design-extractor';

import type { NavigationClassifiedComponent } from './classified-component.types';
import type { ClassificationError } from './interactive-classification.types';

export interface NavigationClassificationInput {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  hierarchy: DesignHierarchy;
  variablesComponents: VariablesComponentsDataset;
  layout?: LayoutDataset;
}

export interface NavigationClassificationDataset {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  classifiedComponents: NavigationClassifiedComponent[];
  classifiedAt: string;
}

export type NavigationClassificationResult =
  | { success: true; dataset: NavigationClassificationDataset }
  | { success: false; error: ClassificationError };
