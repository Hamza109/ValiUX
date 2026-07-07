import type { DesignHierarchy } from '@ux-validator/design-extractor';

export function isNodeInSubtree(nodeId: string, hierarchy: DesignHierarchy): boolean {
  return hierarchy.nodes.some((node) => node.id === nodeId);
}

export function filterNodesInSubtree(
  nodeIds: string[],
  hierarchy: DesignHierarchy,
): string[] {
  const validIds = new Set(hierarchy.nodes.map((node) => node.id));
  return nodeIds.filter((nodeId) => validIds.has(nodeId));
}
