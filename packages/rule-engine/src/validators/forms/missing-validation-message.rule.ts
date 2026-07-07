import type { FormGrouping } from '@ux-validator/component-classifier';
import type { DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { FormRuleConfig } from '../../types/form-rule.types';
import { createFormFinding } from '../../utils/finding-factory';
import { formHasValidationMessaging } from '../../utils/label-heuristic';

const MISSING_VALIDATION_MESSAGE_RULE = 'forms.validation_message.missing';

export function evaluateMissingValidationMessages(
  formGroupings: FormGrouping[],
  hierarchy: DesignHierarchy | undefined,
  typography: TypographyDataset | undefined,
  config: FormRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const grouping of formGroupings) {
    const inputMembers = grouping.memberNodeIds;
    if (inputMembers.length < 2) {
      continue;
    }

    if (
      formHasValidationMessaging(
        inputMembers,
        grouping.containerNodeId,
        hierarchy,
        typography,
        config,
      )
    ) {
      continue;
    }

    findings.push(
      createFormFinding({
        ruleId: MISSING_VALIDATION_MESSAGE_RULE,
        ruleSetVersion: config.version,
        severity: 'low',
        title: 'Form missing validation messaging',
        description: `Form "${grouping.name ?? grouping.formGroupId}" lacks helper or validation messaging patterns.`,
        reason: 'Multi-field forms should communicate validation guidance or error messaging.',
        recommendation: 'Add helper text or validation message nodes associated with the form.',
        impact: 'Users may not understand validation requirements until after submission.',
        nodeId: grouping.containerNodeId,
        name: grouping.name ?? grouping.formGroupId,
      }),
    );
  }

  return findings;
}
