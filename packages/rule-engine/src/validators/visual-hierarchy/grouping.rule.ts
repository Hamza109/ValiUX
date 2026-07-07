import type { LayoutDataset, TypographyDataset } from '@ux-validator/design-extractor';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { VisualHierarchyRuleConfig } from '../../types/visual-hierarchy-rule.types';
import { createVisualHierarchyFinding } from '../../utils/finding-factory';
import { inferTextRoles } from '../../utils/role-inference';
import {
  detectContentSections,
  detectSiblingContentGroups,
} from '../../utils/section-detect';

const MISSING_SECTION_HEADER_RULE = 'visual_hierarchy.grouping.missing_section_header';
const INCONSISTENT_INDENT_RULE = 'visual_hierarchy.grouping.inconsistent_indent';

function hasHeadingInSubtree(
  descendantNodeIds: string[],
  typography: TypographyDataset,
  roles: Map<string, import('../../types/typography-rule.types').InferredRole>,
  excludedRoles: Set<string>,
): boolean {
  return typography.entries.some((entry) => {
    if (!descendantNodeIds.includes(entry.nodeId)) {
      return false;
    }

    const role = roles.get(entry.nodeId);
    return role === 'heading' && !excludedRoles.has(role);
  });
}

export function evaluateGrouping(
  typography: TypographyDataset | undefined,
  layout: LayoutDataset | undefined,
  hierarchy: DesignHierarchy | undefined,
  config: VisualHierarchyRuleConfig,
): RuleFinding[] {
  if (!hierarchy) {
    return [];
  }

  const findings: RuleFinding[] = [];
  const roles = typography ? inferTextRoles(typography.entries, hierarchy) : new Map();
  const excludedRoles = new Set(config.excludedTypographyRoles);

  const sections = detectContentSections(hierarchy, config.groupMinChildCount);
  for (const section of sections) {
    if (!typography) {
      continue;
    }

    if (hasHeadingInSubtree(section.descendantNodeIds, typography, roles, excludedRoles)) {
      continue;
    }

    findings.push(
      createVisualHierarchyFinding({
        ruleId: MISSING_SECTION_HEADER_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Content group missing section header',
        description: `Group "${section.containerName}" has ${section.childNodeIds.length} children but no heading-role text within the subtree.`,
        reason: 'Content groups should include a heading or label to orient users.',
        recommendation: 'Add a section heading at the start of the content group.',
        impact: 'Users may struggle to scan and understand grouped content without a section title.',
        nodeId: section.containerNodeId,
        name: section.containerName,
      }),
    );
  }

  if (!layout) {
    return findings;
  }

  const siblingGroups = detectSiblingContentGroups(hierarchy);
  for (const group of siblingGroups) {
    const layoutEntries = group.groupNodeIds
      .map((nodeId) => layout.entries.find((entry) => entry.nodeId === nodeId))
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

    if (layoutEntries.length < 2) {
      continue;
    }

    const baselineX = layoutEntries[0].x;
    for (let index = 1; index < layoutEntries.length; index += 1) {
      const current = layoutEntries[index];
      if (Math.abs(current.x - baselineX) <= config.indentTolerancePx) {
        continue;
      }

      findings.push(
        createVisualHierarchyFinding({
          ruleId: INCONSISTENT_INDENT_RULE,
          ruleSetVersion: config.version,
          severity: 'low',
          title: 'Inconsistent group indentation',
          description: `Sibling group "${current.name}" is offset by ${Math.abs(current.x - baselineX)}px from parallel groups in "${group.parentName}".`,
          reason: 'Parallel content groups should align to a consistent horizontal baseline.',
          recommendation: 'Align sibling section frames to the same x-offset within their parent container.',
          impact: 'Misaligned groups can make layouts feel unstructured or unintentional.',
          nodeId: current.nodeId,
          name: current.name,
        }),
      );
      break;
    }
  }

  return findings;
}
