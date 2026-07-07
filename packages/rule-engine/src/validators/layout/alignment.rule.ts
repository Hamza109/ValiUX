import type { LayoutEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { LayoutRuleConfig } from '../../types/layout-rule.types';
import { groupByParent } from '../../utils/geometry';
import { createLayoutFinding } from '../../utils/finding-factory';

const SIBLING_MISALIGNMENT_RULE = 'layout.alignment.sibling_misalignment';

function hasMisalignedAxis(values: number[], tolerance: number): boolean {
  if (values.length < 2) {
    return false;
  }

  const baseline = values[0];
  return values.some((value) => Math.abs(value - baseline) > tolerance);
}

export function evaluateAlignment(entries: LayoutEntry[], config: LayoutRuleConfig): RuleFinding[] {
  const findings: RuleFinding[] = [];
  const byParent = groupByParent(entries);

  for (const [, siblings] of byParent) {
    if (siblings.length < 2) {
      continue;
    }

    const xValues = siblings.map((entry) => entry.x);
    const yValues = siblings.map((entry) => entry.y);
    const xMisaligned = hasMisalignedAxis(xValues, config.alignmentTolerancePx);
    const yMisaligned = hasMisalignedAxis(yValues, config.alignmentTolerancePx);

    if (!xMisaligned && !yMisaligned) {
      continue;
    }

    for (const entry of siblings) {
      findings.push(
        createLayoutFinding({
          ruleId: SIBLING_MISALIGNMENT_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Sibling alignment inconsistency',
          description: `Element "${entry.name}" is misaligned with sibling elements under the same parent.`,
          reason: 'Consistent alignment improves visual structure and scannability.',
          recommendation: 'Align sibling elements to a shared grid or auto-layout axis.',
          impact: 'Misaligned siblings create a cluttered, unpolished appearance.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  return findings;
}
