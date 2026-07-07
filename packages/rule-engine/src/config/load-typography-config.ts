import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RULE_CONFIG_LOAD_FAILED } from '../types/rule-error.codes';
import type { TypographyRuleConfig } from '../types/typography-rule.types';
import type { TypographyRuleFailure } from '../types/typography-rule.types';

const REQUIRED_FIELDS: (keyof TypographyRuleConfig)[] = [
  'version',
  'minimumBodyFontSizePx',
  'minimumCaptionFontSizePx',
  'minimumLineHeightRatio',
  'maxFontFamiliesPerRoleGroup',
  'hierarchyMinSizeSteps',
  'displayFontFamilies',
];

function validateConfigShape(config: unknown): config is TypographyRuleConfig {
  if (!config || typeof config !== 'object') {
    return false;
  }

  const record = config as Record<string, unknown>;
  return REQUIRED_FIELDS.every((field) => field in record);
}

export function loadTypographyConfig(
  version = 'v1',
): TypographyRuleConfig | TypographyRuleFailure {
  try {
    const configPath = join(__dirname, '..', 'rule-sets', 'typography', `${version}.json`);
    const raw = readFileSync(configPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (!validateConfigShape(parsed)) {
      return {
        success: false,
        errorCode: RULE_CONFIG_LOAD_FAILED,
        errorMessage: `Typography rule config ${version} has invalid shape`,
      };
    }

    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown config load error';
    return {
      success: false,
      errorCode: RULE_CONFIG_LOAD_FAILED,
      errorMessage: `Failed to load typography rule config ${version}: ${message}`,
    };
  }
}
