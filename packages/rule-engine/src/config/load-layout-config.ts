import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RULE_LAYOUT_CONFIG_LOAD_FAILED } from '../types/rule-error.codes';
import type { LayoutRuleConfig, LayoutRuleFailure } from '../types/layout-rule.types';

const REQUIRED_FIELDS: (keyof LayoutRuleConfig)[] = [
  'version',
  'alignmentTolerancePx',
  'gridStepPx',
  'minWhitespaceGapPx',
  'maxWhitespaceGapPx',
];

function validateConfigShape(config: unknown): config is LayoutRuleConfig {
  if (!config || typeof config !== 'object') {
    return false;
  }

  const record = config as Record<string, unknown>;
  return REQUIRED_FIELDS.every((field) => field in record);
}

export function loadLayoutConfig(version = 'v1'): LayoutRuleConfig | LayoutRuleFailure {
  try {
    const configPath = join(__dirname, '..', 'rule-sets', 'layout', `${version}.json`);
    const raw = readFileSync(configPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (!validateConfigShape(parsed)) {
      return {
        success: false,
        errorCode: RULE_LAYOUT_CONFIG_LOAD_FAILED,
        errorMessage: `Layout rule config ${version} has invalid shape`,
      };
    }

    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown config load error';
    return {
      success: false,
      errorCode: RULE_LAYOUT_CONFIG_LOAD_FAILED,
      errorMessage: `Failed to load layout rule config ${version}: ${message}`,
    };
  }
}
