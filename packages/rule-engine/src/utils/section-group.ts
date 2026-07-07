import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { SectionGroup } from '../types/heuristic-rule.types';

export function collectAllClassifiedComponents(
  classification: ComponentClassificationDataset,
): ClassifiedComponent[] {
  return [
    ...classification.interactive.classifiedComponents,
    ...classification.navigation.classifiedComponents,
    ...classification.content.classifiedComponents,
  ];
}

export function groupComponentsBySection(
  components: ClassifiedComponent[],
  hierarchy?: DesignHierarchy,
): SectionGroup[] {
  const hierarchyIndex = new Map(hierarchy?.nodes.map((node) => [node.id, node]) ?? []);
  const groups = new Map<string, ClassifiedComponent[]>();

  for (const component of components) {
    const parentKey = component.parentNodeId ?? 'root';
    const existing = groups.get(parentKey) ?? [];
    existing.push(component);
    groups.set(parentKey, existing);
  }

  return [...groups.entries()].map(([parentNodeId, sectionComponents]) => ({
    parentNodeId,
    parentName: hierarchyIndex.get(parentNodeId)?.name ?? parentNodeId,
    components: sectionComponents,
  }));
}

export function getDescendantNodeIds(
  nodeId: string,
  hierarchy?: DesignHierarchy,
): string[] {
  if (!hierarchy) {
    return [];
  }

  const index = new Map(hierarchy.nodes.map((node) => [node.id, node]));
  const descendants: string[] = [];

  function walk(currentId: string) {
    const node = index.get(currentId);
    if (!node) {
      return;
    }

    for (const childId of node.childIds) {
      descendants.push(childId);
      walk(childId);
    }
  }

  walk(nodeId);
  return descendants;
}
