export type HierarchyNodeType = 'FRAME' | 'GROUP';

export interface HierarchyNode {
  id: string;
  name: string;
  type: HierarchyNodeType;
  parentId: string | null;
  childIds: string[];
  depth: number;
}

export interface DesignHierarchy {
  fileId: string;
  rootNodeId: string;
  nodes: HierarchyNode[];
  extractedAt: string;
}
