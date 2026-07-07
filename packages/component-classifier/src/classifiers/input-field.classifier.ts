import type { ClassificationSignal } from '../resolvers/conflict.resolver';
import {
  resolveInstanceDefinitionMatch,
  type InstanceDefinitionSignal,
} from '../resolvers/instance-definition.resolver';
import { resolveNamingPattern } from '../resolvers/naming-pattern.resolver';
import { isNodeInSubtree } from '../utils/subtree-scope';
import type { ClassificationContext } from '../types/classification-context.types';

function toSignal(
  signal: InstanceDefinitionSignal,
): ClassificationSignal {
  return {
    ...signal,
    classificationMethod: 'instance_match',
  };
}

export function classifyInputFields(context: ClassificationContext): ClassificationSignal[] {
  const signals: ClassificationSignal[] = [];
  const matchedNodeIds = new Set<string>();

  for (const instance of context.instances) {
    if (!isNodeInSubtree(instance.instanceNodeId, context.hierarchy)) {
      continue;
    }

    const definition = context.definitionByComponentId.get(instance.componentId);
    const match = resolveInstanceDefinitionMatch(instance, definition);
    if (match?.componentType === 'input_field') {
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

    const componentType = resolveNamingPattern(node.name);
    if (componentType === 'input_field') {
      signals.push({
        nodeId: node.id,
        componentType: 'input_field',
        name: node.name,
        parentNodeId: node.parentId,
        classificationMethod: 'heuristic',
      });
    }
  }

  return signals;
}
