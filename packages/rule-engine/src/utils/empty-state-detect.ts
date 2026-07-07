import type { DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';
import { matchesAnyPattern } from './destructive-detect';
import { getDescendantNodeIds } from './section-group';

export function hasEmptyStatePattern(
  containerNodeId: string,
  patterns: string[],
  hierarchy?: DesignHierarchy,
  typography?: TypographyDataset,
): boolean {
  if (!typography) {
    return false;
  }

  const scopedNodeIds = new Set([
    containerNodeId,
    ...getDescendantNodeIds(containerNodeId, hierarchy),
  ]);

  return typography.entries.some((entry) => {
    if (!scopedNodeIds.has(entry.nodeId)) {
      return false;
    }

    const text = entry.characters?.trim() ?? entry.name;
    return matchesAnyPattern(text, patterns);
  });
}

export function countDataChildren(
  containerNodeId: string,
  hierarchy?: DesignHierarchy,
): number {
  if (!hierarchy) {
    return 0;
  }

  const node = hierarchy.nodes.find((item) => item.id === containerNodeId);
  return node?.childIds.length ?? 0;
}
