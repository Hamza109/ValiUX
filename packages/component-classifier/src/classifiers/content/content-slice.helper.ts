import type { ContentComponentType } from '../../types/classified-component.types';
import type { ContentClassificationContext } from '../../types/classification-context.types';
import { resolveContentLayoutSignal } from '../../resolvers/content-layout.resolver';
import {
  resolveContentInstanceDefinitionMatch,
  type ContentInstanceDefinitionSignal,
} from '../../resolvers/content-instance-definition.resolver';
import { resolveContentNamingPattern } from '../../resolvers/content-naming.resolver';
import { resolveMediaJoin } from '../../resolvers/media-join.resolver';
import type { ContentClassificationSignal } from '../../resolvers/content-conflict.resolver';
import { isNodeInSubtree } from '../../utils/subtree-scope';

const MEDIA_TYPES: ContentComponentType[] = ['image', 'icon'];
const INSTANCE_HEURISTIC_TYPES: ContentComponentType[] = [
  'list',
  'table',
  'badge',
  'chip',
  'alert',
  'avatar',
  'image',
  'icon',
];

function toInstanceSignal(
  signal: ContentInstanceDefinitionSignal,
): ContentClassificationSignal {
  return {
    ...signal,
    classificationMethod: 'instance_match',
  };
}

export function classifyContentType(
  context: ContentClassificationContext,
  targetType: ContentComponentType,
): ContentClassificationSignal[] {
  const signals: ContentClassificationSignal[] = [];
  const matchedNodeIds = new Set<string>();

  for (const instance of context.instances) {
    if (!isNodeInSubtree(instance.instanceNodeId, context.hierarchy)) {
      continue;
    }

    const definition = context.definitionByComponentId.get(instance.componentId);
    const match = resolveContentInstanceDefinitionMatch(instance, definition);
    if (match?.componentType === targetType) {
      signals.push(toInstanceSignal(match));
      matchedNodeIds.add(match.nodeId);
    }
  }

  if (MEDIA_TYPES.includes(targetType)) {
    for (const entry of context.media.entries) {
      if (!isNodeInSubtree(entry.nodeId, context.hierarchy)) {
        continue;
      }

      const mediaMatch = resolveMediaJoin(entry);
      if (mediaMatch?.componentType === targetType) {
        signals.push({
          nodeId: mediaMatch.nodeId,
          componentType: mediaMatch.componentType,
          name: mediaMatch.name,
          parentNodeId: mediaMatch.parentNodeId,
          classificationMethod: 'media_join',
        });
        matchedNodeIds.add(mediaMatch.nodeId);
      }
    }
  }

  if (!INSTANCE_HEURISTIC_TYPES.includes(targetType)) {
    return signals;
  }

  for (const node of context.hierarchy.nodes) {
    if (matchedNodeIds.has(node.id)) {
      continue;
    }

    if (node.type !== 'FRAME' && node.type !== 'GROUP') {
      continue;
    }

    const layoutEntry = context.layoutByNodeId.get(node.id);
    const namingType = resolveContentNamingPattern(node.name);
    const layoutType = resolveContentLayoutSignal(node, layoutEntry, context.nodeById);

    const heuristicTypes = new Set<ContentComponentType>();
    if (namingType) {
      heuristicTypes.add(namingType);
    }
    if (layoutType) {
      heuristicTypes.add(layoutType);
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
