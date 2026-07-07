import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RULE_CONSISTENCY_CONFIG_LOAD_FAILED } from '../types/rule-error.codes';
import type {
  ConsistencyRuleConfig,
  ConsistencyRuleFailure,
} from '../types/consistency-rule.types';

const REQUIRED_FIELDS: (keyof ConsistencyRuleConfig)[] = [
  'version',
  'minInstancesForComparison',
  'typographySizeTolerancePx',
  'typographyWeightTolerance',
  'colorHexTolerance',
  'spacingTolerancePx',
  'dimensionTolerancePx',
  'radiusTolerancePx',
  'variantOverrideTypes',
];

function validateConfigShape(config: unknown): config is ConsistencyRuleConfig {
  if (!config || typeof config !== 'object') {
    return false;
  }

  const record = config as Record<string, unknown>;
  return REQUIRED_FIELDS.every((field) => field in record);
}

export function loadConsistencyConfig(
  version = 'v1',
): ConsistencyRuleConfig | ConsistencyRuleFailure {
  try {
    const configPath = join(__dirname, '..', 'rule-sets', 'consistency', `${version}.json`);
    const raw = readFileSync(configPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (!validateConfigShape(parsed)) {
      return {
        success: false,
        errorCode: RULE_CONSISTENCY_CONFIG_LOAD_FAILED,
        errorMessage: `Consistency rule config ${version} has invalid shape`,
      };
    }

    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown config load error';
    return {
      success: false,
      errorCode: RULE_CONSISTENCY_CONFIG_LOAD_FAILED,
      errorMessage: `Failed to load consistency rule config ${version}: ${message}`,
    };
  }
}
