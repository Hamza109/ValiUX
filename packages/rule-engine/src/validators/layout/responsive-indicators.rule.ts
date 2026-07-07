import type { LayoutEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { LayoutRuleConfig } from '../../types/layout-rule.types';
import { createLayoutFinding } from '../../utils/finding-factory';

const MISSING_CONSTRAINTS_RULE = 'layout.responsive.missing_constraints';
const CONFLICTING_SIZING_RULE = 'layout.responsive.conflicting_sizing';

export function evaluateResponsiveIndicators(
  entries: LayoutEntry[],
  config: LayoutRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const entry of entries) {
    const fillHorizontal = entry.layoutSizingHorizontal === 'FILL';
    const fillVertical = entry.layoutSizingVertical === 'FILL';

    if ((fillHorizontal || fillVertical) && !entry.constraints) {
      findings.push(
        createLayoutFinding({
          ruleId: MISSING_CONSTRAINTS_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Missing responsive constraints',
          description: `Element "${entry.name}" uses fill sizing without layout constraints.`,
          reason: 'Fill sizing without constraints may not behave predictably across screen sizes.',
          recommendation: 'Add horizontal and vertical constraints for responsive behavior.',
          impact: 'Layout may break when the frame is resized.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }

    if (
      fillHorizontal &&
      entry.constraints &&
      entry.constraints.horizontal === 'LEFT' &&
      entry.constraints.vertical === 'TOP'
    ) {
      findings.push(
        createLayoutFinding({
          ruleId: CONFLICTING_SIZING_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Conflicting responsive sizing',
          description: `Element "${entry.name}" uses horizontal fill with fixed left/top constraints only.`,
          reason: 'Fill sizing with minimal pinning may conflict with responsive stretch behavior.',
          recommendation: 'Use STRETCH or LEFT_RIGHT constraints with fill horizontal sizing.',
          impact: 'Element may not resize as intended on different viewports.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  return findings;
}
