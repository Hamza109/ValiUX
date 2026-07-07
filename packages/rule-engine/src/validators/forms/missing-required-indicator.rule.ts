import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { FormRuleConfig } from '../../types/form-rule.types';
import { createFormFinding } from '../../utils/finding-factory';
import { hasRequiredIndicator } from '../../utils/label-heuristic';

const MISSING_REQUIRED_RULE = 'forms.required_indicator.missing';

function matchesPattern(value: string, patterns: string[]): boolean {
  const normalized = value.toLowerCase();
  return patterns.some((pattern) => normalized.includes(pattern.toLowerCase()));
}

function isLikelyRequiredField(name: string, config: FormRuleConfig): boolean {
  if (name.trim().endsWith('*')) {
    return true;
  }

  const normalized = name.toLowerCase();
  return config.requiredNamePatterns
    .filter((pattern) => pattern !== '*')
    .some((pattern) => normalized.includes(pattern.toLowerCase()));
}

function isInputField(component: ClassifiedComponent): boolean {
  return component.componentType === 'input_field';
}

export function evaluateMissingRequiredIndicators(
  components: ClassifiedComponent[],
  hierarchy: DesignHierarchy | undefined,
  typography: TypographyDataset | undefined,
  config: FormRuleConfig,
  submitButtonNodeIds: Set<string>,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const component of components) {
    if (!isInputField(component) || submitButtonNodeIds.has(component.nodeId)) {
      continue;
    }

    if (!isLikelyRequiredField(component.name, config)) {
      continue;
    }

    if (
      hasRequiredIndicator(
        component.nodeId,
        component.name,
        component.parentNodeId,
        hierarchy,
        typography,
        config,
      )
    ) {
      continue;
    }

    findings.push(
      createFormFinding({
        ruleId: MISSING_REQUIRED_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Required field missing indicator',
        description: `Input "${component.name}" appears required but lacks a visible required indicator.`,
        reason: 'Required fields should communicate their mandatory status clearly.',
        recommendation: 'Add an asterisk, "(required)" text, or another visible required indicator.',
        impact: 'Users may submit incomplete forms or miss mandatory fields.',
        nodeId: component.nodeId,
        name: component.name,
      }),
    );
  }

  return findings;
}
