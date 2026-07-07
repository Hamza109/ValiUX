import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type {
  ComponentInstanceEntry,
  VariableBindingEntry,
} from '@ux-validator/design-extractor';

export interface InstanceBindingContext {
  nodeId: string;
  componentType?: ClassifiedComponent['componentType'];
  componentId?: string;
  bindings: VariableBindingEntry[];
}

export function resolvedValueKey(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  return String(value);
}

export function joinBindingsToInstances(
  bindings: VariableBindingEntry[],
  instances: ComponentInstanceEntry[],
  classifiedByNodeId: Map<string, ClassifiedComponent>,
): InstanceBindingContext[] {
  const bindingsByNode = new Map<string, VariableBindingEntry[]>();

  for (const binding of bindings) {
    const existing = bindingsByNode.get(binding.nodeId) ?? [];
    existing.push(binding);
    bindingsByNode.set(binding.nodeId, existing);
  }

  const contexts: InstanceBindingContext[] = [];

  for (const instance of instances) {
    const classified = classifiedByNodeId.get(instance.instanceNodeId);
    contexts.push({
      nodeId: instance.instanceNodeId,
      componentType: classified?.componentType,
      componentId: instance.componentId,
      bindings: bindingsByNode.get(instance.instanceNodeId) ?? [],
    });
  }

  for (const [nodeId, nodeBindings] of bindingsByNode.entries()) {
    if (contexts.some((context) => context.nodeId === nodeId)) {
      continue;
    }

    const classified = classifiedByNodeId.get(nodeId);
    contexts.push({
      nodeId,
      componentType: classified?.componentType,
      componentId: classified?.componentId,
      bindings: nodeBindings,
    });
  }

  return contexts;
}

export function groupInstancesByComponentId(
  instances: ComponentInstanceEntry[],
): Map<string, ComponentInstanceEntry[]> {
  const groups = new Map<string, ComponentInstanceEntry[]>();

  for (const instance of instances) {
    const existing = groups.get(instance.componentId) ?? [];
    existing.push(instance);
    groups.set(instance.componentId, existing);
  }

  return groups;
}
