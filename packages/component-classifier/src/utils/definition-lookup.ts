import type { ComponentDefinitionEntry } from '@ux-validator/design-extractor';

export function buildDefinitionByComponentId(
  definitions: ComponentDefinitionEntry[],
): Map<string, ComponentDefinitionEntry> {
  const map = new Map<string, ComponentDefinitionEntry>();
  for (const definition of definitions) {
    map.set(definition.componentNodeId, definition);
  }
  return map;
}
