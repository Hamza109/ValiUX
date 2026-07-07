import type { ClassificationMethod } from '../types/classified-component.types';
import type { ContentComponentType } from '../types/classified-component.types';

export interface ContentClassificationSignal {
  nodeId: string;
  componentType: ContentComponentType;
  name: string;
  parentNodeId: string | null;
  classificationMethod: ClassificationMethod;
  componentId?: string;
}

const METHOD_PRIORITY: ClassificationMethod[] = [
  'instance_match',
  'media_join',
  'heuristic',
];

const HEURISTIC_TYPE_PRIORITY: ContentComponentType[] = [
  'avatar',
  'alert',
  'table',
  'list',
  'badge',
  'chip',
  'image',
  'icon',
];

function pickHeuristicWinner(
  signals: ContentClassificationSignal[],
): ContentClassificationSignal | null {
  const types = new Set(signals.map((signal) => signal.componentType));
  if (types.size === 1) {
    return signals[0];
  }

  for (const priorityType of HEURISTIC_TYPE_PRIORITY) {
    const match = signals.find((signal) => signal.componentType === priorityType);
    if (!match) {
      continue;
    }

    const ambiguousPairs: Array<[ContentComponentType, ContentComponentType]> = [
      ['badge', 'chip'],
      ['list', 'table'],
      ['image', 'icon'],
      ['avatar', 'image'],
    ];

    for (const [left, right] of ambiguousPairs) {
      if (types.has(left) && types.has(right)) {
        if (priorityType === left || priorityType === right) {
          return match;
        }
      }
    }

    return null;
  }

  return null;
}

export function resolveContentConflicts(
  signals: ContentClassificationSignal[],
): ContentClassificationSignal[] {
  const grouped = new Map<string, ContentClassificationSignal[]>();

  for (const signal of signals) {
    const existing = grouped.get(signal.nodeId) ?? [];
    existing.push(signal);
    grouped.set(signal.nodeId, existing);
  }

  const results: ContentClassificationSignal[] = [];

  for (const nodeSignals of grouped.values()) {
    for (const method of METHOD_PRIORITY) {
      const methodSignals = nodeSignals.filter(
        (signal) => signal.classificationMethod === method,
      );
      if (methodSignals.length === 0) {
        continue;
      }

      if (method === 'heuristic') {
        const winner = pickHeuristicWinner(methodSignals);
        if (winner) {
          results.push(winner);
        }
      } else {
        results.push(methodSignals[0]);
      }
      break;
    }
  }

  return results.sort((left, right) => left.nodeId.localeCompare(right.nodeId));
}
