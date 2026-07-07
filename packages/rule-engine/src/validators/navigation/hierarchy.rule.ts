import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { NavigationClassifiedComponent } from '@ux-validator/component-classifier';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { NavigationRuleConfig } from '../../types/navigation-rule.types';
import { createNavigationFinding } from '../../utils/finding-factory';
import type { NavItemGroup } from '../../utils/nav-item-collect';

const TOO_DEEP_RULE = 'navigation.hierarchy.too_deep';
const MISSING_PARENT_RULE = 'navigation.hierarchy.missing_parent';

function buildHierarchyIndex(hierarchy: DesignHierarchy) {
  return new Map(hierarchy.nodes.map((node) => [node.id, node]));
}

function maxDescendantDepth(
  nodeId: string,
  hierarchyIndex: Map<string, DesignHierarchy['nodes'][number]>,
  currentDepth: number,
): number {
  const node = hierarchyIndex.get(nodeId);
  if (!node || node.childIds.length === 0) {
    return currentDepth;
  }

  return Math.max(
    ...node.childIds.map((childId) =>
      maxDescendantDepth(childId, hierarchyIndex, currentDepth + 1),
    ),
  );
}

export function evaluateNavigationHierarchy(
  groups: NavItemGroup[],
  navigationComponents: NavigationClassifiedComponent[],
  hierarchy: DesignHierarchy | undefined,
  config: NavigationRuleConfig,
): RuleFinding[] {
  if (!hierarchy) {
    return [];
  }

  const hierarchyIndex = buildHierarchyIndex(hierarchy);
  const containerIds = new Set(navigationComponents.map((component) => component.nodeId));
  const findings: RuleFinding[] = [];

  for (const group of groups) {
    if (group.containerType === 'menu') {
      const depth = maxDescendantDepth(group.containerNodeId, hierarchyIndex, 0);
      if (depth > config.maxMenuDepth) {
        findings.push(
          createNavigationFinding({
            ruleId: TOO_DEEP_RULE,
            ruleSetVersion: config.version,
            severity: 'medium',
            title: 'Menu hierarchy too deep',
            description: `Menu "${group.containerName}" nesting depth is ${depth}, exceeding the maximum of ${config.maxMenuDepth}.`,
            reason: 'Deep menu hierarchies are harder to scan and navigate.',
            recommendation: 'Flatten menu structure or group items into fewer levels.',
            impact: 'Users may lose context when browsing deeply nested menus.',
            nodeId: group.containerNodeId,
            name: group.containerName,
          }),
        );
      }
    }

    for (const itemNodeId of group.itemNodeIds) {
      const itemNode = hierarchyIndex.get(itemNodeId);
      if (!itemNode) {
        continue;
      }

      if (itemNode.parentId !== group.containerNodeId) {
        findings.push(
          createNavigationFinding({
            ruleId: MISSING_PARENT_RULE,
            ruleSetVersion: config.version,
            severity: 'low',
            title: 'Navigation item missing expected parent',
            description: `Nav item "${itemNode.name}" is not a direct child of "${group.containerName}" in the hierarchy.`,
            reason: 'Detached navigation items break predictable menu structure.',
            recommendation: 'Nest navigation items under their navigation container in the layer tree.',
            impact: 'Navigation structure may be harder to maintain and validate.',
            nodeId: itemNodeId,
            name: itemNode.name,
          }),
        );
      }
    }
  }

  for (const node of hierarchy.nodes) {
    if (containerIds.has(node.id)) {
      continue;
    }

    const normalizedName = node.name.toLowerCase();
    if (!normalizedName.includes('nav') && !normalizedName.includes('menu item')) {
      continue;
    }

    const parent = node.parentId ? hierarchyIndex.get(node.parentId) : undefined;
    if (!parent || containerIds.has(parent.id)) {
      continue;
    }

    findings.push(
      createNavigationFinding({
        ruleId: MISSING_PARENT_RULE,
        ruleSetVersion: config.version,
        severity: 'low',
        title: 'Orphan navigation item detected',
        description: `Nav-like node "${node.name}" is not nested under a classified navigation container.`,
        reason: 'Orphan navigation nodes may not be included in navigation rule evaluation.',
        recommendation: 'Group orphan navigation items under a nav_bar, menu, or tab container.',
        impact: 'Navigation consistency and active-state rules may miss detached items.',
        nodeId: node.id,
        name: node.name,
      }),
    );
  }

  return findings;
}
