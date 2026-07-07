import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RULE_CONTENT_CONFIG_LOAD_FAILED } from '../types/rule-error.codes';
import type { ContentRuleConfig, ContentRuleFailure } from '../types/content-rule.types';

const REQUIRED_FIELDS: (keyof ContentRuleConfig)[] = [
  'version',
  'minLabelLength',
  'maxHeadingLength',
  'placeholderPatterns',
  'abbreviationAllowlist',
  'headingRoles',
];

function validateConfigShape(config: unknown): config is ContentRuleConfig {
  if (!config || typeof config !== 'object') {
    return false;
  }

  const record = config as Record<string, unknown>;
  return REQUIRED_FIELDS.every((field) => field in record);
}

export function loadContentConfig(version = 'v1'): ContentRuleConfig | ContentRuleFailure {
  try {
    const configPath = join(__dirname, '..', 'rule-sets', 'content', `${version}.json`);
    const raw = readFileSync(configPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (!validateConfigShape(parsed)) {
      return {
        success: false,
        errorCode: RULE_CONTENT_CONFIG_LOAD_FAILED,
        errorMessage: `Content rule config ${version} has invalid shape`,
      };
    }

    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown config load error';
    return {
      success: false,
      errorCode: RULE_CONTENT_CONFIG_LOAD_FAILED,
      errorMessage: `Failed to load content rule config ${version}: ${message}`,
    };
  }
}
