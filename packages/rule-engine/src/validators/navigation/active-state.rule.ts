import type { DesignHierarchy, VariablesComponentsDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { NavigationRuleConfig } from '../../types/navigation-rule.types';
import { countActiveStateSignals } from '../../utils/active-state-detect';
import { createNavigationFinding } from '../../utils/finding-factory';
import type { NavItemGroup } from '../../utils/nav-item-collect';

const MISSING_ACTIVE_RULE = 'navigation.active_state.missing';
const AMBIGUOUS_ACTIVE_RULE = 'navigation.active_state.ambiguous';

export function evaluateActiveState(
  groups: NavItemGroup[],
  hierarchy: DesignHierarchy | undefined,
  variablesComponents: VariablesComponentsDataset | undefined,
  config: NavigationRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const group of groups) {
    if (group.itemNodeIds.length < 2) {
      continue;
    }

    const activeCount = countActiveStateSignals(
      group.itemNodeIds,
      hierarchy,
      variablesComponents,
      config,
    );

    if (activeCount === 0) {
      findings.push(
        createNavigationFinding({
          ruleId: MISSING_ACTIVE_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Navigation missing active state',
          description: `Navigation container "${group.containerName}" has no item with an active-state signal.`,
          reason: 'Users need a visible indicator of the current navigation selection.',
          recommendation: 'Apply active, selected, or current styling to exactly one nav item.',
          impact: 'Users may be unsure which section or page is currently selected.',
          nodeId: group.containerNodeId,
          name: group.containerName,
        }),
      );
      continue;
    }

    if (activeCount > 1) {
      findings.push(
        createNavigationFinding({
          ruleId: AMBIGUOUS_ACTIVE_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Ambiguous navigation active state',
          description: `Navigation container "${group.containerName}" has ${activeCount} items with active-state signals.`,
          reason: 'Multiple active navigation items create conflicting wayfinding signals.',
          recommendation: 'Ensure only one navigation item appears active at a time.',
          impact: 'Users may be confused about their current location in the product.',
          nodeId: group.containerNodeId,
          name: group.containerName,
        }),
      );
    }
  }

  return findings;
}
