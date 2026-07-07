import type { LayoutDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { NavigationRuleConfig } from '../../types/navigation-rule.types';
import { createNavigationFinding } from '../../utils/finding-factory';
import type { NavItemGroup } from '../../utils/nav-item-collect';
import { getNavItemName } from '../../utils/nav-item-collect';

const BELOW_MINIMUM_RULE = 'navigation.touch_target.below_minimum';

export function evaluateNavigationTouchTargets(
  groups: NavItemGroup[],
  layout: LayoutDataset | undefined,
  hierarchy: import('@ux-validator/design-extractor').DesignHierarchy | undefined,
  config: NavigationRuleConfig,
): RuleFinding[] {
  if (!layout) {
    return [];
  }

  const layoutIndex = new Map(layout.entries.map((entry) => [entry.nodeId, entry]));
  const findings: RuleFinding[] = [];
  const minimum = config.minTouchTargetPx;

  for (const group of groups) {
    for (const nodeId of group.itemNodeIds) {
      const dimensions = layoutIndex.get(nodeId);
      if (!dimensions) {
        continue;
      }

      if (dimensions.width >= minimum && dimensions.height >= minimum) {
        continue;
      }

      findings.push(
        createNavigationFinding({
          ruleId: BELOW_MINIMUM_RULE,
          ruleSetVersion: config.version,
          severity: 'high',
          title: 'Navigation touch target below minimum',
          description: `Nav item measures ${dimensions.width}×${dimensions.height}px, below the ${minimum}×${minimum}px navigation minimum.`,
          reason: 'Small navigation targets are difficult to tap accurately.',
          recommendation: `Increase the navigation item area to at least ${minimum}×${minimum}px.`,
          impact: 'Users on touch devices may struggle to activate navigation items.',
          nodeId,
          name: getNavItemName(nodeId, hierarchy),
        }),
      );
    }
  }

  return findings;
}
