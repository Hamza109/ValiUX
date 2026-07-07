# Feature Specification: Validate Spacing UX Rules

**Feature Branch**: `022-validate-spacing-ux-rules`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- Rules evaluate spacing within the linked frame subtree (`LayoutDataset.rootNodeId`).
- **BRD §9 category distinction**: Spacing is a distinct MVP category (category 4) though BRD §7.5 lists spacing under Layout. Findings MUST use `category: 'Spacing'` — never `Layout`.
- **US-022 vs US-021 boundary**: US-022 owns spacing consistency from auto-layout `itemSpacing`, `paddingTop/Right/Bottom/Left`, and `counterAxisSpacing`. US-021 owns alignment, grid, whitespace geometry, and responsive indicators.

**Input**: User description: "As a UX Designer, I want the system to validate spacing consistency so that I can identify uneven or inconsistent spacing in my designs."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Detect Spacing Consistency Violations (Priority: P1)

Given extracted layout and auto-layout spacing data, the system evaluates spacing consistency across auto-layout containers and produces findings when spacing values are uneven or off-scale.

**Why this priority**: Core MVP rule capability (US-022 AC1; BRD §7.5 Layout — spacing consistency; BRD §9 category 4 Spacing).

**Independent Test**: Provide labeled fixture with auto-layout frames using mixed `itemSpacing` values (e.g., 8px and 12px among siblings) or inconsistent padding; run spacing rules; verify findings with `category: Spacing`.

**Acceptance Scenarios**:

1. **Given** extracted layout and auto layout spacing data, **When** spacing rules execute, **Then** findings are generated for spacing consistency violations (US-022 AC1; BRD §7.5).
2. **Given** auto-layout parent with `itemSpacing` not on configured spacing scale (e.g., 7px when scale is 4/8/16), **When** spacing rules execute, **Then** a finding is generated (PROPOSED).
3. **Given** auto-layout frame with asymmetric padding that breaks design-system pattern, **When** spacing rules execute, **Then** a finding may be generated per config policy (PROPOSED).
4. **Given** sibling auto-layout containers at same hierarchy level with different `itemSpacing`, **When** spacing rules execute, **Then** a consistency finding is generated (PROPOSED).
5. **Given** consistent spacing on configured scale, **When** spacing rules execute, **Then** no spacing findings (PROPOSED — positive control).

---

### User Story 2 — Categorize Findings Under Spacing (Priority: P1)

Every spacing rule violation produces a normalized finding categorized under Spacing per BRD §9 category 4.

**Why this priority**: US-022 AC2; BRD explicitly separates Spacing from Layout in §9 despite §7.5 grouping.

**Independent Test**: Trigger spacing violation; verify `category` equals `Spacing` — not `Layout`.

**Acceptance Scenarios**:

1. **Given** a spacing rule violation, **When** a finding is created, **Then** it is categorized under `Spacing` (US-022 AC2; BRD §9 category 4).
2. **Given** any spacing finding, **When** inspected, **Then** it includes ADR-013 normalized fields (PROPOSED).
3. **Given** alignment or grid violations, **When** evaluated by US-021, **Then** they use `category: Layout` — not produced by US-022 (scope boundary).

---

### User Story 3 — Consume Layout Dataset for Spacing (Priority: P1)

Spacing rules consume `LayoutDataset` from `@ux-validator/design-extractor`, reading `AutoLayoutProperties` on entries — without re-implementing extraction.

**Why this priority**: US-022 depends on US-013; same dataset as US-021 with different validator module.

**Independent Test**: Pass `LayoutDataset` with varied auto-layout spacing to `runSpacingRules()`; verify findings reference nodes with `autoLayout` data.

**Acceptance Scenarios**:

1. **Given** `LayoutDataset` with `LayoutEntry.autoLayout` populated, **When** spacing rules run, **Then** `itemSpacing`, `padding*`, and `counterAxisSpacing` are evaluated (US-013 dependency).
2. **Given** entries without `autoLayout`, **When** spacing rules run, **Then** those entries are skipped — no error (PROPOSED).
3. **Given** shared types from design-extractor, **When** spacing validator imports types, **Then** no circular dependency (GR-004).

---

### User Story 4 — Register Spacing Validator in Orchestrator (Priority: P1)

The rule engine orchestrator registers spacing validator separately from layout validator — both may consume the same `layout` dataset input.

**Why this priority**: ADR-005; distinct categories require distinct validator modules per plugin pattern.

**Independent Test**: Call `runRuleValidation()` with layout dataset; verify both layout findings (US-021) and spacing findings (US-022) when both validators implemented; spacing findings have `category: Spacing`.

**Acceptance Scenarios**:

1. **Given** `layout: LayoutDataset` in input, **When** `runRuleValidation()` executes, **Then** it invokes both `runLayoutRules()` and `runSpacingRules()` when registered — merging all findings (ADR-005; PROPOSED).
2. **Given** spacing findings, **When** merged, **Then** `category` is always `'Spacing'` (PROPOSED).
3. **Given** `RuleFinding.category` union, **When** extended, **Then** includes `'Spacing'` alongside Typography, Colors, Layout (cross-story).

---

### User Story 5 — Wire Worker Rule Validation Stage (Priority: P1)

Worker passes layout dataset once; orchestrator runs layout and spacing validators.

**Independent Test**: Worker pipeline with spacing violation fixture; verify spacing findings in `ctx.ruleFindings`.

**Acceptance Scenarios**:

1. **Given** `ctx.extraction.layout`, **When** `RuleValidationStage` runs, **Then** spacing validator receives same dataset as layout validator (US-035).
2. **Given** successful validation, **When** stage completes, **Then** spacing findings included in merged `ctx.ruleFindings`.

---

### User Story 6 — Succeed with Empty or Non-Auto-Layout Dataset (Priority: P2)

Frames without auto-layout produce zero spacing findings without error.

**Independent Test**: LayoutDataset with entries lacking `autoLayout`; run spacing rules; verify `{ success: true, findings: [] }`.

**Acceptance Scenarios**:

1. **Given** empty layout dataset, **When** spacing rules execute, **Then** zero findings, success (US-013 posture).
2. **Given** layout entries with `layoutMode: NONE` only, **When** spacing rules execute, **Then** zero spacing findings (PROPOSED).

---

### User Story 7 — Versioned Spacing Rule Thresholds (Priority: P2)

Spacing scale and tolerance load from versioned JSON config (A-07).

**Independent Test**: Change allowed spacing scale in config; verify finding presence changes.

**Acceptance Scenarios**:

1. **Given** `rule-sets/spacing/v1.json`, **When** rules execute, **Then** `allowedSpacingScale`, `paddingConsistencyPolicy`, `maxSpacingDeltaPx` read from config (A-07; PROPOSED).
2. **Given** invalid config, **When** spacing rules initialize, **Then** structured error (PROPOSED).

---

### Edge Cases

- **counterAxisSpacing undefined**: Evaluate `itemSpacing` only; skip counter-axis rule for that entry (PROPOSED).
- **Nested auto-layout**: Each container evaluated independently for internal spacing consistency (PROPOSED).
- **padding 0**: Valid; only flag when inconsistent with siblings or off-scale (PROPOSED).
- **layoutWrap enabled**: Both primary and counter axis spacing evaluated when present (PROPOSED).
- **Mixed HORIZONTAL/VERTICAL siblings**: Compare spacing within same `layoutMode` groups (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Spacing rule validators (`packages/rule-engine`)**

- **FR-001**: System MUST expose `runSpacingRules(input)` accepting `LayoutDataset` and optional spacing rule config.
- **FR-002**: System MUST evaluate `itemSpacing` against configured spacing scale and produce findings for off-scale values (US-022 AC1; BRD §7.5).
- **FR-003**: System MUST evaluate `counterAxisSpacing` when present against spacing scale (US-022 AC1; PROPOSED).
- **FR-004**: System MUST evaluate padding values (`paddingTop`, `paddingRight`, `paddingBottom`, `paddingLeft`) for consistency violations per config policy (US-022 AC1; PROPOSED).
- **FR-005**: System MUST evaluate cross-container spacing consistency among sibling auto-layout frames (US-022 AC1; PROPOSED).
- **FR-006**: System MUST assign `category: 'Spacing'` on every spacing finding — never `Layout` (US-022 AC2; BRD §9 category 4).
- **FR-007**: System MUST populate ADR-013 normalized finding fields (ADR-013).
- **FR-008**: System MUST load thresholds from `rule-sets/spacing/v1.json` (A-07).
- **FR-009**: System MUST include `ruleId`, `ruleSetVersion`, stable `id` on each finding.

**Orchestrator API**

- **FR-010**: System MUST register `runSpacingRules` in orchestrator — consumes same `layout` input as `runLayoutRules` (ADR-005).
- **FR-011**: System MUST extend `RuleFinding.category` union to include `'Spacing'`.
- **FR-012**: System MUST merge spacing findings with other category findings in `runRuleValidation()`.
- **FR-013**: System MUST return structured error on invalid spacing validation input (GR-012).
- **FR-014**: System MUST NOT throw at package boundary (GR-022).
- **FR-015**: System MUST succeed with empty findings when no auto-layout entries exist.

**Worker integration**

- **FR-016**: System MUST pass `ctx.extraction.layout` to orchestrator for spacing validator (US-035).
- **FR-017**: System MUST include spacing findings in `ctx.ruleFindings`.

**Types and exports**

- **FR-018**: System MUST export `runSpacingRules`, `loadSpacingConfig` from rule-engine.
- **FR-019**: System MUST import layout types from design-extractor — no duplicate model (GR-003, GR-004).

**Testing**

- **FR-020**: Spacing rules MUST have unit tests with labeled fixtures (GR-040).
- **FR-021**: Integration tests for spacing findings in orchestrator/worker (GR-041; PROPOSED).

**Documentation**

- **FR-022**: System MUST update `rule-engine-integration.md` with spacing validator and Spacing vs Layout category distinction (GR-073).

**Boundaries**

- **FR-023**: System MUST NOT implement alignment, grid, whitespace, or responsive rules — US-021.
- **FR-024**: System MUST NOT use `category: 'Layout'` for spacing findings.
- **FR-025**: System MUST NOT re-implement layout extraction — US-013.
- **FR-026**: System MUST NOT implement DB persistence, scoring, report UI.

### Key Entities

- **SpacingRuleConfig**: `allowedSpacingScale: number[]`, `maxSpacingDeltaPx`, `requireSymmetricPadding`, `paddingAllowedValues` (PROPOSED).
- **SpacingRuleInput**: `layout: LayoutDataset`, `config?: SpacingRuleConfig`.
- **SpacingRuleResult**: Success with findings or structured error.

## Non-Functional Requirements

### Performance

- **NFR-001**: Spacing rules for &lt;50 auto-layout containers SHOULD complete in under 1 second [ASSUMPTION].

### Reliability

- **NFR-002**: Empty or non-auto-layout dataset is valid success.
- **NFR-003**: Deterministic findings (BRD §8).

## Success Criteria *(mandatory)*

- **SC-001**: Labeled off-scale `itemSpacing` fixture produces ≥1 finding with `category: Spacing` (US-022 AC1).
- **SC-002**: Labeled inconsistent padding fixture produces ≥1 spacing finding (US-022 AC1).
- **SC-003**: Labeled cross-sibling spacing fixture produces ≥1 consistency finding (US-022 AC1).
- **SC-004**: 100% of spacing findings have `category: 'Spacing'` — zero use `Layout` (US-022 AC2).
- **SC-005**: `runRuleValidation()` merges spacing findings when layout dataset provided.
- **SC-006**: Worker integration demonstrates spacing findings in pipeline.
- **SC-007**: ≥80% coverage on spacing rule modules (GR-040).

## Confirmed Facts

- **CF-001**: US-013 **COMPLETE** — `LayoutEntry.autoLayout` with `itemSpacing`, `padding*`, `counterAxisSpacing`.
- **CF-002**: US-019 **COMPLETE** — orchestrator pattern; category literal Typography only today.
- **CF-003**: BRD §9 category 4 = **Spacing** — distinct from Layout (category 3).
- **CF-004**: BRD §7.5 lists spacing consistency under Layout section — findings still use Spacing category per §9.
- **CF-005**: No spacing validators or `rule-sets/spacing/v1.json` exist.

## Assumptions

- **A-001 (Non-blocking)**: Default spacing scale `[4, 8, 12, 16, 24, 32, 48]` px (PROPOSED).
- **A-002 (Non-blocking)**: Spacing validator is separate module from layout validator despite shared input (ADR-005).
- **A-003 (Non-blocking)**: JSON config satisfies A-07.

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| **US-013** | **COMPLETE** | Provides `LayoutDataset` with auto-layout fields |
| **US-021** | **PLANNED** | Sibling — shares dataset; distinct rules/category |
| **US-019** | **COMPLETE** | Orchestrator pattern |
| **US-035** | **COMPLETE** | Worker integration |

## Out Of Scope

- Alignment, grid, whitespace, responsive layout rules (US-021)
- Color, typography validators
- DB persistence, scoring, report UI
- Layout extraction changes

## Open Questions

- **OQ-01 (Non-blocking)**: Padding consistency — require symmetric padding or allow intentional asymmetry? [PROPOSED: flag only when asymmetric padding breaks `requireSymmetricPadding` config or off-scale values]
- **OQ-02 (Non-blocking)**: Compare spacing across different layout modes (HORIZONTAL vs VERTICAL siblings)? [PROPOSED: compare only among same parent children]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-009 | US-022 AC1–AC2 | BRD §7.5, §9 |
| FR-010–FR-015 | ADR-005 | Orchestrator |
| FR-016–FR-017 | US-035 | Worker |
| FR-018–FR-019 | GR-003, GR-004 | Types |
| FR-020–FR-022 | GR-040, GR-073 | Testing, docs |
| FR-023–FR-026 | Scope | PM mandate |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-013 | **Upstream** — LayoutDataset producer |
| US-021 | **Sibling** — same input; Layout category |
| US-019, US-020 | **Pattern/Sibling** — orchestrator |
| US-035 | **Integration** — worker |
