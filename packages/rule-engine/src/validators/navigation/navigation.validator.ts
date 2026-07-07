import { loadNavigationConfig } from '../../config/load-navigation-config';
import { RULE_NAVIGATION_INVALID } from '../../types/rule-error.codes';
import type { NavigationRuleInput, NavigationRuleResult } from '../../types/navigation-rule.types';
import { collectNavItemGroups } from '../../utils/nav-item-collect';
import { evaluateActiveState } from './active-state.rule';
import { evaluateNavigationConsistency } from './consistency.rule';
import { evaluateNavigationHierarchy } from './hierarchy.rule';
import { evaluateNavigationTouchTargets } from './touch-target.rule';

const NAV_RULE_TYPES = new Set(['nav_bar', 'menu', 'tab']);

function hasNavigationTargets(classification: NavigationRuleInput['classification']): boolean {
  return Boolean(
    classification?.navigation.classifiedComponents.some((component) =>
      NAV_RULE_TYPES.has(component.componentType),
    ),
  );
}

export function runNavigationRules(input: NavigationRuleInput): NavigationRuleResult {
  if (!input.classification || !hasNavigationTargets(input.classification)) {
    return { success: true, findings: [], ruleSetVersion: 'navigation/v1' };
  }

  const configResult = loadNavigationConfig();
  if ('success' in configResult) {
    return configResult;
  }
  const config = configResult;

  if (
    config.minTouchTargetPx <= 0 ||
    config.maxMenuDepth <= 0 ||
    config.spacingTolerancePx < 0 ||
    config.styleTolerancePx < 0
  ) {
    return {
      success: false,
      errorCode: RULE_NAVIGATION_INVALID,
      errorMessage: 'Navigation rule config contains invalid threshold values',
    };
  }

  const navigationComponents = input.classification.navigation.classifiedComponents;
  const groups = collectNavItemGroups(navigationComponents, input.hierarchy);

  const findings = [
    ...evaluateNavigationConsistency(
      groups,
      input.typography,
      input.layout,
      input.hierarchy,
      config,
    ),
    ...evaluateActiveState(groups, input.hierarchy, input.variablesComponents, config),
    ...evaluateNavigationTouchTargets(groups, input.layout, input.hierarchy, config),
    ...evaluateNavigationHierarchy(groups, navigationComponents, input.hierarchy, config),
  ];

  return {
    success: true,
    findings,
    ruleSetVersion: config.version,
  };
}
