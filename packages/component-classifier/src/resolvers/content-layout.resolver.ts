import type { HierarchyNode, LayoutEntry } from '@ux-validator/design-extractor';

import type { ContentComponentType } from '../types/classified-component.types';
import { resolveContentNamingPattern } from './content-naming.resolver';

const LIST_CHILD_PATTERN = /\b(item|row|entry|list[\s-]?item)\b/i;
const TABLE_HEADER_PATTERN = /\b(header|thead|column|col)\b/i;
const TABLE_ROW_PATTERN = /\b(row|data|record)\b/i;

function hasListChildPattern(node: HierarchyNode, nodeById: Map<string, HierarchyNode>): boolean {
  return node.childIds.some((childId) => {
    const child = nodeById.get(childId);
    return child ? LIST_CHILD_PATTERN.test(child.name) : false;
  });
}

function hasTableStructure(node: HierarchyNode, nodeById: Map<string, HierarchyNode>): boolean {
  const children = node.childIds
    .map((childId) => nodeById.get(childId))
    .filter((child): child is HierarchyNode => child !== undefined);

  const hasHeader = children.some((child) => TABLE_HEADER_PATTERN.test(child.name));
  const dataRows = children.filter((child) => TABLE_ROW_PATTERN.test(child.name));
  return hasHeader && dataRows.length >= 2;
}

export function resolveContentLayoutSignal(
  node: HierarchyNode,
  layoutEntry: LayoutEntry | undefined,
  nodeById: Map<string, HierarchyNode>,
): ContentComponentType | null {
  const namingType = resolveContentNamingPattern(node.name);
  if (namingType === 'list' || namingType === 'table') {
    return namingType;
  }

  if (!layoutEntry?.autoLayout) {
    if (hasTableStructure(node, nodeById)) {
      return 'table';
    }
    if (node.childIds.length >= 3 && hasListChildPattern(node, nodeById)) {
      return 'list';
    }
    return null;
  }

  if (layoutEntry.autoLayout.layoutMode === 'VERTICAL' && node.childIds.length >= 3) {
    if (hasTableStructure(node, nodeById)) {
      return 'table';
    }
    return 'list';
  }

  if (
    (layoutEntry.autoLayout.layoutMode === 'HORIZONTAL' ||
      layoutEntry.autoLayout.layoutMode === 'VERTICAL') &&
    hasTableStructure(node, nodeById)
  ) {
    return 'table';
  }

  return null;
}
