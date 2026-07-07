import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { ColorDataset, TypographyDataset } from '@ux-validator/design-extractor';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { HeuristicRuleConfig } from '../../types/heuristic-rule.types';
import { isCancelLabel, isDestructiveLabel } from '../../utils/destructive-detect';
import { createHeuristicFinding } from '../../utils/finding-factory';
import { hasWarningVisualTreatment } from '../../utils/heuristic-emphasis-detect';
import { getVisibleLabelText } from '../../utils/label-associate';
import {
  collectAllClassifiedComponents,
  groupComponentsBySection,
} from '../../utils/section-group';

const DESTRUCTIVE_UNMARKED_RULE = 'heuristics.error_prevention.destructive_unmarked';
const NO_CANCEL_PATH_RULE = 'heuristics.error_prevention.no_cancel_path';

function buttonLabel(
  component: ClassifiedComponent,
  hierarchy: DesignHierarchy | undefined,
  typography: TypographyDataset | undefined,
): string {
  return (
    getVisibleLabelText(component.nodeId, hierarchy, typography) ??
    component.name
  );
}

export function evaluateErrorPrevention(
  classification: import('@ux-validator/component-classifier').ComponentClassificationDataset,
  colors: ColorDataset | undefined,
  typography: TypographyDataset | undefined,
  hierarchy: DesignHierarchy | undefined,
  config: HeuristicRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];
  const buttons = collectAllClassifiedComponents(classification).filter(
    (component) => component.componentType === 'button',
  );

  for (const button of buttons) {
    const label = buttonLabel(button, hierarchy, typography);
    if (!isDestructiveLabel(label, config.destructiveLabelPatterns)) {
      continue;
    }

    if (!hasWarningVisualTreatment(button.nodeId, button.name, colors, config)) {
      findings.push(
        createHeuristicFinding({
          ruleId: DESTRUCTIVE_UNMARKED_RULE,
          ruleSetVersion: config.version,
          severity: 'high',
          title: 'Destructive action lacks warning treatment',
          description: `Button "${label}" appears destructive but does not use warning or error visual styling.`,
          reason: 'Destructive actions should be visually distinct to prevent accidental activation.',
          recommendation: 'Apply error or warning color treatment to destructive buttons.',
          impact: 'Users may trigger irreversible actions without recognizing the risk.',
          nodeId: button.nodeId,
          name: button.name,
        }),
      );
    }
  }

  for (const section of groupComponentsBySection(buttons, hierarchy)) {
    const destructiveButtons = section.components.filter((component) =>
      isDestructiveLabel(buttonLabel(component, hierarchy, typography), config.destructiveLabelPatterns),
    );

    if (destructiveButtons.length === 0) {
      continue;
    }

    const hasCancel = section.components.some((component) =>
      isCancelLabel(buttonLabel(component, hierarchy, typography), config.cancelLabelPatterns),
    );

    if (hasCancel) {
      continue;
    }

    const anchor = destructiveButtons[0];
    findings.push(
      createHeuristicFinding({
        ruleId: NO_CANCEL_PATH_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Destructive flow missing cancel path',
        description: `Section "${section.parentName}" includes destructive action "${buttonLabel(anchor, hierarchy, typography)}" without a cancel or back affordance.`,
        reason: 'Users need an obvious way to abort destructive flows.',
        recommendation: 'Add a Cancel, Back, or Close secondary action near the destructive control.',
        impact: 'Users may feel trapped or proceed with destructive actions unintentionally.',
        nodeId: anchor.nodeId,
        name: anchor.name,
      }),
    );
  }

  return findings;
}
