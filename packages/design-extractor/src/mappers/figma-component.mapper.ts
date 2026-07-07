/**
 * Figma COMPONENT / COMPONENT_SET / INSTANCE → component entry mapping.
 *
 * | Figma signal              | Output field                    |
 * |---------------------------|---------------------------------|
 * | INSTANCE.id               | ComponentInstanceEntry.instanceNodeId |
 * | INSTANCE.componentId      | ComponentInstanceEntry.componentId    |
 * | INSTANCE.componentProperties | overrides                    |
 * | COMPONENT.id              | ComponentDefinitionEntry.componentNodeId |
 * | COMPONENT.key             | key                             |
 * | COMPONENT_SET             | definition with nodeType COMPONENT_SET |
 *
 * INSTANCE without componentId is skipped (US-015 graceful degradation).
 */
import type {
  ComponentDefinitionEntry,
  ComponentInstanceEntry,
  ComponentPropertyOverride,
} from '../types/variables-components.types';
import type {
  FigmaComponentProperties,
  FigmaNodeDocument,
} from '../types/figma-node.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

function mapComponentProperties(
  properties: FigmaComponentProperties | undefined,
): ComponentPropertyOverride[] {
  if (!properties || typeof properties !== 'object') {
    return [];
  }

  const overrides: ComponentPropertyOverride[] = [];

  for (const [propertyName, prop] of Object.entries(properties)) {
    if (!prop || typeof prop !== 'object') {
      continue;
    }

    const type = typeof prop.type === 'string' ? prop.type : 'UNKNOWN';
    const value = prop.value;

    if (value === undefined) {
      continue;
    }

    if (
      typeof value === 'string' ||
      typeof value === 'boolean' ||
      typeof value === 'number'
    ) {
      overrides.push({ propertyName, type, value });
    }
  }

  return overrides;
}

export function mapFigmaComponentInstance(
  node: FigmaNodeDocument,
  parentId: string | null,
): ComponentInstanceEntry | null {
  if (node.type !== 'INSTANCE') {
    return null;
  }

  if (!node.id || typeof node.id !== 'string') {
    return null;
  }

  if (!node.componentId || typeof node.componentId !== 'string') {
    return null;
  }

  return {
    instanceNodeId: normalizeNodeId(node.id),
    name: typeof node.name === 'string' ? node.name : '',
    componentId: normalizeNodeId(node.componentId),
    parentNodeId: parentId ? normalizeNodeId(parentId) : null,
    overrides: mapComponentProperties(node.componentProperties),
  };
}

export function mapFigmaComponentDefinition(
  node: FigmaNodeDocument,
  variantSetNodeId?: string,
): ComponentDefinitionEntry | null {
  if (node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET') {
    return null;
  }

  if (!node.id || typeof node.id !== 'string') {
    return null;
  }

  const entry: ComponentDefinitionEntry = {
    componentNodeId: normalizeNodeId(node.id),
    name: typeof node.name === 'string' ? node.name : '',
    nodeType: node.type === 'COMPONENT_SET' ? 'COMPONENT_SET' : 'COMPONENT',
  };

  if (typeof node.key === 'string' && node.key.length > 0) {
    entry.key = node.key;
  }

  if (typeof node.description === 'string' && node.description.length > 0) {
    entry.description = node.description;
  }

  if (variantSetNodeId) {
    entry.variantSetNodeId = normalizeNodeId(variantSetNodeId);
  }

  return entry;
}
