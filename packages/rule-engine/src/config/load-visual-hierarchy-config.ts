import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RULE_VISUAL_HIERARCHY_CONFIG_LOAD_FAILED } from '../types/rule-error.codes';
import type {
  VisualHierarchyRuleConfig,
  VisualHierarchyRuleFailure,
} from '../types/visual-hierarchy-rule.types';

const REQUIRED_FIELDS: (keyof VisualHierarchyRuleConfig)[] = [
  'version',
  'minHeadingBodySizeRatio',
  'minCtaSizeDeltaPx',
  'groupMinChildCount',
  'indentTolerancePx',
  'excludedTypographyRoles',
];

function validateConfigShape(config: unknown): config is VisualHierarchyRuleConfig {
  if (!config || typeof config !== 'object') {
    return false;
  }

  const record = config as Record<string, unknown>;
  return REQUIRED_FIELDS.every((field) => field in record);
}

export function loadVisualHierarchyConfig(
  version = 'v1',
): VisualHierarchyRuleConfig | VisualHierarchyRuleFailure {
  try {
    const configPath = join(__dirname, '..', 'rule-sets', 'visual-hierarchy', `${version}.json`);
    const raw = readFileSync(configPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (!validateConfigShape(parsed)) {
      return {
        success: false,
        errorCode: RULE_VISUAL_HIERARCHY_CONFIG_LOAD_FAILED,
        errorMessage: `Visual hierarchy rule config ${version} has invalid shape`,
      };
    }

    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown config load error';
    return {
      success: false,
      errorCode: RULE_VISUAL_HIERARCHY_CONFIG_LOAD_FAILED,
      errorMessage: `Failed to load visual hierarchy rule config ${version}: ${message}`,
    };
  }
}
