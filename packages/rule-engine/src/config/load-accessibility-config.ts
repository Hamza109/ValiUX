import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RULE_ACCESSIBILITY_CONFIG_LOAD_FAILED } from '../types/rule-error.codes';
import type {
  AccessibilityRuleConfig,
  AccessibilityRuleFailure,
} from '../types/accessibility-rule.types';

const REQUIRED_FIELDS: (keyof AccessibilityRuleConfig)[] = [
  'version',
  'wcagAaNormalTextRatio',
  'minTouchTargetPx',
  'minBodyTextSizePx',
  'excludedTypographyRoles',
];

function validateConfigShape(config: unknown): config is AccessibilityRuleConfig {
  if (!config || typeof config !== 'object') {
    return false;
  }

  const record = config as Record<string, unknown>;
  return REQUIRED_FIELDS.every((field) => field in record);
}

export function loadAccessibilityConfig(
  version = 'v1',
): AccessibilityRuleConfig | AccessibilityRuleFailure {
  try {
    const configPath = join(__dirname, '..', 'rule-sets', 'accessibility', `${version}.json`);
    const raw = readFileSync(configPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (!validateConfigShape(parsed)) {
      return {
        success: false,
        errorCode: RULE_ACCESSIBILITY_CONFIG_LOAD_FAILED,
        errorMessage: `Accessibility rule config ${version} has invalid shape`,
      };
    }

    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown config load error';
    return {
      success: false,
      errorCode: RULE_ACCESSIBILITY_CONFIG_LOAD_FAILED,
      errorMessage: `Failed to load accessibility rule config ${version}: ${message}`,
    };
  }
}
