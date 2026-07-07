import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { FormRuleConfig } from '../../types/form-rule.types';
import { createFormFinding } from '../../utils/finding-factory';
import { hasAssociatedLabel } from '../../utils/label-heuristic';
import { isImproperPlaceholderUsage } from '../../utils/placeholder-heuristic';

const IMPROPER_PLACEHOLDER_RULE = 'forms.placeholder.as_label';

function isInputField(component: ClassifiedComponent): boolean {
  return component.componentType === 'input_field';
}

export function evaluateImproperPlaceholders(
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

    const hasLabel = hasAssociatedLabel(
      component.nodeId,
      component.name,
      component.parentNodeId,
      hierarchy,
      typography,
      config,
    );

    if (
      !isImproperPlaceholderUsage(
        component.nodeId,
        component.name,
        hasLabel,
        typography,
        config,
      )
    ) {
      continue;
    }

    findings.push(
      createFormFinding({
        ruleId: IMPROPER_PLACEHOLDER_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Improper placeholder usage',
        description: `Input "${component.name}" uses placeholder text alongside a label, which can reduce clarity.`,
        reason: 'Placeholder text should not replace or duplicate label content in form fields.',
        recommendation: 'Remove redundant placeholder text or rely on the visible label alone.',
        impact: 'Users may confuse placeholder hints with entered values or labels.',
        nodeId: component.nodeId,
        name: component.name,
      }),
    );
  }

  return findings;
}
