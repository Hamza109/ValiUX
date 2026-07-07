import type {
  ComponentDefinitionEntry,
  ComponentInstanceEntry,
  DesignHierarchy,
  HierarchyNode,
  VariablesComponentsDataset,
} from '@ux-validator/design-extractor';

import type { InteractiveClassificationInput } from '../../src/types/interactive-classification.types';

export function buildHierarchy(
  rootNodeId: string,
  nodes: HierarchyNode[],
): DesignHierarchy {
  return {
    fileId: 'test-file-id',
    rootNodeId,
    nodes,
    extractedAt: '2026-07-06T00:00:00.000Z',
  };
}

export function buildVariablesComponents(
  rootNodeId: string,
  instances: ComponentInstanceEntry[],
  definitions: ComponentDefinitionEntry[],
): VariablesComponentsDataset {
  return {
    fileId: 'test-file-id',
    rootNodeId,
    hierarchyRootNodeId: rootNodeId,
    bindings: [],
    instances,
    definitions,
    extractedAt: '2026-07-06T00:00:00.000Z',
  };
}

export function buildClassificationInput(
  hierarchy: DesignHierarchy,
  instances: ComponentInstanceEntry[],
  definitions: ComponentDefinitionEntry[],
): InteractiveClassificationInput {
  return {
    fileId: hierarchy.fileId,
    rootNodeId: hierarchy.rootNodeId,
    hierarchyRootNodeId: hierarchy.rootNodeId,
    hierarchy,
    variablesComponents: buildVariablesComponents(
      hierarchy.rootNodeId,
      instances,
      definitions,
    ),
  };
}
