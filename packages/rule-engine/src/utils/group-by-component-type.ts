import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { ClassifiedComponentGroup } from '../types/consistency-rule.types';

export function collectAllClassifiedComponents(
  classification: ComponentClassificationDataset,
): ClassifiedComponent[] {
  return [
    ...classification.interactive.classifiedComponents,
    ...classification.navigation.classifiedComponents,
    ...classification.content.classifiedComponents,
  ];
}

export function groupByComponentType(
  components: ClassifiedComponent[],
  minInstances: number,
): ClassifiedComponentGroup[] {
  const groups = new Map<ClassifiedComponent['componentType'], ClassifiedComponent[]>();

  for (const component of components) {
    const existing = groups.get(component.componentType) ?? [];
    existing.push(component);
    groups.set(component.componentType, existing);
  }

  return [...groups.entries()]
    .filter(([, members]) => members.length >= minInstances)
    .map(([componentType, members]) => ({ componentType, components: members }));
}

export function buildClassifiedComponentIndex(
  classification: ComponentClassificationDataset,
): Map<string, ClassifiedComponent> {
  return new Map(
    collectAllClassifiedComponents(classification).map((component) => [
      component.nodeId,
      component,
    ]),
  );
}
