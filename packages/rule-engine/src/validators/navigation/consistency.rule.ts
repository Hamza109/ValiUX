import type { LayoutDataset, TypographyDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { NavigationRuleConfig } from '../../types/navigation-rule.types';
import { createNavigationFinding } from '../../utils/finding-factory';
import type { NavItemGroup } from '../../utils/nav-item-collect';
import { getNavItemName } from '../../utils/nav-item-collect';

const STYLE_MISMATCH_RULE = 'navigation.consistency.style_mismatch';
const SPACING_MISMATCH_RULE = 'navigation.consistency.spacing_mismatch';

function typographyForNode(nodeId: string, typography?: TypographyDataset) {
  return typography?.entries.find((entry) => entry.nodeId === nodeId);
}

export function evaluateNavigationConsistency(
  groups: NavItemGroup[],
  typography: TypographyDataset | undefined,
  layout: LayoutDataset | undefined,
  hierarchy: import('@ux-validator/design-extractor').DesignHierarchy | undefined,
  config: NavigationRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const group of groups) {
    if (group.itemNodeIds.length < 2) {
      continue;
    }

    const typographyEntries = group.itemNodeIds
      .map((nodeId) => typographyForNode(nodeId, typography))
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

    if (typographyEntries.length >= 2) {
      const baseline = typographyEntries[0];
      const baselineSize = baseline.fontSize ?? 0;
      const baselineWeight = baseline.fontWeight ?? 400;

      for (const entry of typographyEntries.slice(1)) {
        const size = entry.fontSize ?? 0;
        const weight = entry.fontWeight ?? 400;
        const sizeDelta = Math.abs(size - baselineSize);
        const weightDelta = Math.abs(weight - baselineWeight);

        if (sizeDelta > config.styleTolerancePx || weightDelta > 0) {
          findings.push(
            createNavigationFinding({
              ruleId: STYLE_MISMATCH_RULE,
              ruleSetVersion: config.version,
              severity: 'medium',
              title: 'Inconsistent navigation item styles',
              description: `Nav item "${entry.name}" uses ${size}px/${weight} while siblings use ${baselineSize}px/${baselineWeight}.`,
              reason: 'Navigation items within the same container should share consistent typography.',
              recommendation: 'Align font size and weight across sibling navigation items.',
              impact: 'Inconsistent nav styling reduces scanability and perceived polish.',
              nodeId: entry.nodeId,
              name: entry.name,
            }),
          );
        }
      }
    }

    if (!layout) {
      continue;
    }

    const layoutEntries = group.itemNodeIds
      .map((nodeId) => layout.entries.find((entry) => entry.nodeId === nodeId))
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .sort((a, b) => a.x - b.x);

    if (layoutEntries.length < 2) {
      continue;
    }

    const gaps: number[] = [];
    for (let index = 1; index < layoutEntries.length; index += 1) {
      const previous = layoutEntries[index - 1];
      const current = layoutEntries[index];
      gaps.push(current.x - (previous.x + previous.width));
    }

    const baselineGap = gaps[0];
    for (let index = 1; index < gaps.length; index += 1) {
      if (Math.abs(gaps[index] - baselineGap) > config.spacingTolerancePx) {
        const nodeId = layoutEntries[index + 1]?.nodeId ?? layoutEntries[index].nodeId;
        const name = getNavItemName(nodeId, hierarchy) ?? layoutEntries[index].name;
        findings.push(
          createNavigationFinding({
            ruleId: SPACING_MISMATCH_RULE,
            ruleSetVersion: config.version,
            severity: 'low',
            title: 'Inconsistent navigation item spacing',
            description: `Spacing between nav items in "${group.containerName}" exceeds the ${config.spacingTolerancePx}px tolerance.`,
            reason: 'Uneven spacing between navigation items creates visual rhythm issues.',
            recommendation: 'Use consistent spacing between sibling navigation items.',
            impact: 'Users may perceive the navigation as unstructured or misaligned.',
            nodeId,
            name,
          }),
        );
        break;
      }
    }
  }

  return findings;
}
