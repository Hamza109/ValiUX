import type {
  DesignHierarchy,
  LayoutDataset,
  MediaDataset,
  VariablesComponentsDataset,
} from '@ux-validator/design-extractor';

import type { ClassifiedComponent, FormGrouping } from './classified-component.types';

export interface InteractiveClassificationInput {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  hierarchy: DesignHierarchy;
  variablesComponents: VariablesComponentsDataset;
  layout?: LayoutDataset;
  media?: MediaDataset;
}

export interface InteractiveClassificationDataset {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  classifiedComponents: ClassifiedComponent[];
  formGroupings: FormGrouping[];
  classifiedAt: string;
}

export interface ClassificationError {
  code: string;
  message: string;
  nodeId?: string;
}

export type InteractiveClassificationResult =
  | { success: true; dataset: InteractiveClassificationDataset }
  | { success: false; error: ClassificationError };
