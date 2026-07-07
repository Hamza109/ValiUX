import { loadTypographyConfig } from '../../config/load-typography-config';
import {
  RULE_TYPOGRAPHY_INVALID,
  RULE_TYPOGRAPHY_MISSING,
  RULE_VALIDATION_FAILED,
} from '../../types/rule-error.codes';
import type { RuleFinding } from '../../types/rule-finding.types';
import type {
  TypographyRuleInput,
  TypographyRuleResult,
} from '../../types/typography-rule.types';
import { inferTextRoles } from '../../utils/role-inference';
import { evaluateConsistency } from './consistency.rule';
import { evaluateFontUsage } from './font-usage.rule';
import { evaluateHierarchy } from './hierarchy.rule';
import { evaluateLineHeight } from './line-height.rule';
import { evaluateMinFontSize } from './min-font-size.rule';

function dedupeFindings(findings: RuleFinding[]): RuleFinding[] {
  const seen = new Set<string>();
  const result: RuleFinding[] = [];

  for (const finding of findings) {
    const key = `${finding.ruleId}:${finding.componentRef.nodeId}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(finding);
  }

  return result;
}

function validateTypographyInput(input: TypographyRuleInput): TypographyRuleResult | null {
  if (!input.typography) {
    return {
      success: false,
      errorCode: RULE_TYPOGRAPHY_MISSING,
      errorMessage: 'Typography dataset is required for typography rule validation',
    };
  }

  if (!input.typography.rootNodeId) {
    return {
      success: false,
      errorCode: RULE_TYPOGRAPHY_INVALID,
      errorMessage: 'Typography dataset must include rootNodeId',
    };
  }

  return null;
}

export function runTypographyRules(input: TypographyRuleInput): TypographyRuleResult {
  try {
    const validationError = validateTypographyInput(input);
    if (validationError) {
      return validationError;
    }

    const { typography, hierarchy } = input;

    if (typography.entries.length === 0) {
      return { success: true, findings: [], ruleSetVersion: 'typography/v1' };
    }

    const configResult = loadTypographyConfig();
    if ('success' in configResult) {
      return configResult;
    }
    const config = configResult;

    const roles = inferTextRoles(typography.entries, hierarchy);

    const allFindings = [
      ...evaluateHierarchy(typography.entries, roles, config),
      ...evaluateConsistency(typography.entries, roles, config),
      ...evaluateMinFontSize(typography.entries, roles, config),
      ...evaluateLineHeight(typography.entries, roles, config),
      ...evaluateFontUsage(typography.entries, roles, config),
    ];

    return {
      success: true,
      findings: dedupeFindings(allFindings),
      ruleSetVersion: config.version,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown typography validation error';
    return {
      success: false,
      errorCode: RULE_VALIDATION_FAILED,
      errorMessage: message,
    };
  }
}
