import type { LayoutEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { LayoutRuleConfig } from '../../types/layout-rule.types';
import { isOffGridPosition } from '../../utils/grid-inference';
import { createLayoutFinding } from '../../utils/finding-factory';

const OFF_GRID_RULE = 'layout.grid.off_grid_position';

export function evaluateGridConsistency(
  entries: LayoutEntry[],
  config: LayoutRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const entry of entries) {
    if (!isOffGridPosition(entry.x, entry.y, config.gridStepPx, config.alignmentTolerancePx)) {
      continue;
    }

    findings.push(
      createLayoutFinding({
        ruleId: OFF_GRID_RULE,
        ruleSetVersion: config.version,
        severity: 'low',
        title: 'Off-grid position',
        description: `Element "${entry.name}" at (${entry.x}, ${entry.y}) does not align to the ${config.gridStepPx}px grid.`,
        reason: 'Grid-aligned positions support consistent layout systems.',
        recommendation: `Snap element position to the nearest ${config.gridStepPx}px grid increment.`,
        impact: 'Off-grid elements may appear visually inconsistent with the design system.',
        nodeId: entry.nodeId,
        name: entry.name,
      }),
    );
  }

  return findings;
}
