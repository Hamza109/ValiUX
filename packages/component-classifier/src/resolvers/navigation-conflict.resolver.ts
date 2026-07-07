import type { ClassificationMethod } from '../types/classified-component.types';
import type { NavigationComponentType } from '../types/classified-component.types';

export interface NavigationClassificationSignal {
  nodeId: string;
  componentType: NavigationComponentType;
  name: string;
  parentNodeId: string | null;
  classificationMethod: ClassificationMethod;
  componentId?: string;
}

const HEURISTIC_TYPE_PRIORITY: NavigationComponentType[] = [
  'modal',
  'dialog',
  'tab',
  'nav_bar',
  'menu',
  'card',
];

function pickHeuristicWinner(
  signals: NavigationClassificationSignal[],
): NavigationClassificationSignal | null {
  const types = new Set(signals.map((signal) => signal.componentType));
  if (types.size === 1) {
    return signals[0];
  }

  for (const priorityType of HEURISTIC_TYPE_PRIORITY) {
    const match = signals.find((signal) => signal.componentType === priorityType);
    if (match) {
      const competing = signals.filter(
        (signal) => signal.componentType !== priorityType,
      );
      const ambiguousDialogModal =
        types.has('dialog') &&
        types.has('modal') &&
        (priorityType === 'modal' || priorityType === 'dialog');
      const ambiguousTabNav =
        types.has('tab') &&
        types.has('nav_bar') &&
        (priorityType === 'tab' || priorityType === 'nav_bar');

      if (ambiguousDialogModal || ambiguousTabNav) {
        return match;
      }

      if (competing.length > 0 && !ambiguousDialogModal && !ambiguousTabNav) {
        return null;
      }

      return match;
    }
  }

  return null;
}

export function resolveNavigationConflicts(
  signals: NavigationClassificationSignal[],
): NavigationClassificationSignal[] {
  const grouped = new Map<string, NavigationClassificationSignal[]>();

  for (const signal of signals) {
    const existing = grouped.get(signal.nodeId) ?? [];
    existing.push(signal);
    grouped.set(signal.nodeId, existing);
  }

  const results: NavigationClassificationSignal[] = [];

  for (const nodeSignals of grouped.values()) {
    const instanceSignals = nodeSignals.filter(
      (signal) => signal.classificationMethod === 'instance_match',
    );

    if (instanceSignals.length > 0) {
      results.push(instanceSignals[0]);
      continue;
    }

    const winner = pickHeuristicWinner(nodeSignals);
    if (winner) {
      results.push(winner);
    }
  }

  return results.sort((left, right) => left.nodeId.localeCompare(right.nodeId));
}
