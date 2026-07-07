import type { DesignHierarchy, HierarchyNode } from '@ux-validator/design-extractor';

export function buildNodeById(hierarchy: DesignHierarchy): Map<string, HierarchyNode> {
  const map = new Map<string, HierarchyNode>();
  for (const node of hierarchy.nodes) {
    map.set(node.id, node);
  }
  return map;
}

export function getAncestorChain(
  nodeId: string,
  hierarchy: DesignHierarchy,
): HierarchyNode[] {
  const nodeById = buildNodeById(hierarchy);
  const chain: HierarchyNode[] = [];
  let current = nodeById.get(nodeId);

  while (current?.parentId) {
    const parent = nodeById.get(current.parentId);
    if (!parent) {
      break;
    }
    chain.push(parent);
    current = parent;
  }

  return chain;
}

export function getDescendantNodeIds(
  nodeId: string,
  hierarchy: DesignHierarchy,
): string[] {
  const nodeById = buildNodeById(hierarchy);
  const descendants: string[] = [];

  function walk(id: string): void {
    const node = nodeById.get(id);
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
