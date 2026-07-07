# Feature Specification: Validate Visual Hierarchy UX Rules

**Feature Branch**: `027-validate-visual-hierarchy-ux-rules`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- Visual hierarchy rules evaluate typography, layout, and hierarchy data within the linked frame subtree to detect emphasis and grouping issues.
- **Backlog clarification resolved (PROPOSED v1)**: BRD §7.5 does not list explicit visual-hierarchy sub-rules; BRD §7.6 covers visual hierarchy in AI review. The rule engine provides a **deterministic baseline** via `visual_hierarchy.emphasis.*` and `visual_hierarchy.grouping.*` rule families defined in this spec.
- **US-019 vs US-027 boundary**: Typography rules own font system validation (scale consistency, minimum size, line height, font family usage) under `category: Typography`. Visual hierarchy rules own **relative emphasis** (heading prominence vs body, CTA weight vs siblings, competing equal-weight elements) and **structural grouping** under `category: Visual Hierarchy` — distinct ruleIds and scoring categories.

**Input**: User description: "As a Design Manager, I want the system to validate visual hierarchy in the design so that I can identify designs where important elements lack appropriate emphasis."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Detect Weak Heading Emphasis (Priority: P1)

Given extracted typography and hierarchy data, the system evaluates whether headings are sufficiently distinguished from body text and produces findings when heading emphasis is too weak.

**Why this priority**: US-027 AC1; BRD §9 category 9; PROPOSED v1 emphasis baseline.

**Independent Test**: Provide fixture with heading and body text at same font size or insufficient size delta; run visual hierarchy rules; verify finding with `ruleId` `visual_hierarchy.emphasis.heading_too_weak` and `category: Visual Hierarchy`.

**Acceptance Scenarios**:

1. **Given** typography entries where heading role text size delta from body text is below configured minimum ratio, **When** emphasis rules execute, **Then** findings are generated with `ruleId` `visual_hierarchy.emphasis.heading_too_weak` (US-027 AC1; PROPOSED).
2. **Given** heading with sufficient size and weight emphasis over body text, **When** emphasis rules execute, **Then** no heading emphasis finding is generated (PROPOSED — positive control).
3. **Given** the same weak heading evaluated by US-019 typography hierarchy rules, **When** both validators run, **Then** US-019 MAY emit `typography.hierarchy.*` and US-027 emits `visual_hierarchy.emphasis.heading_too_weak` — distinct categories (US-019 boundary).

---

### User Story 2 — Detect CTA / Primary Action Prominence Issues (Priority: P1)

Given classified interactive components (buttons) and layout/color context, the system evaluates whether primary actions have sufficient visual prominence relative to sibling elements and produces findings when CTAs lack emphasis.

**Why this priority**: US-027 AC1; visual hierarchy includes action prominence (PROPOSED; complements US-025 button rules).

**Independent Test**: Provide fixture with primary `button` visually equal to secondary actions; run visual hierarchy rules; verify finding with `ruleId` `visual_hierarchy.emphasis.cta_not_prominent`.

**Acceptance Scenarios**:

1. **Given** classified primary and secondary buttons with insufficient visual weight delta (size, fill, or contrast), **When** emphasis rules execute, **Then** findings are generated with `ruleId` `visual_hierarchy.emphasis.cta_not_prominent` (US-027 AC1; PROPOSED).
2. **Given** primary CTA with clear visual prominence over siblings, **When** emphasis rules execute, **Then** no CTA prominence finding is generated (PROPOSED — positive control).
3. **Given** US-025 flags `buttons.cta.low_visibility`, **When** visual hierarchy rules run, **Then** findings use distinct `visual_hierarchy.emphasis.*` ruleIds and `category: Visual Hierarchy` — not `Buttons` (US-025 boundary; PROPOSED).

---

### User Story 3 — Detect Equal-Weight Visual Conflicts (Priority: P1)

Given typography and layout data for sibling UI elements in the same section, the system evaluates competing elements at equal visual weight and produces findings when multiple elements compete for attention without clear hierarchy.

**Why this priority**: US-027 AC1; addresses "important elements lack emphasis" business value.

**Independent Test**: Provide fixture with multiple headings or CTAs at identical size/weight in same container; run visual hierarchy rules; verify finding with `ruleId` `visual_hierarchy.emphasis.equal_weight_conflict`.

**Acceptance Scenarios**:

1. **Given** sibling elements in the same section with identical font size, weight, and color, **When** emphasis rules execute, **Then** findings are generated with `ruleId` `visual_hierarchy.emphasis.equal_weight_conflict` (US-027 AC1; PROPOSED).
2. **Given** clear primary/secondary distinction among siblings, **When** emphasis rules execute, **Then** no equal-weight finding is generated (PROPOSED — positive control).

---

### User Story 4 — Detect Missing Section Grouping Headers (Priority: P1)

Given design hierarchy and typography data, the system evaluates content groups for section headers and produces findings when a visually distinct content group lacks a heading or label.

**Why this priority**: US-027 AC1; PROPOSED v1 grouping baseline.

**Independent Test**: Provide fixture with frame group containing multiple child sections without heading text nodes; run visual hierarchy rules; verify finding with `ruleId` `visual_hierarchy.grouping.missing_section_header`.

**Acceptance Scenarios**:

1. **Given** a hierarchy subtree with ≥ configured minimum child count and no heading-role typography within the group, **When** grouping rules execute, **Then** findings are generated with `ruleId` `visual_hierarchy.grouping.missing_section_header` (US-027 AC1; PROPOSED).
2. **Given** content group with heading-role text at group start, **When** grouping rules execute, **Then** no missing-header finding is generated (PROPOSED — positive control).

---

### User Story 5 — Detect Inconsistent Group Indentation (Priority: P1)

Given layout data for sibling groups within a container, the system evaluates indentation consistency and produces findings when parallel groups use inconsistent horizontal offset.

**Why this priority**: US-027 AC1; grouping structural consistency (PROPOSED).

**Independent Test**: Provide fixture with sibling frames at mismatched x-offsets; run visual hierarchy rules; verify finding with `ruleId` `visual_hierarchy.grouping.inconsistent_indent`.

**Acceptance Scenarios**:

1. **Given** sibling content groups with horizontal position delta exceeding configured tolerance, **When** grouping rules execute, **Then** findings are generated with `ruleId` `visual_hierarchy.grouping.inconsistent_indent` (US-027 AC1; PROPOSED).
2. **Given** aligned sibling groups within tolerance, **When** grouping rules execute, **Then** no indent finding is generated (PROPOSED — positive control).

---

### User Story 6 — Categorize Findings Under Visual Hierarchy (Priority: P1)

Every visual hierarchy rule violation produces a normalized finding categorized under Visual Hierarchy per BRD §9 category 9.

**Why this priority**: US-027 AC2.

**Independent Test**: Trigger any visual hierarchy violation; verify `category: Visual Hierarchy`.

**Acceptance Scenarios**:

1. **Given** a visual hierarchy rule violation, **When** a finding is created, **Then** it is categorized under `Visual Hierarchy` (US-027 AC2; BRD §9 category 9).
2. **Given** all visual hierarchy findings, **When** inspected, **Then** `category` is always `'Visual Hierarchy'` (US-027 AC2).

---

### User Story 7 — Consume Extraction and Classification Datasets (Priority: P1)

Visual hierarchy rules operate on typography, layout, hierarchy, and optional classification — without re-implementing extraction.

**Independent Test**: Pass typography + layout + hierarchy + classification to `runVisualHierarchyRules()`; verify finding nodeIds in source datasets.

**Acceptance Scenarios**:

1. **Given** `TypographyDataset`, **When** emphasis rules run, **Then** heading/body role inference uses typography roles and hierarchy context (US-011).
2. **Given** `LayoutDataset`, **When** grouping rules run, **Then** position data joined by nodeId (US-013).
3. **Given** `DesignHierarchy`, **When** grouping rules run, **Then** section boundaries derived from frame/group structure (US-010).
4. **Given** classified `button` components, **When** CTA prominence rules run, **Then** buttons filtered from classification interactive slice (US-016).

---

### User Story 8 — Register Visual Hierarchy Validator in Orchestrator (Priority: P1)

Register Visual Hierarchy category validator in `runRuleValidation()` (ADR-005).

**Acceptance Scenarios**:

1. **Given** typography + layout datasets, **When** `runRuleValidation()` executes, **Then** it delegates to `runVisualHierarchyRules()` and merges findings (ADR-005).
2. **Given** sparse datasets, **When** rules run, **Then** applicable rules execute; others produce zero findings — not an error (PROPOSED).

---

### User Story 9 — Wire Worker Integration (Priority: P1)

Worker passes extraction and classification to visual hierarchy rules via orchestrator (US-035).

**Acceptance Scenarios**:

1. **Given** `ctx.extraction` (typography, layout, hierarchy) and `ctx.classification`, **When** `RuleValidationStage` runs, **Then** visual hierarchy rules receive required inputs.

---

### User Story 10 — Versioned Visual Hierarchy Rule Configuration (Priority: P2)

Thresholds from `rule-sets/visual-hierarchy/v1.json` (A-07).

**Acceptance Scenarios**:

1. **Given** config with `minHeadingBodySizeRatio`, `minCtaSizeDeltaPx`, `groupMinChildCount`, `indentTolerancePx`, **When** rules execute, **Then** thresholds read from config (A-07; PROPOSED).

---

### Edge Cases

- **Wireframes with uniform text**: May produce equal-weight findings — acceptable deterministic baseline (PROPOSED).
- **Single-element sections**: Grouping rules skip groups below `groupMinChildCount` (PROPOSED).
- **Decorative headings**: Excluded when typography role is `display` per config allowlist (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Visual hierarchy rule validators**

- **FR-001**: System MUST expose `runVisualHierarchyRules(input)` accepting typography, layout, hierarchy, optional classification, and config.
- **FR-002**: System MUST evaluate heading emphasis relative to body text (US-027 AC1; PROPOSED).
- **FR-003**: System MUST evaluate primary CTA prominence relative to sibling actions (US-027 AC1; PROPOSED).
- **FR-004**: System MUST evaluate equal-weight conflicts among sibling elements (US-027 AC1; PROPOSED).
- **FR-005**: System MUST evaluate content groups for missing section headers (US-027 AC1; PROPOSED).
- **FR-006**: System MUST evaluate sibling group indentation consistency (US-027 AC1; PROPOSED).
- **FR-007**: System MUST assign `category: 'Visual Hierarchy'` on every finding (US-027 AC2; BRD §9 category 9).
- **FR-008**: System MUST populate ADR-013 fields on each finding (ADR-013).
- **FR-009**: System MUST load config from `rule-sets/visual-hierarchy/v1.json` (A-07).

**Orchestrator**

- **FR-010**: System MUST extend `RuleFinding.category` with `'Visual Hierarchy'`.
- **FR-011**: System MUST register visual hierarchy validator in `runRuleValidation()` when typography or layout present (ADR-005).
- **FR-012**: System MUST succeed with zero findings when no evaluable hierarchy data (PROPOSED).

**Worker**

- **FR-013**: System MUST pass extraction + classification via orchestrator (US-035).
- **FR-014**: System MUST merge visual hierarchy findings into `ctx.ruleFindings`.

**Testing & Docs**

- **FR-015**: Unit tests with labeled fixtures per rule (GR-040).
- **FR-016**: Integration tests for orchestrator and worker (GR-041).
- **FR-017**: Update `rule-engine-integration.md` (GR-073).

**Boundaries**

- **FR-018**: System MUST NOT duplicate typography system rules under Visual Hierarchy without distinct `visual_hierarchy.*` ruleIds.
- **FR-019**: System MUST NOT implement navigation rules — US-026.
- **FR-020**: System MUST NOT implement content clarity rules — US-028.

### Key Entities

- **VisualHierarchyRuleConfig**: `minHeadingBodySizeRatio`, `minCtaSizeDeltaPx`, `groupMinChildCount`, `indentTolerancePx`, `excludedTypographyRoles` (PROPOSED).
- **VisualHierarchyRuleInput**: `typography`, `layout`, `hierarchy`, `classification?`, `colors?`, `config?`.

### PROPOSED v1 Rule IDs

| Rule ID | Area |
|---------|------|
| `visual_hierarchy.emphasis.heading_too_weak` | Emphasis |
| `visual_hierarchy.emphasis.cta_not_prominent` | Emphasis |
| `visual_hierarchy.emphasis.equal_weight_conflict` | Emphasis |
| `visual_hierarchy.grouping.missing_section_header` | Grouping |
| `visual_hierarchy.grouping.inconsistent_indent` | Grouping |

## Success Criteria

- **SC-001**: Weak heading fixture → `visual_hierarchy.emphasis.heading_too_weak` finding (US-027 AC1).
- **SC-002**: Each emphasis and grouping rule produces findings on violation fixtures (US-027 AC1).
- **SC-003**: 100% `category: 'Visual Hierarchy'` (US-027 AC2).
- **SC-004**: Orchestrator merge test passes (ADR-005).
- **SC-005**: Worker integration test passes (US-035).
- **SC-006**: ≥80% coverage on visual hierarchy modules (GR-040).

## Confirmed Facts

- **CF-001**: US-011 **COMPLETE** — `TypographyDataset`.
- **CF-002**: US-013 **COMPLETE** — `LayoutDataset`.
- **CF-003**: US-010 **COMPLETE** — `DesignHierarchy`.
- **CF-004**: US-016 **COMPLETE** — button classification for CTA prominence.
- **CF-005**: BRD §9 category 9 = **Visual Hierarchy**.
- **CF-006**: BRD §7.5 does **not** list explicit visual-hierarchy sub-rules — v1 rules are PROPOSED baseline.
- **CF-007**: US-035 **COMPLETE** — worker pipeline.

## Dependencies

| Dependency | Status |
|------------|--------|
| US-011 | **COMPLETE** |
| US-013 | **COMPLETE** |
| US-016–US-018 | **COMPLETE** |
| US-035 | **COMPLETE** |
| US-019 | **COMPLETE** — typography boundary reference |

## Out Of Scope

- AI-driven visual hierarchy analysis (US-031/US-032)
- Navigation rules (US-026)
- Content clarity rules (US-028)

## Requirement Traceability

| Requirement ID | Source |
| -------------- | ------ |
| FR-001–FR-009 | US-027 AC1–AC2; BRD §9; PROPOSED v1 |
| FR-010–FR-020 | ADR-005; scope boundaries |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-019 | Sibling — Typography font system boundary |
| US-025 | Sibling — Buttons CTA visibility boundary |
| US-026 | Sibling — Navigation category |
| US-028 | Sibling — Content category |
