export type InteractiveComponentType = 'button' | 'input_field' | 'form';

export type NavigationComponentType =
  | 'nav_bar'
  | 'menu'
  | 'card'
  | 'dialog'
  | 'modal'
  | 'tab';

/** Reserved for US-018 — not implemented in US-017. */
export type ContentComponentType =
  | 'list'
  | 'table'
  | 'badge'
  | 'chip'
  | 'alert'
  | 'avatar'
  | 'image'
  | 'icon';

export type ComponentType =
  | InteractiveComponentType
  | NavigationComponentType
  | ContentComponentType;

export type ClassificationMethod = 'instance_match' | 'media_join' | 'heuristic';

export interface ClassifiedComponent {
  nodeId: string;
  componentType: ComponentType;
  name: string;
  parentNodeId: string | null;
  classificationMethod: ClassificationMethod;
  componentId?: string;
  formGroupId?: string;
}

export interface FormGrouping {
  formGroupId: string;
  containerNodeId: string;
  memberNodeIds: string[];
  buttonNodeId?: string;
  name?: string;
}

export type NavigationClassifiedComponent = ClassifiedComponent & {
  componentType: NavigationComponentType;
};

export type ContentClassifiedComponent = ClassifiedComponent & {
  componentType: ContentComponentType;
};
