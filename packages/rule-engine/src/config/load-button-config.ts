import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RULE_BUTTONS_CONFIG_LOAD_FAILED } from '../types/rule-error.codes';
import type { ButtonRuleConfig, ButtonRuleFailure } from '../types/button-rule.types';

const REQUIRED_FIELDS: (keyof ButtonRuleConfig)[] = [
  'version',
  'minButtonWidthPx',
  'minButtonHeightPx',
  'radiusTolerancePx',
  'ctaMinContrastRatio',
  'disabledVariantNames',
  'hoverVariantNames',
];

function validateConfigShape(config: unknown): config is ButtonRuleConfig {
  if (!config || typeof config !== 'object') {
    return false;
  }

  const record = config as Record<string, unknown>;
  return REQUIRED_FIELDS.every((field) => field in record);
}

export function loadButtonConfig(version = 'v1'): ButtonRuleConfig | ButtonRuleFailure {
  try {
    const configPath = join(__dirname, '..', 'rule-sets', 'buttons', `${version}.json`);
    const raw = readFileSync(configPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (!validateConfigShape(parsed)) {
      return {
        success: false,
        errorCode: RULE_BUTTONS_CONFIG_LOAD_FAILED,
        errorMessage: `Button rule config ${version} has invalid shape`,
      };
    }

    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown config load error';
    return {
      success: false,
      errorCode: RULE_BUTTONS_CONFIG_LOAD_FAILED,
      errorMessage: `Failed to load button rule config ${version}: ${message}`,
    };
  }
}
