import type { HierarchyNode, LayoutEntry } from '@ux-validator/design-extractor';

import type { NavigationComponentType } from '../types/classified-component.types';
import { resolveNavigationNamingPattern } from './navigation-naming.resolver';

const TAB_CHILD_PATTERN = /\b(active|inactive|selected|default|tab)\b/i;

function coverageRatio(
  child: LayoutEntry,
  parent: LayoutEntry | undefined,
): number | null {
  if (!parent || parent.width <= 0 || parent.height <= 0) {
    return null;
  }

  const widthRatio = child.width / parent.width;
  const heightRatio = child.height / parent.height;
  return Math.min(widthRatio, heightRatio);
}

function hasTabChildStructure(node: HierarchyNode, nodeById: Map<string, HierarchyNode>): boolean {
  return node.childIds.some((childId) => {
    const child = nodeById.get(childId);
    return child ? TAB_CHILD_PATTERN.test(child.name) : false;
  });
}

export function resolveLayoutStructureSignal(
  node: HierarchyNode,
  layoutEntry: LayoutEntry | undefined,
  parentLayout: LayoutEntry | undefined,
  nodeById: Map<string, HierarchyNode>,
): NavigationComponentType | null {
  if (!layoutEntry?.autoLayout) {
    if (layoutEntry && parentLayout) {
      const coverage = coverageRatio(layoutEntry, parentLayout);
      if (coverage !== null) {
        if (coverage >= 0.8) {
          return 'modal';
        }
        if (coverage < 0.8) {
          return 'dialog';
        }
      }
    }
    return null;
  }

  const childCount = node.childIds.length;
  if (childCount < 3) {
    return null;
  }

  if (layoutEntry.autoLayout.layoutMode === 'HORIZONTAL') {
    if (hasTabChildStructure(node, nodeById)) {
      return 'tab';
    }
    const namingType = resolveNavigationNamingPattern(node.name);
    if (namingType === 'tab' || namingType === 'nav_bar') {
      return namingType;
    }
    return 'nav_bar';
  }

  if (layoutEntry.autoLayout.layoutMode === 'VERTICAL') {
    const namingType = resolveNavigationNamingPattern(node.name);
    if (namingType === 'menu') {
      return namingType;
    }
    return 'menu';
  }

  return null;
}

export function resolveOverlayLayoutSignal(
  layoutEntry: LayoutEntry | undefined,
  parentLayout: LayoutEntry | undefined,
  name: string,
): NavigationComponentType | null {
  if (!layoutEntry || !parentLayout) {
    return null;
  }

  const coverage = coverageRatio(layoutEntry, parentLayout);
  if (coverage === null) {
    return null;
  }

  if (coverage >= 0.8) {
    return 'modal';
  }

  if (/\b(modal|overlay|lightbox|popup|fullscreen)\b/i.test(name)) {
    return 'modal';
  }

  if (/\b(dialog|sheet|drawer|prompt|confirmation)\b/i.test(name)) {
    return 'dialog';
  }

  return 'dialog';
}
