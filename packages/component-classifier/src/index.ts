export { classifyInteractiveComponents } from './interactive.classifier';
export { classifyNavigationComponents } from './navigation.classifier';
export { classifyContentComponents } from './content.classifier';
export { classifyComponents } from './classifiers/component.classifier';
export {
  toInteractiveClassificationInput,
  toNavigationClassificationInput,
  toContentClassificationInput,
  toComponentClassificationInput,
  validateInput,
  validateNavigationInput,
  validateContentInput,
} from './adapters/extraction.adapter';

export { resolveNamingPattern } from './resolvers/naming-pattern.resolver';
export { resolveNavigationNamingPattern } from './resolvers/navigation-naming.resolver';
export { resolveContentNamingPattern } from './resolvers/content-naming.resolver';
export { resolveInstanceDefinitionMatch } from './resolvers/instance-definition.resolver';
export { resolveNavigationInstanceDefinitionMatch } from './resolvers/navigation-instance-definition.resolver';
export { resolveContentInstanceDefinitionMatch } from './resolvers/content-instance-definition.resolver';
export { resolveMediaJoin } from './resolvers/media-join.resolver';
export { resolveConflicts } from './resolvers/conflict.resolver';
export { resolveNavigationConflicts } from './resolvers/navigation-conflict.resolver';
export { resolveContentConflicts } from './resolvers/content-conflict.resolver';
export {
  resolveLayoutStructureSignal,
  resolveOverlayLayoutSignal,
} from './resolvers/layout-structure.resolver';
export { resolveContentLayoutSignal } from './resolvers/content-layout.resolver';
export { classifyButtons } from './classifiers/button.classifier';
export { classifyInputFields } from './classifiers/input-field.classifier';
export { classifyNavBars } from './classifiers/nav-bar.classifier';
export { classifyMenus } from './classifiers/menu.classifier';
export { classifyCards } from './classifiers/card.classifier';
export { classifyDialogs } from './classifiers/dialog.classifier';
export { classifyModals } from './classifiers/modal.classifier';
export { classifyTabs } from './classifiers/tab.classifier';
export { classifyLists } from './classifiers/list.classifier';
export { classifyTables } from './classifiers/table.classifier';
export { classifyBadges } from './classifiers/badge.classifier';
export { classifyChips } from './classifiers/chip.classifier';
export { classifyAlerts } from './classifiers/alert.classifier';
export { classifyAvatars } from './classifiers/avatar.classifier';
export { classifyImages } from './classifiers/image.classifier';
export { classifyIcons } from './classifiers/icon.classifier';
export {
  resolveFormGroupings,
  attachFormGroupIds,
  classifyFormContainers,
} from './classifiers/form-grouping.classifier';

export type {
  InteractiveComponentType,
  NavigationComponentType,
  ContentComponentType,
  ComponentType,
  ClassificationMethod,
  ClassifiedComponent,
  NavigationClassifiedComponent,
  ContentClassifiedComponent,
  FormGrouping,
} from './types/classified-component.types';
export type {
  InteractiveClassificationInput,
  InteractiveClassificationDataset,
  InteractiveClassificationResult,
  ClassificationError,
} from './types/interactive-classification.types';
export type {
  NavigationClassificationInput,
  NavigationClassificationDataset,
  NavigationClassificationResult,
} from './types/navigation-classification.types';
export type {
  ContentClassificationInput,
  ContentClassificationDataset,
  ContentClassificationResult,
} from './types/content-classification.types';
export type {
  ComponentClassificationInput,
  ComponentClassificationDataset,
  ComponentClassificationResult,
} from './types/component-classification.types';
export {
  CLASSIFICATION_HIERARCHY_MISSING,
  CLASSIFICATION_ROOT_MISMATCH,
  CLASSIFICATION_VARIABLES_MISSING,
  CLASSIFICATION_SCOPE_VIOLATION,
} from './types/classification-error.codes';
