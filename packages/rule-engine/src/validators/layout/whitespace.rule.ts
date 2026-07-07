import type { LayoutEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { LayoutRuleConfig } from '../../types/layout-rule.types';
import { boxesOverlap, horizontalGap, toBoundingBox, verticalGap } from '../../utils/geometry';
import { createLayoutFinding } from '../../utils/finding-factory';

const OVERLAP_RULE = 'layout.whitespace.overlap';
const EXCESSIVE_GAP_RULE = 'layout.whitespace.excessive_gap';

export function evaluateWhitespace(entries: LayoutEntry[], config: LayoutRuleConfig): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i];
      const b = entries[j];
      const boxA = toBoundingBox(a);
      const boxB = toBoundingBox(b);

      if (boxesOverlap(boxA, boxB)) {
        findings.push(
          createLayoutFinding({
            ruleId: OVERLAP_RULE,
            ruleSetVersion: config.version,
            severity: 'high',
            title: 'Overlapping elements',
            description: `Elements "${a.name}" and "${b.name}" overlap in the frame.`,
            reason: 'Overlapping elements reduce clarity and may hide content.',
            recommendation: 'Adjust position or size to eliminate overlap.',
            impact: 'Users may miss content hidden beneath overlapping elements.',
            nodeId: a.nodeId,
            name: a.name,
          }),
        );
        continue;
      }

      const gap = Math.max(horizontalGap(a, b), verticalGap(a, b));
      if (gap > config.maxWhitespaceGapPx) {
        findings.push(
          createLayoutFinding({
            ruleId: EXCESSIVE_GAP_RULE,
            ruleSetVersion: config.version,
            severity: 'low',
            title: 'Excessive whitespace gap',
            description: `Large gap (${gap}px) between "${a.name}" and "${b.name}".`,
            reason: 'Excessive gaps can break visual grouping and waste screen space.',
            recommendation: 'Reduce spacing or group related elements in an auto-layout container.',
            impact: 'Loose spacing weakens visual relationships between related elements.',
            nodeId: a.nodeId,
            name: a.name,
          }),
        );
      }
    }
  }

  return findings;
}
