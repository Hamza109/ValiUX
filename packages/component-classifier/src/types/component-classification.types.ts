import type {
  InteractiveClassificationDataset,
  InteractiveClassificationInput,
  ClassificationError,
} from './interactive-classification.types';
import type {
  NavigationClassificationDataset,
  NavigationClassificationInput,
} from './navigation-classification.types';
import type {
  ContentClassificationDataset,
  ContentClassificationInput,
} from './content-classification.types';

export interface ComponentClassificationInput {
  interactive: InteractiveClassificationInput;
  navigation: NavigationClassificationInput;
  content: ContentClassificationInput;
}

export interface ComponentClassificationDataset {
  interactive: InteractiveClassificationDataset;
  navigation: NavigationClassificationDataset;
  content: ContentClassificationDataset;
}

export type ComponentClassificationResult =
  | { success: true; dataset: ComponentClassificationDataset }
  | { success: false; error: ClassificationError };
