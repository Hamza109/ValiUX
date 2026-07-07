import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { ColorDataset, LayoutDataset, TypographyDataset } from '@ux-validator/design-extractor';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { VisualHierarchyRuleConfig } from '../../types/visual-hierarchy-rule.types';
import {
  maxLayoutDimension,
  meetsCtaSizeProminence,
  meetsHeadingEmphasis,
  typographyVisualSignature,
} from '../../utils/emphasis-compare';
import { createVisualHierarchyFinding } from '../../utils/finding-factory';
import { inferTextRoles } from '../../utils/role-inference';
import { getParentNodeId } from '../../utils/section-detect';

const HEADING_TOO_WEAK_RULE = 'visual_hierarchy.emphasis.heading_too_weak';
const CTA_NOT_PROMINENT_RULE = 'visual_hierarchy.emphasis.cta_not_prominent';
const EQUAL_WEIGHT_CONFLICT_RULE = 'visual_hierarchy.emphasis.equal_weight_conflict';

function isPrimaryButton(name: string): boolean {
  const normalized = name.toLowerCase();
  return /\b(primary|submit|cta|main)\b/.test(normalized);
}

function getFillColorKey(nodeId: string, colors?: ColorDataset): string | undefined {
  const fill = colors?.entries.find((entry) => entry.nodeId === nodeId && entry.usage === 'fill');
  if (!fill?.color) {
    return undefined;
  }

  const { r, g, b, a } = fill.color.rgba;
  return `${r}:${g}:${b}:${a}`;
}

function getLayoutDimension(nodeId: string, layout?: LayoutDataset): number | undefined {
  const entry = layout?.entries.find((item) => item.nodeId === nodeId);
  if (!entry) {
    return undefined;
  }

  return maxLayoutDimension(entry.width, entry.height);
}

function groupButtonsByParent(components: ClassifiedComponent[]): Map<string, ClassifiedComponent[]> {
  const groups = new Map<string, ClassifiedComponent[]>();

  for (const component of components) {
    if (component.componentType !== 'button') {
      continue;
    }

    const parentKey = component.parentNodeId ?? 'root';
    const existing = groups.get(parentKey) ?? [];
    existing.push(component);
    groups.set(parentKey, existing);
  }

  return groups;
}

function evaluateHeadingEmphasis(
  typography: TypographyDataset,
  hierarchy: DesignHierarchy | undefined,
  config: VisualHierarchyRuleConfig,
): RuleFinding[] {
  const excludedRoles = new Set(config.excludedTypographyRoles);
  const roles = inferTextRoles(typography.entries, hierarchy);
  const findings: RuleFinding[] = [];

  const headings = typography.entries.filter((entry) => {
    const role = roles.get(entry.nodeId);
    return role === 'heading' && !excludedRoles.has(role);
  });

  for (const heading of headings) {
    const headingSize = heading.fontSize ?? 0;
    if (headingSize <= 0) {
      continue;
    }

    const scopeParentId = heading.parentNodeId;
    const bodyEntries = typography.entries.filter((entry) => {
      const role = roles.get(entry.nodeId);
      return role === 'body' && entry.parentNodeId === scopeParentId;
    });

    const bodySizes =
      bodyEntries.length > 0
        ? bodyEntries.map((entry) => entry.fontSize ?? 0).filter((size) => size > 0)
        : typography.entries
            .filter((entry) => roles.get(entry.nodeId) === 'body')
            .map((entry) => entry.fontSize ?? 0)
            .filter((size) => size > 0);

    if (bodySizes.length === 0) {
      continue;
    }

    const referenceBodySize = Math.max(...bodySizes);
    if (meetsHeadingEmphasis(headingSize, referenceBodySize, config.minHeadingBodySizeRatio)) {
      continue;
    }

    const ratio = (headingSize / referenceBodySize).toFixed(2);
    findings.push(
      createVisualHierarchyFinding({
        ruleId: HEADING_TOO_WEAK_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Heading emphasis is too weak',
        description: `Heading "${heading.name}" (${headingSize}px) is only ${ratio}× body text (${referenceBodySize}px), below the ${config.minHeadingBodySizeRatio}× minimum.`,
        reason: 'Headings should be visually distinct from body text to establish hierarchy.',
        recommendation: 'Increase heading font size or weight relative to body copy in the same section.',
        impact: 'Users may not identify section titles quickly when headings blend with body text.',
        nodeId: heading.nodeId,
        name: heading.name,
      }),
    );
  }

  return findings;
}

function evaluateCtaProminence(
  components: ClassifiedComponent[],
  layout: LayoutDataset | undefined,
  config: VisualHierarchyRuleConfig,
): RuleFinding[] {
  if (!layout) {
    return [];
  }

  const findings: RuleFinding[] = [];

  for (const group of groupButtonsByParent(components).values()) {
    if (group.length < 2) {
      continue;
    }

    const primary =
      group.find((component) => isPrimaryButton(component.name)) ?? group[0];
    const primaryDimension = getLayoutDimension(primary.nodeId, layout);
    if (primaryDimension === undefined) {
      continue;
    }

    const secondaries = group.filter((component) => component.nodeId !== primary.nodeId);
    const largestSecondary = Math.max(
      ...secondaries
        .map((component) => getLayoutDimension(component.nodeId, layout))
        .filter((dimension): dimension is number => dimension !== undefined),
    );

    if (!Number.isFinite(largestSecondary)) {
      continue;
    }

    if (meetsCtaSizeProminence(primaryDimension, largestSecondary, config.minCtaSizeDeltaPx)) {
      continue;
    }

    findings.push(
      createVisualHierarchyFinding({
        ruleId: CTA_NOT_PROMINENT_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Primary CTA lacks visual prominence',
        description: `Primary button "${primary.name}" (${primaryDimension}px) is not sufficiently larger than sibling actions (${largestSecondary}px).`,
        reason: 'Primary actions should stand out from secondary actions in the same action group.',
        recommendation: 'Increase primary CTA size, weight, or fill contrast relative to secondary buttons.',
        impact: 'Users may not identify the main action when all buttons appear equally prominent.',
        nodeId: primary.nodeId,
        name: primary.name,
      }),
    );
  }

  return findings;
}

function evaluateEqualWeightConflict(
  typography: TypographyDataset,
  hierarchy: DesignHierarchy | undefined,
  colors: ColorDataset | undefined,
  config: VisualHierarchyRuleConfig,
): RuleFinding[] {
  const roles = inferTextRoles(typography.entries, hierarchy);
  const findings: RuleFinding[] = [];
  const siblingsByParent = new Map<string, TypographyDataset['entries']>();

  for (const entry of typography.entries) {
    const parentId = entry.parentNodeId ?? getParentNodeId(entry.nodeId, hierarchy) ?? 'root';
    const siblings = siblingsByParent.get(parentId) ?? [];
    siblings.push(entry);
    siblingsByParent.set(parentId, siblings);
  }

  for (const siblings of siblingsByParent.values()) {
    const competing = siblings.filter((entry) => {
      const role = roles.get(entry.nodeId);
      return role === 'heading' || role === 'label';
    });

    if (competing.length < 2) {
      continue;
    }

    const signatureGroups = new Map<string, TypographyDataset['entries']>();
    for (const entry of competing) {
      const signature = typographyVisualSignature(
        entry.fontSize ?? 0,
        entry.fontWeight ?? 400,
        getFillColorKey(entry.nodeId, colors),
      );
      const group = signatureGroups.get(signature) ?? [];
      group.push(entry);
      signatureGroups.set(signature, group);
    }

    for (const group of signatureGroups.values()) {
      if (group.length < 2) {
        continue;
      }

      const anchor = group[0];
      findings.push(
        createVisualHierarchyFinding({
          ruleId: EQUAL_WEIGHT_CONFLICT_RULE,
          ruleSetVersion: config.version,
          severity: 'low',
          title: 'Competing elements share equal visual weight',
          description: `${group.length} sibling elements in "${anchor.parentNodeId}" share identical typography (${anchor.fontSize ?? 0}px / ${anchor.fontWeight ?? 400}).`,
          reason: 'Multiple elements at equal visual weight compete for attention without clear hierarchy.',
          recommendation: 'Differentiate primary and secondary elements with size, weight, or color.',
          impact: 'Users may hesitate when multiple elements appear equally important.',
          nodeId: anchor.nodeId,
          name: anchor.name,
        }),
      );
      break;
    }
  }

  return findings;
}

export function evaluateEmphasis(
  typography: TypographyDataset | undefined,
  layout: LayoutDataset | undefined,
  hierarchy: DesignHierarchy | undefined,
  classification: import('@ux-validator/component-classifier').ComponentClassificationDataset | undefined,
  colors: ColorDataset | undefined,
  config: VisualHierarchyRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  if (typography) {
    findings.push(...evaluateHeadingEmphasis(typography, hierarchy, config));
    findings.push(...evaluateEqualWeightConflict(typography, hierarchy, colors, config));
  }

  if (classification && layout) {
    findings.push(
      ...evaluateCtaProminence(classification.interactive.classifiedComponents, layout, config),
    );
  }

  return findings;
}
