import type { VariablesComponentsDataset } from '@ux-validator/design-extractor';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { NavigationRuleConfig } from '../types/navigation-rule.types';
import { getNavItemName } from './nav-item-collect';
import { hasVariantInSet } from './variant-detect';

function nameMatchesActive(name: string, variantNames: string[]): boolean {
  const normalized = name.toLowerCase();
  return variantNames.some((variant) => {
    const token = variant.toLowerCase();
    if (token === 'active') {
      return /\bactive\b/.test(normalized) && !normalized.includes('inactive');
    }

    return normalized.includes(token);
  });
}

export function hasActiveStateSignal(
  itemNodeId: string,
  hierarchy: DesignHierarchy | undefined,
  variablesComponents: VariablesComponentsDataset | undefined,
  componentId: string | undefined,
  config: NavigationRuleConfig,
): boolean {
  const itemName = getNavItemName(itemNodeId, hierarchy) ?? '';
  if (nameMatchesActive(itemName, config.activeStateVariantNames)) {
    return true;
  }

  if (componentId && hasVariantInSet(componentId, variablesComponents, config.activeStateVariantNames)) {
    return true;
  }

  return false;
}

export function countActiveStateSignals(
  itemNodeIds: string[],
  hierarchy: DesignHierarchy | undefined,
  variablesComponents: VariablesComponentsDataset | undefined,
  config: NavigationRuleConfig,
): number {
  return itemNodeIds.filter((nodeId) =>
    hasActiveStateSignal(nodeId, hierarchy, variablesComponents, undefined, config),
  ).length;
}
