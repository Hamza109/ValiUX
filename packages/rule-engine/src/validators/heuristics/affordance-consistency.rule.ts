import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ColorDataset } from '@ux-validator/design-extractor';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { HeuristicRuleConfig } from '../../types/heuristic-rule.types';
import { createHeuristicFinding } from '../../utils/finding-factory';
import { hasFilledAffordance } from '../../utils/heuristic-emphasis-detect';
import {
  collectAllClassifiedComponents,
  groupComponentsBySection,
} from '../../utils/section-group';

const AFFORDANCE_MISMATCH_RULE = 'heuristics.consistency.affordance_mismatch';

export function evaluateAffordanceConsistency(
  classification: ComponentClassificationDataset,
  colors: ColorDataset | undefined,
  hierarchy: DesignHierarchy | undefined,
  _config: HeuristicRuleConfig,
): RuleFinding[] {
  const buttons = collectAllClassifiedComponents(classification).filter(
    (component) => component.componentType === 'button',
  );
  const findings: RuleFinding[] = [];

  for (const section of groupComponentsBySection(buttons, hierarchy)) {
    if (section.components.length < 2) {
      continue;
    }

    const filled = section.components.filter((component) =>
      hasFilledAffordance(component.nodeId, colors),
    );
    const ghost = section.components.filter(
      (component) => !hasFilledAffordance(component.nodeId, colors),
    );

    if (filled.length === 0 || ghost.length === 0) {
      continue;
    }

    const anchor = ghost[0];
    findings.push(
      createHeuristicFinding({
        ruleId: AFFORDANCE_MISMATCH_RULE,
        ruleSetVersion: _config.version,
        severity: 'medium',
        title: 'Mixed button affordances in the same section',
        description: `Section "${section.parentName}" mixes filled and text-only button affordances.`,
        reason: 'Inconsistent affordance signals make interaction models harder to predict.',
        recommendation: 'Use consistent filled vs ghost styling for buttons in the same action group.',
        impact: 'Users may be unsure which controls are primary actions versus secondary links.',
        nodeId: anchor.nodeId,
        name: anchor.name,
      }),
    );
  }

  return findings;
}
