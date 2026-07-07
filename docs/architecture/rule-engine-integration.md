# Rule engine integration

**Status**: Active  
**Features**: US-019 Typography, US-020 Colors, US-021 Layout, US-022 Spacing, US-023 Accessibility, US-024 Forms, US-025 Buttons, US-026 Navigation  
**Date**: July 6, 2026

## Overview

`@ux-validator/rule-engine` is the deterministic UX rule validation package. It returns ADR-013 normalized findings per BRD §9 category.

| Story | Category | Status |
|-------|----------|--------|
| US-019 | Typography | **Active** |
| US-020 | Colors | **Active** |
| US-021 | Layout | **Active** |
| US-022 | Spacing | **Active** |
| US-023 | Accessibility | **Active** |
| US-024 | Forms | **Active** |
| US-025 | Buttons | **Active** |
| US-026 | Navigation | **Active** |

## Public API

| Export | Purpose |
|--------|---------|
| `runRuleValidation(input)` | Orchestrator — merges all category findings |
| `runTypographyRules(input)` | Typography validator |
| `runColorRules(input)` | Colors validator |
| `runLayoutRules(input)` | Layout validator |
| `runSpacingRules(input)` | Spacing validator (same `LayoutDataset` input) |
| `runAccessibilityRules(input)` | Accessibility validator |
| `runFormRules(input)` | Forms validator |
| `runButtonRules(input)` | Buttons validator |
| `runNavigationRules(input)` | Navigation validator |
| `load*Config(version?)` | Versioned JSON thresholds per category |

### `runRuleValidation` input

```typescript
interface RuleValidationInput {
  jobId: string;
  typography?: TypographyDataset;
  colors?: ColorDataset;
  layout?: LayoutDataset;   // triggers both layout + spacing validators
  hierarchy?: DesignHierarchy;
  classification?: ComponentClassificationDataset;
  variablesComponents?: VariablesComponentsDataset;
  classifiedComponentCount?: number;
}
```

At least one of `typography`, `colors`, `layout`, or `classification` must be present.

### `RuleFinding.category`

```typescript
type RuleCategory = 'Typography' | 'Colors' | 'Layout' | 'Spacing' | 'Accessibility' | 'Forms' | 'Buttons' | 'Navigation';
```

## US-021 vs US-022 boundary

| Concern | Category | Module |
|---------|----------|--------|
| Alignment, grid, whitespace geometry, responsive indicators | `Layout` | `validators/layout/` |
| itemSpacing, padding, counterAxisSpacing, sibling spacing values | `Spacing` | `validators/spacing/` |

Both consume `LayoutDataset` from US-013. Spacing findings **must** use `category: 'Spacing'` per BRD §9 category 4.

## Layout validators (US-021)

| Rule ID | Area |
|---------|------|
| `layout.alignment.sibling_misalignment` | Alignment |
| `layout.grid.off_grid_position` | Grid consistency |
| `layout.whitespace.overlap` | Whitespace |
| `layout.whitespace.excessive_gap` | Whitespace |
| `layout.responsive.missing_constraints` | Responsive indicators |
| `layout.responsive.conflicting_sizing` | Responsive indicators |

Config: `rule-sets/layout/v1.json`

## Spacing validators (US-022)

| Rule ID | Area |
|---------|------|
| `spacing.item.off_scale` | itemSpacing |
| `spacing.counter_axis.off_scale` | counterAxisSpacing |
| `spacing.padding.off_scale` | Padding values |
| `spacing.padding.asymmetric` | Padding symmetry (when enabled) |
| `spacing.consistency.sibling_mismatch` | Cross-container consistency |

Config: `rule-sets/spacing/v1.json` — scale `[4, 8, 12, 16, 24, 32, 48]`

## Typography validators (US-019)

See `rule-sets/typography/v1.json`. Rule IDs: `typography.*`

## Color validators (US-020)

See `rule-sets/color/v1.json`. Rule IDs: `color.*`. Contrast findings use `category: 'Colors'`.

### US-020 vs US-023 contrast boundary

| Story | Rule ID | Category |
|-------|---------|----------|
| US-020 | `color.contrast.below_wcag_aa` | `Colors` |
| US-023 | `accessibility.contrast.below_wcag_aa` | `Accessibility` |

Both evaluate `ColorDataset.contrastPairs` with the same WCAG AA threshold. US-033 Accessibility scoring filters `category: 'Accessibility'` only.

## Accessibility validators (US-023)

| Rule ID | Area | Input |
|---------|------|-------|
| `accessibility.contrast.below_wcag_aa` | Contrast | `ColorDataset.contrastPairs` |
| `accessibility.touch_target.below_minimum` | Touch target | `classification.interactive` + `LayoutDataset` join |
| `accessibility.text_size.below_minimum` | Text size | `TypographyDataset.entries` (body roles) |

Config: `rule-sets/accessibility/v1.json` — `minTouchTargetPx: 44`, `minBodyTextSizePx: 12`, `excludedTypographyRoles: ["heading", "caption"]`

**US-019 vs US-023:** Typography owns hierarchy/scale/style; Accessibility owns minimum readable body text size.

## Form validators (US-024)

| Rule ID | Area |
|---------|------|
| `forms.label.missing` | Missing labels |
| `forms.placeholder.as_label` | Improper placeholder usage |
| `forms.required_indicator.missing` | Required indicators |
| `forms.error_state.missing` | Error states |
| `forms.validation_message.missing` | Validation messaging |

Config: `rule-sets/forms/v1.json` — label/placeholder heuristics, required patterns, error variant names.

Input: `classification` (required), optional `hierarchy`, `typography`, `variablesComponents`.

**US-023 vs US-024:** Touch targets on `input_field` remain under Accessibility; form UX patterns use `category: Forms`.

## Button validators (US-025)

| Rule ID | Area |
|---------|------|
| `buttons.size.below_minimum` | Minimum button size |
| `buttons.cta.low_visibility` | CTA visibility / contrast |
| `buttons.radius.inconsistent` | Corner radius consistency |
| `buttons.state.disabled_missing` | Disabled state variant |
| `buttons.state.hover_missing` | Hover state variant |

Config: `rule-sets/buttons/v1.json` — `minButtonWidthPx: 80`, `minButtonHeightPx: 36`, `radiusTolerancePx: 2`.

Input: `classification` + `layout` (size/radius), optional `colors` (visibility), `variablesComponents` (states).

**US-023 vs US-025:** Accessibility touch target (`44×44px`) vs Buttons design minimum (`80×36px`) — distinct categories and ruleIds.

## Navigation validators (US-026)

| Rule ID | Area |
|---------|------|
| `navigation.consistency.style_mismatch` | Typography consistency among nav items |
| `navigation.consistency.spacing_mismatch` | Spacing consistency among siblings |
| `navigation.active_state.missing` | No active nav item |
| `navigation.active_state.ambiguous` | Multiple active nav items |
| `navigation.touch_target.below_minimum` | Nav item touch target size |
| `navigation.hierarchy.too_deep` | Menu nesting depth |
| `navigation.hierarchy.missing_parent` | Detached/orphan nav items |

Config: `rule-sets/navigation/v1.json` — `minTouchTargetPx: 44`, `maxMenuDepth: 3`.

Input: `classification.navigation` slice (`nav_bar`, `menu`, `tab`) + `layout`, `hierarchy`, optional `typography`, `variablesComponents`.

**US-023 vs US-026:** Same 44px threshold may apply; `accessibility.touch_target.*` vs `navigation.touch_target.*` — distinct categories for scoring.

## Visual hierarchy validators (US-027)

| Rule ID | Area |
|---------|------|
| `visual_hierarchy.emphasis.heading_too_weak` | Heading size/weight vs body text |
| `visual_hierarchy.emphasis.cta_not_prominent` | Primary CTA prominence vs siblings |
| `visual_hierarchy.emphasis.equal_weight_conflict` | Competing equal-weight siblings |
| `visual_hierarchy.grouping.missing_section_header` | Content group without heading |
| `visual_hierarchy.grouping.inconsistent_indent` | Misaligned sibling section groups |

Config: `rule-sets/visual-hierarchy/v1.json` — `minHeadingBodySizeRatio: 1.25`, `minCtaSizeDeltaPx: 8`, `groupMinChildCount: 3`, `indentTolerancePx: 8`.

Input: `typography`, `layout`, `hierarchy`, optional `classification` (CTA prominence), `colors`.

**US-019 vs US-027:** Typography owns font system rules (`typography.*`); visual hierarchy owns relative emphasis and structural grouping (`visual_hierarchy.*`) — distinct categories and ruleIds.

**US-025 vs US-027:** Buttons CTA visibility (`buttons.cta.low_visibility`) vs visual hierarchy CTA prominence (`visual_hierarchy.emphasis.cta_not_prominent`) — distinct categories.

## Content validators (US-028)

| Rule ID | Area |
|---------|------|
| `content.clarity.label_missing` | Missing visible label on interactive controls |
| `content.clarity.label_too_short` | Overly terse labels |
| `content.clarity.heading_empty` | Empty heading text |
| `content.clarity.heading_too_long` | Excessive heading length |
| `content.clarity.placeholder_like_text` | Placeholder-like production copy |
| `content.clarity.abbreviation_unexpanded` | Unexpanded abbreviations in labels/headings |

Config: `rule-sets/content/v1.json` — `minLabelLength: 2`, `maxHeadingLength: 120`, placeholder patterns, abbreviation allowlist.

Input: `typography` (required), optional `hierarchy`, `classification`, `layout`.

**US-019 vs US-028:** Typography font system (`typography.*`) vs text clarity (`content.clarity.*`) — distinct categories.

**US-024 vs US-028:** Form label patterns (`forms.label.*`) vs general content clarity (`content.clarity.*`) — distinct categories.

## Consistency validators (US-029)

| Rule ID | Area |
|---------|------|
| `consistency.variable.token_mismatch` | Variable token binding drift across same-type instances |
| `consistency.component.override_drift` | Instance override divergence on same master |
| `consistency.typography.application_mismatch` | Typography across same-type instances |
| `consistency.color.application_mismatch` | Fill color across same-type instances |
| `consistency.spacing.application_mismatch` | Auto-layout spacing across same-type instances |
| `consistency.component.usage_inconsistent` | Dimension/radius usage across same-type instances |

Config: `rule-sets/consistency/v1.json` — `minInstancesForComparison: 2`, typography/color/spacing/dimension tolerances.

Input: `variablesComponents` + `classification` (required), optional `typography`, `colors`, `layout`.

**US-029 vs per-category boundaries:** Cross-instance `consistency.*` rules are distinct from `typography.consistency.*`, `color.consistency.*`, `spacing.consistency.*`, `navigation.consistency.*`, and `buttons.radius.inconsistent`.

## UX Heuristics validators (US-030)

| Rule ID | Area |
|---------|------|
| `heuristics.error_prevention.destructive_unmarked` | Destructive actions without warning visual treatment |
| `heuristics.error_prevention.no_cancel_path` | Destructive flows missing cancel/back affordance |
| `heuristics.user_control.exit_affordance_missing` | Modal/dialog without close or dismiss control |
| `heuristics.cognitive_load.multiple_primary_ctas` | Too many competing primary CTAs in one section |
| `heuristics.recognition.icon_only_cluster` | Dense clusters of icon-only interactive controls |
| `heuristics.system_status.empty_state_missing` | Empty list/table without empty-state messaging |
| `heuristics.consistency.affordance_mismatch` | Mixed filled vs ghost button affordances in one section |
| `heuristics.aesthetic.visual_noise` | Excessive competing emphasis elements in a container |

Config: `rule-sets/heuristics/v1.json` — destructive/cancel label patterns, warning color roles, primary CTA limits, icon-only cluster size, emphasis caps, empty-state patterns.

Input: `classification` (required), optional `typography`, `colors`, `layout`, `hierarchy`.

**US-030 vs per-category boundaries:** Heuristic `heuristics.*` rules evaluate interaction patterns and cognitive-load signals; they are distinct from `consistency.*` cross-instance checks and from `navigation.*`, `buttons.*`, and `content.clarity.*` category rules.

## Worker integration

```typescript
const result = runRuleValidation({
  jobId: ctx.jobId,
  typography: ctx.extraction.typography,
  colors: ctx.extraction.colors,
  layout: ctx.extraction.layout,
  hierarchy: ctx.extraction.hierarchy,
  classification: ctx.classification?.dataset,
  variablesComponents: ctx.extraction.variablesComponents,
  classifiedComponentCount: classifiedCount,
});
```

## Error codes

| Code | Meaning |
|------|---------|
| `RULE_VALIDATION_NO_DATASETS` | No typography, colors, layout, or classification provided |
| `RULE_LAYOUT_MISSING` / `RULE_LAYOUT_INVALID` | Layout validator input errors |
| `RULE_LAYOUT_CONFIG_LOAD_FAILED` | Layout JSON config load failed |
| `RULE_SPACING_CONFIG_LOAD_FAILED` | Spacing JSON config load failed |
| `RULE_COLORS_MISSING` / `RULE_COLOR_CONFIG_LOAD_FAILED` | Color errors |
| `RULE_TYPOGRAPHY_MISSING` / `RULE_CONFIG_LOAD_FAILED` | Typography errors |
| `RULE_ACCESSIBILITY_CONFIG_LOAD_FAILED` / `RULE_ACCESSIBILITY_INVALID` | Accessibility errors |
| `RULE_FORMS_CONFIG_LOAD_FAILED` / `RULE_FORMS_INVALID` | Forms errors |
| `RULE_BUTTONS_CONFIG_LOAD_FAILED` / `RULE_BUTTONS_INVALID` | Buttons errors |
| `RULE_NAVIGATION_CONFIG_LOAD_FAILED` / `RULE_NAVIGATION_INVALID` | Navigation errors |
| `RULE_VISUAL_HIERARCHY_CONFIG_LOAD_FAILED` / `RULE_VISUAL_HIERARCHY_INVALID` | Visual hierarchy errors |
| `RULE_CONTENT_CONFIG_LOAD_FAILED` / `RULE_CONTENT_INVALID` | Content errors |
| `RULE_CONSISTENCY_CONFIG_LOAD_FAILED` / `RULE_CONSISTENCY_INVALID` | Consistency errors |
| `RULE_HEURISTICS_CONFIG_LOAD_FAILED` / `RULE_HEURISTICS_INVALID` | UX Heuristics errors |
| `RULE_VALIDATION_FAILED` | Unexpected error or missing extraction |

## Tests

```bash
npm run test -w @ux-validator/rule-engine
npm run test -w @ux-validator/worker -- --testPathPattern=rule-validation
```

Labeled fixtures: `test/fixtures/labeled/{typography,color,layout,spacing,accessibility,forms,buttons,navigation,visual-hierarchy,content,consistency,heuristics}-*.manifest.json`

## Related docs

- [design-extraction-integration.md](./design-extraction-integration.md)
- [validation-pipeline-integration.md](./validation-pipeline-integration.md)
