import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import type { FormRuleConfig } from '../types/form-rule.types';

function matchesPattern(value: string, patterns: string[]): boolean {
  const normalized = value.toLowerCase();
  return patterns.some((pattern) => normalized.includes(pattern.toLowerCase()));
}

function buildHierarchyIndex(hierarchy?: DesignHierarchy): Map<string, DesignHierarchy['nodes'][number]> {
  const index = new Map<string, DesignHierarchy['nodes'][number]>();
  if (!hierarchy) {
    return index;
  }

  for (const node of hierarchy.nodes) {
    index.set(node.id, node);
  }

  return index;
}

function collectAncestorIds(
  nodeId: string,
  hierarchyIndex: Map<string, DesignHierarchy['nodes'][number]>,
  maxDepth: number,
): string[] {
  const ancestors: string[] = [];
  let current = hierarchyIndex.get(nodeId);

  for (let depth = 0; depth < maxDepth && current?.parentId; depth += 1) {
    const parent = hierarchyIndex.get(current.parentId);
    if (!parent) {
      break;
    }
    ancestors.push(parent.id);
    current = parent;
  }

  return ancestors;
}

function siblingNodeNames(
  inputNodeId: string,
  hierarchyIndex: Map<string, DesignHierarchy['nodes'][number]>,
): string[] {
  const inputNode = hierarchyIndex.get(inputNodeId);
  if (!inputNode?.parentId) {
    return [];
  }

  const parent = hierarchyIndex.get(inputNode.parentId);
  if (!parent) {
    return [];
  }

  return parent.childIds
    .filter((childId) => childId !== inputNodeId)
    .map((childId) => hierarchyIndex.get(childId)?.name ?? '')
    .filter(Boolean);
}

function typographyLabelNames(
  inputNodeId: string,
  parentNodeId: string | null,
  typography: TypographyDataset | undefined,
  config: FormRuleConfig,
): string[] {
  if (!typography || !parentNodeId) {
    return [];
  }

  return typography.entries
    .filter((entry) => entry.parentNodeId === parentNodeId && entry.nodeId !== inputNodeId)
    .map((entry) => entry.name)
    .filter((name) => matchesPattern(name, config.labelNamePatterns));
}

export function hasAssociatedLabel(
  inputNodeId: string,
  inputName: string,
  parentNodeId: string | null,
  hierarchy: DesignHierarchy | undefined,
  typography: TypographyDataset | undefined,
  config: FormRuleConfig,
): boolean {
  if (matchesPattern(inputName, config.labelNamePatterns)) {
    return true;
  }

  const hierarchyIndex = buildHierarchyIndex(hierarchy);
  const siblingNames = siblingNodeNames(inputNodeId, hierarchyIndex);
  if (siblingNames.some((name) => matchesPattern(name, config.labelNamePatterns))) {
    return true;
  }

  const ancestorIds = collectAncestorIds(inputNodeId, hierarchyIndex, config.labelSiblingSearchDepth);
  for (const ancestorId of ancestorIds) {
    const ancestor = hierarchyIndex.get(ancestorId);
    if (!ancestor) {
      continue;
    }

    const cousinNames = ancestor.childIds
      .map((childId) => hierarchyIndex.get(childId)?.name ?? '')
      .filter((name) => matchesPattern(name, config.labelNamePatterns));

    if (cousinNames.length > 0) {
      return true;
    }
  }

  return typographyLabelNames(inputNodeId, parentNodeId, typography, config).length > 0;
}

export function hasRequiredIndicator(
  inputNodeId: string,
  inputName: string,
  parentNodeId: string | null,
  hierarchy: DesignHierarchy | undefined,
  typography: TypographyDataset | undefined,
  config: FormRuleConfig,
): boolean {
  const nonAsteriskPatterns = config.requiredIndicatorPatterns.filter((pattern) => pattern !== '*');

  if (matchesPattern(inputName, nonAsteriskPatterns)) {
    return true;
  }

  const hierarchyIndex = buildHierarchyIndex(hierarchy);
  const siblingNames = siblingNodeNames(inputNodeId, hierarchyIndex);
  if (siblingNames.some((name) => matchesPattern(name, config.requiredIndicatorPatterns))) {
    return true;
  }

  if (!typography || !parentNodeId) {
    return false;
  }

  return typography.entries
    .filter((entry) => entry.parentNodeId === parentNodeId && entry.nodeId !== inputNodeId)
    .some((entry) => matchesPattern(entry.name, config.requiredIndicatorPatterns));
}

export function formHasValidationMessaging(
  memberNodeIds: string[],
  containerNodeId: string,
  hierarchy: DesignHierarchy | undefined,
  typography: TypographyDataset | undefined,
  config: FormRuleConfig,
): boolean {
  const hierarchyIndex = buildHierarchyIndex(hierarchy);
  const container = hierarchyIndex.get(containerNodeId);
  const scopedNodeIds = new Set([containerNodeId, ...memberNodeIds]);

  if (container) {
    const childNames = container.childIds
      .filter((childId) => !memberNodeIds.includes(childId))
      .map((childId) => hierarchyIndex.get(childId)?.name ?? '');

    if (childNames.some((name) => matchesPattern(name, config.validationMessagePatterns))) {
      return true;
    }
  }

  if (typography) {
    return typography.entries
      .filter((entry) => scopedNodeIds.has(entry.parentNodeId ?? ''))
      .some((entry) => matchesPattern(entry.name, config.validationMessagePatterns));
  }

  return false;
}
