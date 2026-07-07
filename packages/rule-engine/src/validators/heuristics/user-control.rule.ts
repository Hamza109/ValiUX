import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { HeuristicRuleConfig } from '../../types/heuristic-rule.types';
import { isCancelLabel, isCloseAffordanceName } from '../../utils/destructive-detect';
import { createHeuristicFinding } from '../../utils/finding-factory';
import { getVisibleLabelText } from '../../utils/label-associate';
import { collectAllClassifiedComponents, getDescendantNodeIds } from '../../utils/section-group';

const EXIT_AFFORDANCE_MISSING_RULE = 'heuristics.user_control.exit_affordance_missing';

const OVERLAY_TYPES = new Set(['modal', 'dialog']);

function hasExitAffordance(
  containerNodeId: string,
  classification: ComponentClassificationDataset,
  hierarchy: DesignHierarchy | undefined,
  typography: TypographyDataset | undefined,
  config: HeuristicRuleConfig,
): boolean {
  const descendantIds = new Set([
    containerNodeId,
    ...getDescendantNodeIds(containerNodeId, hierarchy),
  ]);
  const components = collectAllClassifiedComponents(classification).filter((component) =>
    descendantIds.has(component.nodeId),
  );

  return components.some((component) => {
    if (component.componentType === 'button') {
      const label =
        getVisibleLabelText(component.nodeId, hierarchy, typography) ?? component.name;
      return (
        isCancelLabel(label, config.cancelLabelPatterns) || isCloseAffordanceName(component.name)
      );
    }

    return isCloseAffordanceName(component.name);
  });
}

export function evaluateUserControl(
  classification: ComponentClassificationDataset,
  typography: TypographyDataset | undefined,
  hierarchy: DesignHierarchy | undefined,
  config: HeuristicRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];
  const overlays = collectAllClassifiedComponents(classification).filter((component) =>
    OVERLAY_TYPES.has(component.componentType),
  );

  for (const overlay of overlays) {
    if (hasExitAffordance(overlay.nodeId, classification, hierarchy, typography, config)) {
      continue;
    }

    findings.push(
      createHeuristicFinding({
        ruleId: EXIT_AFFORDANCE_MISSING_RULE,
        ruleSetVersion: config.version,
        severity: 'high',
        title: 'Modal or dialog missing exit affordance',
        description: `"${overlay.name}" does not expose an obvious close, cancel, or dismiss control.`,
        reason: 'Users must always have a clear way to exit modal surfaces.',
        recommendation: 'Add a close icon or Cancel button to the modal or dialog.',
        impact: 'Users may feel trapped in overlay flows without a visible escape path.',
        nodeId: overlay.nodeId,
        name: overlay.name,
      }),
    );
  }

  return findings;
}
