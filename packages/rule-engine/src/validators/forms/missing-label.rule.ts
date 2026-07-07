import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { FormRuleConfig } from '../../types/form-rule.types';
import { createFormFinding } from '../../utils/finding-factory';
import { hasAssociatedLabel } from '../../utils/label-heuristic';

const MISSING_LABEL_RULE = 'forms.label.missing';

function isInputField(component: ClassifiedComponent): boolean {
  return component.componentType === 'input_field';
}

export function evaluateMissingLabels(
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

    if (
      hasAssociatedLabel(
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
        ruleId: MISSING_LABEL_RULE,
        ruleSetVersion: config.version,
        severity: 'high',
        title: 'Form input missing label',
        description: `Input "${component.name}" does not have an associated visible label.`,
        reason: 'Inputs without labels are difficult to understand and fail basic form usability patterns.',
        recommendation: 'Add a visible text label associated with the input field.',
        impact: 'Users may not understand the purpose of the field, especially screen reader users.',
        nodeId: component.nodeId,
        name: component.name,
      }),
    );
  }

  return findings;
}
