import type { DesignHierarchy } from '@ux-validator/design-extractor';

const GROUP_NODE_TYPES = new Set(['FRAME', 'GROUP', 'COMPONENT', 'INSTANCE']);

export interface ContentSection {
  containerNodeId: string;
  containerName: string;
  childNodeIds: string[];
  descendantNodeIds: string[];
}

export interface SiblingContentGroup {
  parentNodeId: string;
  parentName: string;
  groupNodeIds: string[];
}

function collectDescendantIds(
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
    descendants.push(...collectDescendantIds(childId, hierarchyIndex));
  }

  return descendants;
}

function isGroupContainer(node: DesignHierarchy['nodes'][number]): boolean {
  return GROUP_NODE_TYPES.has(node.type) && node.childIds.length > 0;
}

export function detectContentSections(
  hierarchy: DesignHierarchy,
  minChildCount: number,
): ContentSection[] {
  const hierarchyIndex = new Map(hierarchy.nodes.map((node) => [node.id, node]));
  const sections: ContentSection[] = [];

  for (const node of hierarchy.nodes) {
    if (node.childIds.length < minChildCount) {
      continue;
    }

    sections.push({
      containerNodeId: node.id,
      containerName: node.name,
      childNodeIds: node.childIds,
      descendantNodeIds: collectDescendantIds(node.id, hierarchyIndex),
    });
  }

  return sections;
}

export function detectSiblingContentGroups(hierarchy: DesignHierarchy): SiblingContentGroup[] {
  const hierarchyIndex = new Map(hierarchy.nodes.map((node) => [node.id, node]));
  const groups: SiblingContentGroup[] = [];

  for (const parent of hierarchy.nodes) {
    const groupChildren = parent.childIds.filter((childId) => {
      const child = hierarchyIndex.get(childId);
      return child ? isGroupContainer(child) : false;
    });

    if (groupChildren.length < 2) {
      continue;
    }

    groups.push({
      parentNodeId: parent.id,
      parentName: parent.name,
      groupNodeIds: groupChildren,
    });
  }

  return groups;
}

export function getParentNodeId(
  nodeId: string,
  hierarchy?: DesignHierarchy,
): string | undefined {
  return hierarchy?.nodes.find((node) => node.id === nodeId)?.parentId ?? undefined;
}
