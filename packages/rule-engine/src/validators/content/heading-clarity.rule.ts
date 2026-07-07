import type { DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ContentRuleConfig } from '../../types/content-rule.types';
import { createContentFinding } from '../../utils/finding-factory';
import { normalizedTextLength } from '../../utils/placeholder-match';
import { inferTextRoles } from '../../utils/role-inference';
import { inferRoleFromName } from '../../utils/naming-heuristics';

const HEADING_EMPTY_RULE = 'content.clarity.heading_empty';
const HEADING_TOO_LONG_RULE = 'content.clarity.heading_too_long';

function isHeadingEntry(
  entry: TypographyDataset['entries'][number],
  roles: Map<string, import('../../types/typography-rule.types').InferredRole>,
  config: ContentRuleConfig,
): boolean {
  const role = roles.get(entry.nodeId);
  if (role === 'heading') {
    return true;
  }

  const normalizedName = entry.name.toLowerCase();
  return config.headingRoles.some((token) => normalizedName.includes(token.toLowerCase()));
}

function headingRoleFromEntry(
  entry: TypographyDataset['entries'][number],
  roles: Map<string, import('../../types/typography-rule.types').InferredRole>,
): boolean {
  const namedRole = inferRoleFromName(entry.name);
  if (namedRole === 'heading') {
    return true;
  }

  return roles.get(entry.nodeId) === 'heading';
}

export function evaluateHeadingClarity(
  typography: TypographyDataset,
  hierarchy: DesignHierarchy | undefined,
  config: ContentRuleConfig,
): RuleFinding[] {
  const roles = inferTextRoles(typography.entries, hierarchy);
  const findings: RuleFinding[] = [];

  for (const entry of typography.entries) {
    if (!isHeadingEntry(entry, roles, config) && !headingRoleFromEntry(entry, roles)) {
      continue;
    }

    const text = entry.characters ?? '';
    if (!text.trim()) {
      findings.push(
        createContentFinding({
          ruleId: HEADING_EMPTY_RULE,
          ruleSetVersion: config.version,
          severity: 'high',
          title: 'Heading text is empty',
          description: `Heading "${entry.name}" has no visible text content.`,
          reason: 'Empty headings provide no orientation for users scanning the page.',
          recommendation: 'Add meaningful heading copy or remove the empty heading node.',
          impact: 'Screen structure becomes unclear when headings contain no text.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
      continue;
    }

    if (normalizedTextLength(text) > config.maxHeadingLength) {
      findings.push(
        createContentFinding({
          ruleId: HEADING_TOO_LONG_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Heading text is too long',
          description: `Heading "${entry.name}" has ${normalizedTextLength(text)} characters, exceeding the ${config.maxHeadingLength}-character maximum.`,
          reason: 'Overly long headings reduce scannability and hierarchy clarity.',
          recommendation: 'Shorten the heading or split content into a title and supporting body text.',
          impact: 'Users may skip long headings that read like paragraphs.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  return findings;
}
