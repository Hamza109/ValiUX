import type {
  ComponentDefinitionEntry,
  ComponentInstanceEntry,
  DesignHierarchy,
  HierarchyNode,
  LayoutEntry,
  MediaDataset,
  MediaEntry,
} from '@ux-validator/design-extractor';

export interface ClassificationContext {
  hierarchy: DesignHierarchy;
  nodeById: Map<string, HierarchyNode>;
  definitionByComponentId: Map<string, ComponentDefinitionEntry>;
  instances: ComponentInstanceEntry[];
}

export interface NavigationClassificationContext extends ClassificationContext {
  layoutByNodeId: Map<string, LayoutEntry>;
}

export interface ContentClassificationContext extends ClassificationContext {
  layoutByNodeId: Map<string, LayoutEntry>;
  mediaByNodeId: Map<string, MediaEntry>;
  media: MediaDataset;
}
