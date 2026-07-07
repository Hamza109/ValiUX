import type {
  ComponentDefinitionEntry,
  ComponentInstanceEntry,
} from '@ux-validator/design-extractor';

import type { ContentComponentType } from '../types/classified-component.types';
import { resolveContentNamingPattern } from './content-naming.resolver';

export interface ContentInstanceDefinitionSignal {
  nodeId: string;
  componentType: ContentComponentType;
  name: string;
  parentNodeId: string | null;
  componentId?: string;
}

const INSTANCE_TYPES: ContentComponentType[] = [
  'list',
  'table',
  'badge',
  'chip',
  'alert',
  'avatar',
];

export function resolveContentInstanceDefinitionMatch(
  instance: ComponentInstanceEntry,
  definition: ComponentDefinitionEntry | undefined,
): ContentInstanceDefinitionSignal | null {
  const definitionType = definition
    ? resolveContentNamingPattern(definition.name, definition.key)
    : null;
  const instanceType = resolveContentNamingPattern(instance.name);
  const componentType = definitionType ?? instanceType;

  if (!componentType || !INSTANCE_TYPES.includes(componentType)) {
    return null;
  }

  return {
    nodeId: instance.instanceNodeId,
    componentType,
    name: instance.name,
    parentNodeId: instance.parentNodeId,
    componentId: instance.componentId,
  };
}
