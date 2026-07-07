import type {
  ComponentDefinitionEntry,
  ComponentInstanceEntry,
  DesignHierarchy,
} from '@ux-validator/design-extractor';

import type { ClassifiedComponent, FormGrouping } from '../types/classified-component.types';
import { resolveInstanceDefinitionMatch } from '../resolvers/instance-definition.resolver';
import { isNodeInSubtree } from '../utils/subtree-scope';
import { getAncestorChain, getDescendantNodeIds } from '../utils/hierarchy-lookup';

function countInputFieldsAmongDescendants(
  containerNodeId: string,
  inputFieldIds: Set<string>,
  hierarchy: DesignHierarchy,
): string[] {
  const descendants = getDescendantNodeIds(containerNodeId, hierarchy);
  return descendants.filter((nodeId) => inputFieldIds.has(nodeId));
}

function findSubmitButton(
  containerNodeId: string,
  buttonIds: Set<string>,
  hierarchy: DesignHierarchy,
): string | undefined {
  const descendants = getDescendantNodeIds(containerNodeId, hierarchy);
  return descendants.find((nodeId) => buttonIds.has(nodeId));
}

export function resolveFormGroupings(
  classifiedComponents: ClassifiedComponent[],
  hierarchy: DesignHierarchy,
): FormGrouping[] {
  const inputFields = classifiedComponents.filter(
    (component) => component.componentType === 'input_field',
  );
  const buttons = classifiedComponents.filter(
    (component) => component.componentType === 'button',
  );

  if (inputFields.length < 2) {
    return [];
  }

  const inputFieldIds = new Set(inputFields.map((component) => component.nodeId));
  const buttonIds = new Set(buttons.map((component) => component.nodeId));
  const containerToMembers = new Map<string, Set<string>>();

  for (const inputField of inputFields) {
    const ancestors = getAncestorChain(inputField.nodeId, hierarchy);
    const qualifyingAncestor = ancestors.find((ancestor) => {
      if (ancestor.type !== 'FRAME' && ancestor.type !== 'GROUP') {
        return false;
      }
      const members = countInputFieldsAmongDescendants(
        ancestor.id,
        inputFieldIds,
        hierarchy,
      );
      return members.length >= 2;
    });

    if (!qualifyingAncestor) {
      continue;
    }

    const existing = containerToMembers.get(qualifyingAncestor.id) ?? new Set<string>();
    existing.add(inputField.nodeId);
    containerToMembers.set(qualifyingAncestor.id, existing);
  }

  const groupings: FormGrouping[] = [];

  for (const [containerNodeId, memberIds] of containerToMembers.entries()) {
    if (memberIds.size < 2) {
      continue;
    }

    const containerNode = hierarchy.nodes.find((node) => node.id === containerNodeId);
    const buttonNodeId = findSubmitButton(containerNodeId, buttonIds, hierarchy);

    groupings.push({
      formGroupId: `form:${containerNodeId}`,
      containerNodeId,
      memberNodeIds: Array.from(memberIds).sort(),
      ...(buttonNodeId ? { buttonNodeId } : {}),
      ...(containerNode?.name ? { name: containerNode.name } : {}),
    });
  }

  return groupings.sort((left, right) =>
    left.containerNodeId.localeCompare(right.containerNodeId),
  );
}

export function attachFormGroupIds(
  classifiedComponents: ClassifiedComponent[],
  formGroupings: FormGrouping[],
): ClassifiedComponent[] {
  const memberToGroupId = new Map<string, string>();
  for (const grouping of formGroupings) {
    for (const memberNodeId of grouping.memberNodeIds) {
      memberToGroupId.set(memberNodeId, grouping.formGroupId);
    }
  }

  return classifiedComponents.map((component) => {
    const formGroupId = memberToGroupId.get(component.nodeId);
    if (!formGroupId) {
      return component;
    }
    return { ...component, formGroupId };
  });
}

export function classifyFormContainers(
  classifiedComponents: ClassifiedComponent[],
  hierarchy: DesignHierarchy,
  definitionByComponentId: Map<string, ComponentDefinitionEntry>,
  instances: ComponentInstanceEntry[],
): ClassifiedComponent[] {
  const existingNodeIds = new Set(classifiedComponents.map((component) => component.nodeId));
  const formContainers: ClassifiedComponent[] = [];

  for (const instance of instances) {
    if (existingNodeIds.has(instance.instanceNodeId)) {
      continue;
    }

    if (!isNodeInSubtree(instance.instanceNodeId, hierarchy)) {
      continue;
    }

    const definition = definitionByComponentId.get(instance.componentId);
    const match = resolveInstanceDefinitionMatch(instance, definition);
    if (match?.componentType === 'form') {
      formContainers.push({
        nodeId: match.nodeId,
        componentType: 'form',
        name: match.name,
        parentNodeId: match.parentNodeId,
        classificationMethod: 'instance_match',
        ...(match.componentId ? { componentId: match.componentId } : {}),
      });
      existingNodeIds.add(match.nodeId);
    }
  }

  return [...classifiedComponents, ...formContainers];
}
