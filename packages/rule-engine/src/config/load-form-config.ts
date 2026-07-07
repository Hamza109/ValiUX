import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RULE_FORMS_CONFIG_LOAD_FAILED } from '../types/rule-error.codes';
import type { FormRuleConfig, FormRuleFailure } from '../types/form-rule.types';

const REQUIRED_FIELDS: (keyof FormRuleConfig)[] = [
  'version',
  'labelSiblingSearchDepth',
  'placeholderAsLabelForbidden',
  'labelNamePatterns',
  'placeholderNamePatterns',
  'requiredNamePatterns',
  'requiredIndicatorPatterns',
  'errorVariantNames',
  'validationMessagePatterns',
];

function validateConfigShape(config: unknown): config is FormRuleConfig {
  if (!config || typeof config !== 'object') {
    return false;
  }

  const record = config as Record<string, unknown>;
  return REQUIRED_FIELDS.every((field) => field in record);
}

export function loadFormConfig(version = 'v1'): FormRuleConfig | FormRuleFailure {
  try {
    const configPath = join(__dirname, '..', 'rule-sets', 'forms', `${version}.json`);
    const raw = readFileSync(configPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (!validateConfigShape(parsed)) {
      return {
        success: false,
        errorCode: RULE_FORMS_CONFIG_LOAD_FAILED,
        errorMessage: `Form rule config ${version} has invalid shape`,
      };
    }

    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown config load error';
    return {
      success: false,
      errorCode: RULE_FORMS_CONFIG_LOAD_FAILED,
      errorMessage: `Failed to load form rule config ${version}: ${message}`,
    };
  }
}
