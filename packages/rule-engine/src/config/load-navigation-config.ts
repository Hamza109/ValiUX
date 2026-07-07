import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RULE_NAVIGATION_CONFIG_LOAD_FAILED } from '../types/rule-error.codes';
import type {
  NavigationRuleConfig,
  NavigationRuleFailure,
} from '../types/navigation-rule.types';

const REQUIRED_FIELDS: (keyof NavigationRuleConfig)[] = [
  'version',
  'minTouchTargetPx',
  'maxMenuDepth',
  'spacingTolerancePx',
  'styleTolerancePx',
  'activeStateVariantNames',
];

function validateConfigShape(config: unknown): config is NavigationRuleConfig {
  if (!config || typeof config !== 'object') {
    return false;
  }

  const record = config as Record<string, unknown>;
  return REQUIRED_FIELDS.every((field) => field in record);
}

export function loadNavigationConfig(
  version = 'v1',
): NavigationRuleConfig | NavigationRuleFailure {
  try {
    const configPath = join(__dirname, '..', 'rule-sets', 'navigation', `${version}.json`);
    const raw = readFileSync(configPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (!validateConfigShape(parsed)) {
      return {
        success: false,
        errorCode: RULE_NAVIGATION_CONFIG_LOAD_FAILED,
        errorMessage: `Navigation rule config ${version} has invalid shape`,
      };
    }

    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown config load error';
    return {
      success: false,
      errorCode: RULE_NAVIGATION_CONFIG_LOAD_FAILED,
      errorMessage: `Failed to load navigation rule config ${version}: ${message}`,
    };
  }
}
