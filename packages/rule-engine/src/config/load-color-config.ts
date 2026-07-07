import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RULE_COLOR_CONFIG_LOAD_FAILED } from '../types/rule-error.codes';
import type { ColorRuleConfig, ColorRuleFailure } from '../types/color-rule.types';

const REQUIRED_FIELDS: (keyof ColorRuleConfig)[] = [
  'version',
  'wcagAaNormalTextRatio',
  'wcagAaLargeTextRatio',
  'primaryPalette',
  'secondaryPalette',
  'consistencyHexTolerance',
  'maxPrimaryUsagePercent',
  'minPrimaryUsagePercent',
];

function validateConfigShape(config: unknown): config is ColorRuleConfig {
  if (!config || typeof config !== 'object') {
    return false;
  }

  const record = config as Record<string, unknown>;
  return REQUIRED_FIELDS.every((field) => field in record);
}

export function loadColorConfig(version = 'v1'): ColorRuleConfig | ColorRuleFailure {
  try {
    const configPath = join(__dirname, '..', 'rule-sets', 'color', `${version}.json`);
    const raw = readFileSync(configPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (!validateConfigShape(parsed)) {
      return {
        success: false,
        errorCode: RULE_COLOR_CONFIG_LOAD_FAILED,
        errorMessage: `Color rule config ${version} has invalid shape`,
      };
    }

    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown config load error';
    return {
      success: false,
      errorCode: RULE_COLOR_CONFIG_LOAD_FAILED,
      errorMessage: `Failed to load color rule config ${version}: ${message}`,
    };
  }
}
