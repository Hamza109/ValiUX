import type {
  ComponentDefinitionEntry,
  ComponentInstanceEntry,
} from '@ux-validator/design-extractor';

import type { InteractiveComponentType } from '../types/classified-component.types';
import {
  BUTTON_PATTERN,
  FORM_PATTERN,
  INPUT_PATTERN,
  resolveNamingPattern,
} from './naming-pattern.resolver';

export interface InstanceDefinitionSignal {
  nodeId: string;
  componentType: InteractiveComponentType;
  name: string;
  parentNodeId: string | null;
  componentId?: string;
}

function hasTextOverrideBoost(
  instance: ComponentInstanceEntry,
  pattern: RegExp,
): boolean {
  return instance.overrides.some(
    (override) =>
      override.type === 'TEXT' &&
      typeof override.value === 'string' &&
      pattern.test(override.value),
  );
}

export function resolveInstanceDefinitionMatch(
  instance: ComponentInstanceEntry,
  definition: ComponentDefinitionEntry | undefined,
): InstanceDefinitionSignal | null {
  const definitionType = definition
    ? resolveNamingPattern(definition.name, definition.key)
    : null;
  const instanceType = resolveNamingPattern(instance.name);

  let componentType = definitionType ?? instanceType;

  if (!componentType) {
    if (hasTextOverrideBoost(instance, BUTTON_PATTERN)) {
      componentType = 'button';
    } else if (hasTextOverrideBoost(instance, INPUT_PATTERN)) {
      componentType = 'input_field';
    } else if (hasTextOverrideBoost(instance, FORM_PATTERN)) {
      componentType = 'form';
    }
  }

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
