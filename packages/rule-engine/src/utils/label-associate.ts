import type { DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';

function buildHierarchyIndex(
  hierarchy?: DesignHierarchy,
): Map<string, DesignHierarchy['nodes'][number]> {
  const index = new Map<string, DesignHierarchy['nodes'][number]>();
  if (!hierarchy) {
    return index;
  }

  for (const node of hierarchy.nodes) {
    index.set(node.id, node);
  }

  return index;
}

function collectDescendantNodeIds(
  nodeId: string,
  hierarchyIndex: Map<string, DesignHierarchy['nodes'][number]>,
): string[] {
  const node = hierarchyIndex.get(nodeId);
  if (!node) {
    return [];
  }

  const descendants: string[] = [];
  for (const childId of node.childIds) {
    descendants.push(childId);
    descendants.push(...collectDescendantNodeIds(childId, hierarchyIndex));
  }

  return descendants;
}

export function collectTextNodeIdsForComponent(
  componentNodeId: string,
  hierarchy?: DesignHierarchy,
): string[] {
  if (!hierarchy) {
    return [componentNodeId];
  }

  const hierarchyIndex = buildHierarchyIndex(hierarchy);
  const scopedIds = new Set([componentNodeId, ...collectDescendantNodeIds(componentNodeId, hierarchyIndex)]);

  return [...scopedIds];
}

export function getVisibleLabelText(
  componentNodeId: string,
  hierarchy: DesignHierarchy | undefined,
  typography: TypographyDataset | undefined,
): string | undefined {
  if (!typography) {
    return undefined;
  }

  const candidateNodeIds = collectTextNodeIdsForComponent(componentNodeId, hierarchy);
  for (const nodeId of candidateNodeIds) {
    const directEntry = typography.entries.find((entry) => entry.nodeId === nodeId);
    const text = directEntry?.characters?.trim();
    if (text) {
      return text;
    }
  }

  const childEntries = typography.entries.filter((entry) => entry.parentNodeId === componentNodeId);
  for (const entry of childEntries) {
    const text = entry.characters?.trim();
    if (text) {
      return text;
    }
  }

  return undefined;
}

export function hasVisibleLabel(
  componentNodeId: string,
  hierarchy: DesignHierarchy | undefined,
  typography: TypographyDataset | undefined,
): boolean {
  return Boolean(getVisibleLabelText(componentNodeId, hierarchy, typography));
}
