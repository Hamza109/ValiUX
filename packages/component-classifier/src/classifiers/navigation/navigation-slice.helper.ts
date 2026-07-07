import type { NavigationComponentType } from '../../types/classified-component.types';
import type { NavigationClassificationContext } from '../../types/classification-context.types';
import {
  resolveLayoutStructureSignal,
  resolveOverlayLayoutSignal,
} from '../../resolvers/layout-structure.resolver';
import {
  resolveNavigationInstanceDefinitionMatch,
  type NavigationInstanceDefinitionSignal,
} from '../../resolvers/navigation-instance-definition.resolver';
import { resolveNavigationNamingPattern } from '../../resolvers/navigation-naming.resolver';
import type { NavigationClassificationSignal } from '../../resolvers/navigation-conflict.resolver';
import { isNodeInSubtree } from '../../utils/subtree-scope';

function toSignal(
  signal: NavigationInstanceDefinitionSignal,
): NavigationClassificationSignal {
  return {
    ...signal,
    classificationMethod: 'instance_match',
  };
}

export function classifyNavigationType(
  context: NavigationClassificationContext,
  targetType: NavigationComponentType,
): NavigationClassificationSignal[] {
  const signals: NavigationClassificationSignal[] = [];
  const matchedNodeIds = new Set<string>();

  for (const instance of context.instances) {
    if (!isNodeInSubtree(instance.instanceNodeId, context.hierarchy)) {
      continue;
    }

    const definition = context.definitionByComponentId.get(instance.componentId);
    const match = resolveNavigationInstanceDefinitionMatch(instance, definition);
    if (match?.componentType === targetType) {
      signals.push(toSignal(match));
      matchedNodeIds.add(match.nodeId);
    }
  }

  for (const node of context.hierarchy.nodes) {
    if (matchedNodeIds.has(node.id)) {
      continue;
    }

    if (node.type !== 'FRAME' && node.type !== 'GROUP') {
      continue;
    }

    const layoutEntry = context.layoutByNodeId.get(node.id);
    const parentLayout = node.parentId
      ? context.layoutByNodeId.get(node.parentId)
      : undefined;

    const namingType = resolveNavigationNamingPattern(node.name);
    const layoutType = resolveLayoutStructureSignal(
      node,
      layoutEntry,
      parentLayout,
      context.nodeById,
    );
    const overlayType = resolveOverlayLayoutSignal(layoutEntry, parentLayout, node.name);

    const heuristicTypes = new Set<NavigationComponentType>();
    if (namingType) {
      heuristicTypes.add(namingType);
    }
    if (layoutType) {
      heuristicTypes.add(layoutType);
    }
    if (overlayType) {
      heuristicTypes.add(overlayType);
    }

    if (heuristicTypes.size === 1 && heuristicTypes.has(targetType)) {
      signals.push({
        nodeId: node.id,
        componentType: targetType,
        name: node.name,
        parentNodeId: node.parentId,
        classificationMethod: 'heuristic',
      });
    }
  }

  return signals;
}
