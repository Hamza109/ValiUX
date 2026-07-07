# Feature Specification: Validate Layout UX Rules

**Feature Branch**: `021-validate-layout-ux-rules`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- Rules evaluate layout within the linked frame subtree (`LayoutDataset.rootNodeId`).
- Node-scoped extraction only; no file-level frame discovery.
- **US-021 vs US-022 boundary**: US-021 owns alignment, grid consistency, whitespace, and responsive layout indicators with `category: 'Layout'`. Spacing consistency (`itemSpacing`, padding values) is owned by US-022 with `category: 'Spacing'`.

**Input**: User description: "As a Product Designer, I want the system to validate layout alignment and structure so that I can identify misalignment and grid inconsistencies."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Detect Alignment and Grid Consistency Violations (Priority: P1)

Given extracted layout data within the target frame subtree, the system evaluates alignment and grid consistency — producing findings when elements are misaligned or break implied grid structure.

**Why this priority**: Core MVP rule capability (US-021 AC1; BRD §7.5 Layout — alignment, grid consistency; BRD §9 category 3).

**Independent Test**: Provide labeled layout fixture with sibling nodes misaligned on primary axis and off-grid positions; run layout rules; verify findings for alignment and grid consistency with `category: Layout`.

**Acceptance Scenarios**:

1. **Given** extracted layout data with sibling elements misaligned beyond configured tolerance, **When** layout rules execute, **Then** findings are generated for alignment violations (US-021 AC1; BRD §7.5).
2. **Given** extracted layout data with elements positioned off an implied grid, **When** layout rules execute, **Then** findings are generated for grid consistency violations (US-021 AC1; BRD §7.5; PROPOSED).
3. **Given** a well-aligned grid fixture, **When** layout rules execute, **Then** no alignment or grid findings are generated (PROPOSED — positive control).
4. **Given** an alignment finding, **When** inspected, **Then** it references affected node via `componentRef.nodeId` matching a `LayoutEntry.nodeId` (ADR-013; PROPOSED).

---

### User Story 2 — Detect Whitespace Issues (Priority: P1)

Given extracted layout geometry, the system evaluates whitespace distribution and produces findings when excessive or insufficient whitespace disrupts visual structure.

**Why this priority**: US-021 AC1; BRD §7.5 Layout — whitespace; distinct from spacing-value consistency (US-022).

**Independent Test**: Provide labeled fixture with overlapping elements or abnormally tight clusters; run layout rules; verify whitespace findings with `category: Layout`.

**Acceptance Scenarios**:

1. **Given** layout entries with overlapping bounding boxes or negative effective gaps, **When** layout rules execute, **Then** findings are generated for whitespace violations (US-021 AC1; BRD §7.5; PROPOSED).
2. **Given** layout entries with excessive isolated gaps between related siblings, **When** layout rules execute, **Then** findings may be generated for whitespace imbalance (PROPOSED — heuristic threshold in config).
3. **Given** whitespace findings, **When** categorized, **Then** they use `category: 'Layout'` — not `Spacing` (US-021 vs US-022 boundary).

---

### User Story 3 — Detect Responsive Layout Indicator Issues (Priority: P1)

Given layout elements with constraints and sizing modes, the system evaluates responsive layout indicators and produces findings when constraint configuration is problematic.

**Why this priority**: US-021 AC2; BRD §7.5 Layout — responsive layout indicators.

**Independent Test**: Provide labeled fixture with conflicting constraints (e.g., LEFT+RIGHT stretch without fill sizing) or missing constraints on resizable containers; run layout rules; verify responsive indicator findings.

**Acceptance Scenarios**:

1. **Given** layout elements with responsive indicators (`constraints`, `layoutSizingHorizontal`, `layoutSizingVertical`), **When** layout rules execute, **Then** findings are generated for responsive layout indicator issues (US-021 AC2; BRD §7.5).
2. **Given** a child with `layoutGrow` in auto-layout but parent `layoutMode: NONE`, **When** layout rules execute, **Then** a finding flags inconsistent responsive participation (PROPOSED).
3. **Given** nodes without constraints in a resizable frame context, **When** layout rules execute, **Then** findings may flag missing constraint configuration per config policy (PROPOSED).

---

### User Story 4 — Categorize Findings Under Layout (Priority: P1)

Every layout rule violation produces a normalized finding categorized under Layout per BRD §9.

**Why this priority**: US-021 AC3; downstream scoring and reporting depend on consistent category assignment.

**Independent Test**: Trigger any layout rule violation; verify `category` equals `Layout` and `source` equals `rule_engine`.

**Acceptance Scenarios**:

1. **Given** a layout rule violation, **When** a finding is created, **Then** it is categorized under `Layout` (US-021 AC3; BRD §9 category 3).
2. **Given** any layout finding, **When** inspected, **Then** it includes ADR-013 normalized fields (PROPOSED).
3. **Given** spacing-value violations (uneven `itemSpacing`), **When** evaluated, **Then** they are **not** produced by US-021 — deferred to US-022 `category: Spacing` (scope boundary).

---

### User Story 5 — Consume Extracted Layout Dataset (Priority: P1)

Layout rules operate on `LayoutDataset` from `@ux-validator/design-extractor` without re-implementing extraction.

**Why this priority**: US-021 depends on US-013; downstream consumer per [design-extraction-integration.md](../../docs/architecture/design-extraction-integration.md).

**Independent Test**: Pass `LayoutDataset` to `runLayoutRules()`; verify finding node IDs exist in dataset `entries`.

**Acceptance Scenarios**:

1. **Given** a successful `DesignExtractionResult` with `layout` dataset, **When** layout rules run, **Then** input comprises `LayoutDataset` with `LayoutEntry` records (US-013 dependency).
2. **Given** `LayoutDataset.rootNodeId`, **When** rules evaluate entries, **Then** only layout within linked frame subtree is evaluated (validation entry workflow).
3. **Given** shared types from design-extractor, **When** rule engine imports layout types, **Then** no circular dependency (GR-004).

---

### User Story 6 — Register Layout Validator in Orchestrator (Priority: P1)

The rule engine orchestrator registers the layout category validator, merging layout findings with typography and color results.

**Why this priority**: ADR-005 plugin pattern; extends US-019/US-020 orchestrator.

**Independent Test**: Call `runRuleValidation()` with layout dataset; verify layout findings merged; spacing rules not invoked.

**Acceptance Scenarios**:

1. **Given** extended `RuleValidationInput` with optional `layout: LayoutDataset`, **When** `runRuleValidation()` executes, **Then** it delegates to `runLayoutRules()` and merges findings (ADR-005; PROPOSED).
2. **Given** input without layout dataset, **When** validation runs, **Then** layout rules are skipped — other categories still run (PROPOSED).
3. **Given** `RuleFinding.category` union, **When** layout findings created, **Then** `category` is `'Layout'` (PROPOSED).

---

### User Story 7 — Wire Worker Rule Validation Stage (Priority: P1)

The worker `rule_validation` stage passes extracted layout data to the rule engine.

**Why this priority**: US-035 pipeline integration.

**Independent Test**: Run worker pipeline with layout violation fixture; verify layout findings in `ctx.ruleFindings`.

**Acceptance Scenarios**:

1. **Given** `PipelineContext.extraction` containing `layout` dataset, **When** `RuleValidationStage` executes, **Then** it passes `layout` to `runRuleValidation()` (US-035).
2. **Given** successful validation, **When** stage completes, **Then** `ctx.ruleFindings` includes layout findings merged with other categories.

---

### User Story 8 — Succeed with Empty Layout Dataset (Priority: P2)

Designs without layout metadata must not fail rule validation when layout dataset is empty.

**Independent Test**: Empty `LayoutDataset`; run layout rules; verify `{ success: true, findings: [] }`.

**Acceptance Scenarios**:

1. **Given** empty layout dataset, **When** layout rules execute, **Then** success with zero findings (US-013 posture).
2. **Given** empty layout dataset, **When** worker stage runs, **Then** stage completes with zero layout findings.

---

### User Story 9 — Versioned Layout Rule Thresholds (Priority: P2)

Layout rule thresholds load from versioned JSON config (A-07).

**Independent Test**: Change alignment tolerance in config; verify finding presence changes deterministically.

**Acceptance Scenarios**:

1. **Given** versioned layout config at `rule-sets/layout/v1.json`, **When** rules execute, **Then** thresholds (alignment px tolerance, grid step, whitespace min gap) read from config (A-07; PROPOSED).
2. **Given** invalid config, **When** layout rules initialize, **Then** structured error returned (PROPOSED).

---

### Edge Cases

- **Hidden/invisible layers**: Evaluate if present in dataset (PROPOSED).
- **Rotated nodes**: Use bounding box from extraction; rotation-specific rules deferred (US-013 OQ-01).
- **Nested auto-layout**: Parent and child entries evaluated independently (PROPOSED).
- **Zero-size bounding boxes**: Skip or flag per config (US-013 OQ-02).
- **layoutMode NONE**: Alignment/grid rules use absolute positions; auto-layout alignment rules skip (PROPOSED).
- **Component instances**: Evaluate INSTANCE subtree entries from extraction (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Layout rule validators (`packages/rule-engine`)**

- **FR-001**: System MUST expose `runLayoutRules(input)` accepting `LayoutDataset` and optional layout rule config.
- **FR-002**: System MUST evaluate alignment and produce findings when sibling elements exceed configured alignment tolerance (US-021 AC1; BRD §7.5).
- **FR-003**: System MUST evaluate grid consistency and produce findings when positions deviate from implied grid step (US-021 AC1; BRD §7.5; PROPOSED).
- **FR-004**: System MUST evaluate whitespace and produce findings for overlap or abnormal gap patterns (US-021 AC1; BRD §7.5; PROPOSED).
- **FR-005**: System MUST evaluate responsive layout indicators and produce findings for constraint/sizing issues (US-021 AC2; BRD §7.5).
- **FR-006**: System MUST assign `category: 'Layout'` on every layout finding (US-021 AC3; BRD §9 category 3).
- **FR-007**: System MUST populate ADR-013 normalized finding fields (ADR-013; PROPOSED).
- **FR-008**: System MUST load layout thresholds from versioned JSON config (A-07; `rule-sets/layout/v1.json`).
- **FR-009**: System MUST include `ruleId`, `ruleSetVersion`, stable `id` on each finding.

**Orchestrator API**

- **FR-010**: System MUST extend `RuleValidationInput` with optional `layout: LayoutDataset`.
- **FR-011**: System MUST extend `RuleFinding.category` union to include `'Layout'` (cross-story with US-020/US-022).
- **FR-012**: System MUST register `runLayoutRules` in `runRuleValidation()` plugin registry (ADR-005).
- **FR-013**: System MUST return structured error when layout input present but invalid (GR-012).
- **FR-014**: System MUST NOT throw at package boundary (GR-022).
- **FR-015**: System MUST succeed with empty findings when `LayoutDataset.entries` is empty.

**Worker integration**

- **FR-016**: System MUST pass `ctx.extraction.layout` to `runRuleValidation()` (US-035).
- **FR-017**: System MUST merge layout findings into `ctx.ruleFindings`.
- **FR-018**: System MUST fail stage on layout validation failure (PROPOSED).

**Types and exports**

- **FR-019**: System MUST export `runLayoutRules`, `loadLayoutConfig` from `@ux-validator/rule-engine`.
- **FR-020**: System MUST import `LayoutDataset`, `LayoutEntry`, `LayoutConstraints`, `AutoLayoutProperties` from design-extractor (GR-003, GR-004).

**Testing**

- **FR-021**: Layout rule logic MUST have unit tests with labeled fixtures (GR-040).
- **FR-022**: Unit tests MUST use fixture JSON — no live Figma API.
- **FR-023**: Orchestrator/worker integration tests for layout findings path (GR-041; PROPOSED).

**Documentation**

- **FR-024**: System MUST update `rule-engine-integration.md` with layout validator contract (GR-073).
- **FR-025**: System MUST cross-link US-021 in `design-extraction-integration.md` (GR-073).

**Boundaries**

- **FR-026**: System MUST NOT implement spacing consistency rules (`itemSpacing`, padding value checks) — US-022 owns `category: Spacing`.
- **FR-027**: System MUST NOT implement color or typography validators.
- **FR-028**: System MUST NOT implement DB persistence, scoring, report UI, AI review.
- **FR-029**: System MUST NOT re-implement layout extraction — US-013.

### Key Entities

- **LayoutRuleConfig**: `alignmentTolerancePx`, `gridStepPx`, `minWhitespaceGapPx`, `responsiveConstraintPolicies` (PROPOSED).
- **LayoutRuleInput**: `layout: LayoutDataset`, `config?: LayoutRuleConfig`.
- **LayoutRuleResult**: Success with findings or structured error.

## Non-Functional Requirements

### Performance

- **NFR-001**: Layout rules for &lt;100 entries SHOULD complete in under 2 seconds [ASSUMPTION].

### Reliability

- **NFR-002**: Empty layout dataset is valid success (US-013 posture).
- **NFR-003**: Deterministic findings for identical input/config (BRD §8).
- **NFR-004**: No unhandled exceptions at package boundary (GR-022).

## Success Criteria *(mandatory)*

- **SC-001**: Labeled alignment fixture produces ≥1 alignment finding with `category: Layout` (US-021 AC1).
- **SC-002**: Labeled grid fixture produces ≥1 grid finding (US-021 AC1).
- **SC-003**: Labeled whitespace fixture produces ≥1 whitespace finding (US-021 AC1).
- **SC-004**: Labeled responsive fixture produces ≥1 responsive indicator finding (US-021 AC2).
- **SC-005**: 100% of layout findings have `category: 'Layout'` (US-021 AC3).
- **SC-006**: `runRuleValidation()` merges layout findings when layout dataset provided.
- **SC-007**: Worker integration test demonstrates layout findings in pipeline context.
- **SC-008**: ≥80% coverage on layout rule modules (GR-040).

## Confirmed Facts

- **CF-001**: US-013 **COMPLETE** — `LayoutDataset`, `LayoutEntry`, `AutoLayoutProperties`, `LayoutConstraints` in design-extractor.
- **CF-002**: US-019 **COMPLETE** — typography orchestrator pattern; `RuleFinding.category` is `'Typography'` literal today.
- **CF-003**: US-035 **COMPLETE** — worker passes typography only; not `layout`.
- **CF-004**: No layout validators or `rule-sets/layout/v1.json` exist.
- **CF-005**: BRD §7.5 Layout includes alignment, grid consistency, whitespace, responsive indicators, spacing consistency (spacing → US-022).
- **CF-006**: BRD §9 category 3 = **Layout**; category 4 = **Spacing** (distinct).

## Assumptions

- **A-001 (Non-blocking)**: Implied grid step defaults to 8px if not configured (PROPOSED).
- **A-002 (Non-blocking)**: Alignment tolerance 1px default for pixel-perfect designs (PROPOSED).
- **A-003 (Non-blocking)**: JSON config satisfies A-07; DB deferred.
- **A-004 (Non-blocking)**: Whitespace rules use bounding-box geometry — not auto-layout spacing values (US-022 scope).

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| **US-013** | **COMPLETE** | Provides `LayoutDataset` |
| **US-019** | **COMPLETE** | Orchestrator pattern |
| **US-020** | **PLANNED** | Sibling — shared category union extension |
| **US-035** | **COMPLETE** | Worker integration |
| US-022 | **PLANNED** | Sibling — spacing uses same LayoutDataset |

## Out Of Scope

- Spacing consistency (`itemSpacing`, padding value rules) — US-022
- Color, typography validators
- DB persistence, scoring, report UI, AI review
- Layout extraction changes (US-013)

## Open Questions

- **OQ-01 (Non-blocking)**: Grid inference — fixed 8px grid vs detect from dominant positions? [PROPOSED: configurable `gridStepPx` with dominant-position clustering fallback]
- **OQ-02 (Non-blocking)**: Responsive rules — which constraint combinations are violations? [PROPOSED: document in v1.json `responsivePolicies` array]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-009 | US-021 AC1–AC3 | BRD §7.5, §9 |
| FR-010–FR-015 | ADR-005 | Orchestrator extension |
| FR-016–FR-018 | US-035 | Worker integration |
| FR-019–FR-020 | GR-003, GR-004 | Module boundaries |
| FR-021–FR-023 | GR-040, GR-041 | Testing |
| FR-024–FR-025 | GR-073 | Documentation |
| FR-026–FR-029 | Scope | PM mandate |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-013 | **Upstream** — `LayoutDataset` |
| US-019, US-020 | **Pattern/Sibling** — orchestrator extension |
| US-022 | **Sibling** — spacing shares LayoutDataset; distinct category |
| US-035 | **Integration** — worker wire |
