import type {
  ComponentDefinitionEntry,
  ComponentInstanceEntry,
} from '@ux-validator/design-extractor';

import type { NavigationComponentType } from '../types/classified-component.types';
import { resolveNavigationNamingPattern } from './navigation-naming.resolver';

export interface NavigationInstanceDefinitionSignal {
  nodeId: string;
  componentType: NavigationComponentType;
  name: string;
  parentNodeId: string | null;
  componentId?: string;
}

export function resolveNavigationInstanceDefinitionMatch(
  instance: ComponentInstanceEntry,
  definition: ComponentDefinitionEntry | undefined,
): NavigationInstanceDefinitionSignal | null {
  const definitionType = definition
    ? resolveNavigationNamingPattern(definition.name, definition.key)
    : null;
  const instanceType = resolveNavigationNamingPattern(instance.name);
  const componentType = definitionType ?? instanceType;

  if (!componentType) {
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
