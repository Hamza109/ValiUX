import type { NavigationClassifiedComponent } from '@ux-validator/component-classifier';
import type { DesignHierarchy } from '@ux-validator/design-extractor';

export type NavigationContainerType = 'nav_bar' | 'menu' | 'tab';

export interface NavItemGroup {
  containerNodeId: string;
  containerType: NavigationContainerType;
  containerName: string;
  itemNodeIds: string[];
}

const NAV_CONTAINER_TYPES = new Set<NavigationContainerType>(['nav_bar', 'menu', 'tab']);

function isNavContainer(
  component: NavigationClassifiedComponent,
): component is NavigationClassifiedComponent & { componentType: NavigationContainerType } {
  return NAV_CONTAINER_TYPES.has(component.componentType as NavigationContainerType);
}

export function collectNavItemGroups(
  navigationComponents: NavigationClassifiedComponent[],
  hierarchy?: DesignHierarchy,
): NavItemGroup[] {
  if (!hierarchy) {
    return [];
  }

  const nodeIndex = new Map(hierarchy.nodes.map((node) => [node.id, node]));
  const groups: NavItemGroup[] = [];

  for (const component of navigationComponents) {
    if (!isNavContainer(component)) {
      continue;
    }

    const node = nodeIndex.get(component.nodeId);
    if (!node) {
      continue;
    }

    groups.push({
      containerNodeId: component.nodeId,
      containerType: component.componentType,
      containerName: component.name,
      itemNodeIds: node.childIds,
    });
  }

  return groups;
}

export function getNavItemName(nodeId: string, hierarchy?: DesignHierarchy): string | undefined {
  return hierarchy?.nodes.find((node) => node.id === nodeId)?.name;
}
