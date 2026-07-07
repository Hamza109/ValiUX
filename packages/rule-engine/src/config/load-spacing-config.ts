import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RULE_SPACING_CONFIG_LOAD_FAILED } from '../types/rule-error.codes';
import type { SpacingRuleConfig, SpacingRuleFailure } from '../types/spacing-rule.types';

const REQUIRED_FIELDS: (keyof SpacingRuleConfig)[] = [
  'version',
  'allowedSpacingScale',
  'maxSpacingDeltaPx',
  'requireSymmetricPadding',
];

function validateConfigShape(config: unknown): config is SpacingRuleConfig {
  if (!config || typeof config !== 'object') {
    return false;
  }

  const record = config as Record<string, unknown>;
  return REQUIRED_FIELDS.every((field) => field in record);
}

export function loadSpacingConfig(version = 'v1'): SpacingRuleConfig | SpacingRuleFailure {
  try {
    const configPath = join(__dirname, '..', 'rule-sets', 'spacing', `${version}.json`);
    const raw = readFileSync(configPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (!validateConfigShape(parsed)) {
      return {
        success: false,
        errorCode: RULE_SPACING_CONFIG_LOAD_FAILED,
        errorMessage: `Spacing rule config ${version} has invalid shape`,
      };
    }

    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown config load error';
    return {
      success: false,
      errorCode: RULE_SPACING_CONFIG_LOAD_FAILED,
      errorMessage: `Failed to load spacing rule config ${version}: ${message}`,
    };
  }
}
