import type { TypographyEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { InferredRole, TypographyRuleConfig } from '../../types/typography-rule.types';
import { createTypographyFinding } from '../../utils/finding-factory';

const FLAT_SCALE_RULE = 'typography.hierarchy.flat_scale';
const INVERTED_WEIGHT_RULE = 'typography.hierarchy.inverted_weight';

export function evaluateHierarchy(
  entries: TypographyEntry[],
  roles: Map<string, InferredRole>,
  config: TypographyRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];
  const headingBodyEntries = entries.filter((entry) => {
    const role = roles.get(entry.nodeId);
    return role === 'heading' || role === 'body';
  });

  const bySize = new Map<number, TypographyEntry[]>();
  for (const entry of headingBodyEntries) {
    if (typeof entry.fontSize !== 'number') {
      continue;
    }
    const group = bySize.get(entry.fontSize) ?? [];
    group.push(entry);
    bySize.set(entry.fontSize, group);
  }

  for (const [fontSize, group] of bySize) {
    if (group.length < 2) {
      continue;
    }

    const roleSet = new Set(group.map((entry) => roles.get(entry.nodeId)));
    if (roleSet.has('heading') && roleSet.has('body')) {
      for (const entry of group) {
        findings.push(
          createTypographyFinding({
            ruleId: FLAT_SCALE_RULE,
            ruleSetVersion: config.version,
            severity: 'medium',
            title: 'Flat typography hierarchy',
            description: `Heading and body text share the same font size (${fontSize}px).`,
            reason: 'Heading and body roles should have distinct font sizes to establish visual hierarchy.',
            recommendation: `Increase heading font size by at least ${config.hierarchyMinSizeSteps}px above body text.`,
            impact: 'Users may struggle to scan content hierarchy and distinguish primary from secondary text.',
            nodeId: entry.nodeId,
            name: entry.name,
          }),
        );
      }
    }
  }

  const headings = entries.filter((entry) => roles.get(entry.nodeId) === 'heading');
  const bodies = entries.filter((entry) => roles.get(entry.nodeId) === 'body');

  for (const body of bodies) {
    for (const heading of headings) {
      const bodySize = body.fontSize ?? 0;
      const headingSize = heading.fontSize ?? 0;
      const bodyWeight = body.fontWeight ?? 400;
      const headingWeight = heading.fontWeight ?? 400;

      if (bodySize >= headingSize && bodyWeight >= headingWeight && bodySize > 0) {
        findings.push(
          createTypographyFinding({
            ruleId: INVERTED_WEIGHT_RULE,
            ruleSetVersion: config.version,
            severity: 'medium',
            title: 'Inverted typography weight hierarchy',
            description: `Body text "${body.name}" has equal or heavier weight than heading "${heading.name}".`,
            reason: 'Headings should typically have stronger visual weight than body copy.',
            recommendation: 'Increase heading font weight or reduce body font weight to restore hierarchy.',
            impact: 'Inverted weight hierarchy reduces scannability and weakens content structure.',
            nodeId: body.nodeId,
            name: body.name,
          }),
        );
      }
    }
  }

  return findings;
}
