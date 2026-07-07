import type { ClassificationMethod, ClassifiedComponent } from '../types/classified-component.types';

export interface ClassificationSignal {
  nodeId: string;
  componentType: ClassifiedComponent['componentType'];
  name: string;
  parentNodeId: string | null;
  classificationMethod: ClassificationMethod;
  componentId?: string;
}

export function resolveConflicts(signals: ClassificationSignal[]): ClassifiedComponent[] {
  const grouped = new Map<string, ClassificationSignal[]>();

  for (const signal of signals) {
    const existing = grouped.get(signal.nodeId) ?? [];
    existing.push(signal);
    grouped.set(signal.nodeId, existing);
  }

  const results: ClassifiedComponent[] = [];

  for (const nodeSignals of grouped.values()) {
    const instanceSignals = nodeSignals.filter(
      (signal) => signal.classificationMethod === 'instance_match',
    );

    if (instanceSignals.length > 0) {
      const winner = instanceSignals[0];
      results.push({
        nodeId: winner.nodeId,
        componentType: winner.componentType,
        name: winner.name,
        parentNodeId: winner.parentNodeId,
        classificationMethod: winner.classificationMethod,
        ...(winner.componentId ? { componentId: winner.componentId } : {}),
      });
      continue;
    }

    const heuristicTypes = new Set(nodeSignals.map((signal) => signal.componentType));
    if (heuristicTypes.size !== 1) {
      continue;
    }

    const winner = nodeSignals[0];
    results.push({
      nodeId: winner.nodeId,
      componentType: winner.componentType,
      name: winner.name,
      parentNodeId: winner.parentNodeId,
      classificationMethod: winner.classificationMethod,
      ...(winner.componentId ? { componentId: winner.componentId } : {}),
    });
  }

  return results.sort((left, right) => left.nodeId.localeCompare(right.nodeId));
}
