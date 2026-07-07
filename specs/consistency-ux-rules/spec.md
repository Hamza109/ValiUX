# Feature Specification: Validate Consistency UX Rules

**Feature Branch**: `029-validate-consistency-ux-rules`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- Consistency rules evaluate **cross-cutting design-system coherence** using extracted variables, component instances/definitions, and classified components — not re-running per-category consistency checks already owned by Typography, Colors, Spacing, Navigation, or Buttons validators.
- **Backlog clarification resolved (PROPOSED v1)**: BRD §7.5 lists font/color/spacing consistency under Typography, Layout, and Color sections; BRD §9 category 11 requires a distinct **Consistency** scoring category. The rule engine provides a **cross-instance, token-aware baseline** via `consistency.*` rule family defined in this spec.
- **US-029 vs per-category `*.consistency.*` boundary**: `typography.consistency.*`, `color.consistency.*`, `spacing.consistency.*`, `navigation.consistency.*`, and `buttons.radius.inconsistent` remain under their respective categories. US-029 owns **system-wide** consistency across component instances, variable bindings, and classified component usage under `category: Consistency`.

**Input**: User description: "As a Design System Team member, I want the system to validate design consistency so that I can identify deviations from consistent patterns across components."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Detect Variable Token Mismatch Across Same Component Type (Priority: P1)

Given classified component instances of the same `componentType` with variable bindings on the same property path, the system evaluates whether instances resolve to consistent token values and produces findings when divergent bindings appear.

**Why this priority**: US-029 AC1; BRD §7.5 color/spacing consistency at design-system level; leverages US-015 variable bindings.

**Independent Test**: Provide fixture with two `button` instances of same master bound to different color variables on `fills`; run consistency rules; verify finding with `ruleId` `consistency.variable.token_mismatch` and `category: Consistency`.

**Acceptance Scenarios**:

1. **Given** classified instances sharing `componentType` with the same `propertyPath` bound to variables resolving to different values, **When** consistency rules execute, **Then** findings are generated with `ruleId` `consistency.variable.token_mismatch` (US-029 AC1; PROPOSED).
2. **Given** instances with matching resolved token values for the same property path, **When** consistency rules execute, **Then** no token-mismatch finding is generated (PROPOSED — positive control).
3. **Given** US-020 flags `color.consistency.mixed_values` on raw color entries, **When** consistency rules run, **Then** US-029 uses `consistency.variable.*` and `category: Consistency` — distinct from Colors category (US-020 boundary; PROPOSED).

---

### User Story 2 — Detect Component Override Drift (Priority: P1)

Given component instances referencing the same master definition, the system evaluates property overrides and produces findings when non-variant instances diverge beyond configured tolerance.

**Why this priority**: US-029 AC1; component usage consistency across instances (PROPOSED v1).

**Independent Test**: Provide fixture with two instances of same `componentId` with conflicting TEXT/BOOLEAN overrides; run consistency rules; verify finding with `ruleId` `consistency.component.override_drift`.

**Acceptance Scenarios**:

1. **Given** multiple instances of the same `componentId` with conflicting non-variant property overrides, **When** consistency rules execute, **Then** findings are generated with `ruleId` `consistency.component.override_drift` (US-029 AC1; PROPOSED).
2. **Given** instances differing only by allowed VARIANT properties, **When** consistency rules execute, **Then** no override-drift finding is generated (PROPOSED — positive control).

---

### User Story 3 — Detect Typography Application Inconsistency Across Classified Components (Priority: P1)

Given typography data joined to classified components by `nodeId`, the system evaluates whether instances of the same `componentType` apply consistent font family, size, and weight and produces findings when styling diverges.

**Why this priority**: US-029 AC1; typography consistency across components (BRD §7.5).

**Independent Test**: Provide fixture with two classified `button` instances using different font sizes; run consistency rules; verify finding with `ruleId` `consistency.typography.application_mismatch`.

**Acceptance Scenarios**:

1. **Given** classified components of the same `componentType` with typography deltas exceeding configured tolerance, **When** consistency rules execute, **Then** findings are generated with `ruleId` `consistency.typography.application_mismatch` (US-029 AC1; PROPOSED).
2. **Given** typography within tolerance for same-type instances, **When** consistency rules execute, **Then** no typography application finding is generated (PROPOSED — positive control).
3. **Given** US-019 flags `typography.consistency.mixed_families` within a role group, **When** both validators run, **Then** distinct ruleIds and categories — Typography vs Consistency (US-019 boundary).

---

### User Story 4 — Detect Color Application Inconsistency Across Classified Components (Priority: P1)

Given color entries and variable bindings joined to classified components, the system evaluates whether instances of the same `componentType` use consistent fill/stroke colors and produces findings when application diverges.

**Why this priority**: US-029 AC1; color consistency across component usage (BRD §7.5).

**Independent Test**: Provide fixture with two `badge` instances using different fill hex values; run consistency rules; verify finding with `ruleId` `consistency.color.application_mismatch`.

**Acceptance Scenarios**:

1. **Given** classified components of the same `componentType` with fill/stroke color deltas exceeding tolerance, **When** consistency rules execute, **Then** findings are generated with `ruleId` `consistency.color.application_mismatch` (US-029 AC1; PROPOSED).
2. **Given** matching color application across same-type instances, **When** consistency rules execute, **Then** no color application finding is generated (PROPOSED — positive control).

---

### User Story 5 — Detect Spacing Application Inconsistency Across Classified Components (Priority: P1)

Given layout data joined to classified components, the system evaluates whether instances of the same `componentType` use consistent padding and itemSpacing and produces findings when spacing application diverges.

**Why this priority**: US-029 AC1; spacing consistency across components (BRD §7.5).

**Independent Test**: Provide fixture with two `input_field` instances with different padding; run consistency rules; verify finding with `ruleId` `consistency.spacing.application_mismatch`.

**Acceptance Scenarios**:

1. **Given** classified components of the same `componentType` with padding or itemSpacing deltas exceeding tolerance, **When** consistency rules execute, **Then** findings are generated with `ruleId` `consistency.spacing.application_mismatch` (US-029 AC1; PROPOSED).
2. **Given** US-022 flags `spacing.consistency.sibling_mismatch` among layout siblings, **When** consistency rules run, **Then** US-029 targets same-type component instances — distinct scope and category (US-022 boundary; PROPOSED).

---

### User Story 6 — Detect Inconsistent Component Usage Patterns (Priority: P2)

Given classified components grouped by `componentType`, the system evaluates structural usage patterns (dimensions, corner radius, icon presence) and produces findings when same-type components appear with incompatible visual treatments.

**Why this priority**: US-029 AC1; component usage consistency (PROPOSED v1).

**Independent Test**: Provide fixture with `chip` instances at materially different heights; run consistency rules; verify finding with `ruleId` `consistency.component.usage_inconsistent`.

**Acceptance Scenarios**:

1. **Given** classified components of the same `componentType` with dimension or radius deltas exceeding tolerance, **When** consistency rules execute, **Then** findings are generated with `ruleId` `consistency.component.usage_inconsistent` (US-029 AC1; PROPOSED).
2. **Given** US-025 flags `buttons.radius.inconsistent`, **When** consistency rules run, **Then** button-specific radius rules remain `category: Buttons`; cross-type usage rules use `category: Consistency` (US-025 boundary; PROPOSED).

---

### User Story 7 — Categorize Findings Under Consistency (Priority: P1)

Every consistency rule violation produces a normalized finding categorized under Consistency per BRD §9 category 11.

**Why this priority**: US-029 AC2.

**Independent Test**: Trigger any consistency violation; verify `category: Consistency`.

**Acceptance Scenarios**:

1. **Given** a consistency rule violation, **When** a finding is created, **Then** it is categorized under `Consistency` (US-029 AC2; BRD §9 category 11).
2. **Given** all consistency findings, **When** inspected, **Then** `category` is always `'Consistency'` (US-029 AC2).

---

### User Story 8 — Consume Extraction and Classification Datasets (Priority: P1)

Consistency rules operate on `variablesComponents`, classification, typography, colors, and layout — without re-implementing extraction.

**Independent Test**: Pass required datasets to `runConsistencyRules()`; verify finding nodeIds trace to source datasets.

**Acceptance Scenarios**:

1. **Given** `VariablesComponentsDataset` with bindings and instances, **When** variable rules run, **Then** token evaluation uses `bindings` and `instances` (US-015).
2. **Given** `ComponentClassificationDataset`, **When** application rules run, **Then** instances grouped by `componentType` (US-016–US-018).
3. **Given** typography, colors, layout datasets, **When** application rules run, **Then** values joined by `nodeId` (US-011–US-013).

---

### User Story 9 — Register Consistency Validator in Orchestrator (Priority: P1)

Register Consistency category validator in `runRuleValidation()` (ADR-005).

**Acceptance Scenarios**:

1. **Given** `variablesComponents` and `classification` present, **When** `runRuleValidation()` executes, **Then** it delegates to `runConsistencyRules()` and merges consistency findings (ADR-005).
2. **Given** missing `variablesComponents` or `classification`, **When** rules run, **Then** consistency validator skipped or zero findings — not an error (PROPOSED).

---

### User Story 10 — Wire Worker Integration (Priority: P1)

Worker passes extraction and classification to consistency rules via orchestrator (US-035).

**Acceptance Scenarios**:

1. **Given** `ctx.extraction.variablesComponents`, `ctx.classification`, and related extraction slices, **When** `RuleValidationStage` runs, **Then** consistency rules receive required inputs.

---

### User Story 11 — Versioned Consistency Rule Configuration (Priority: P2)

Thresholds from `rule-sets/consistency/v1.json` (A-07).

**Acceptance Scenarios**:

1. **Given** config with tolerances for typography, color, spacing, and dimension deltas, **When** rules execute, **Then** thresholds read from config (A-07; PROPOSED).

---

### Edge Cases

- **Single instance of component type**: No cross-instance comparison — zero findings (PROPOSED).
- **Unresolved variable bindings** (`resolvedValue` absent): Skip token comparison for that binding; document limitation (PROPOSED; OQ-01 enrichment deferred).
- **Masters outside subtree**: Compare instances by `componentId` only — definitions may be partial (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Consistency rule validators**

- **FR-001**: System MUST expose `runConsistencyRules(input)` accepting `variablesComponents`, `classification`, typography, colors, layout, and consistency rule config.
- **FR-002**: System MUST evaluate variable bindings for token mismatch across same-type instances (US-029 AC1; PROPOSED).
- **FR-003**: System MUST evaluate component property overrides for drift across same-master instances (US-029 AC1; PROPOSED).
- **FR-004**: System MUST evaluate typography application consistency across classified same-type instances (US-029 AC1; PROPOSED).
- **FR-005**: System MUST evaluate color application consistency across classified same-type instances (US-029 AC1; PROPOSED).
- **FR-006**: System MUST evaluate spacing application consistency across classified same-type instances (US-029 AC1; PROPOSED).
- **FR-007**: System MUST evaluate component usage pattern consistency (dimensions, radius) across same-type instances (US-029 AC1; PROPOSED).
- **FR-008**: System MUST assign `category: 'Consistency'` on every consistency finding (US-029 AC2; BRD §9 category 11).
- **FR-009**: System MUST populate ADR-013 fields on each finding (ADR-013).
- **FR-010**: System MUST load config from `rule-sets/consistency/v1.json` (A-07).

**Orchestrator**

- **FR-011**: System MUST extend `RuleFinding.category` with `'Consistency'`.
- **FR-012**: System MUST register consistency validator in `runRuleValidation()` when `variablesComponents` and `classification` present (ADR-005).
- **FR-013**: System MUST succeed with zero findings when insufficient instances for comparison (PROPOSED).

**Worker**

- **FR-014**: System MUST pass extraction + classification via orchestrator (US-035).
- **FR-015**: System MUST merge consistency findings into `ctx.ruleFindings`.

**Testing & Docs**

- **FR-016**: Unit tests with labeled fixtures per rule (GR-040).
- **FR-017**: Integration tests for orchestrator and worker (GR-041).
- **FR-018**: Update `rule-engine-integration.md` (GR-073).

**Boundaries**

- **FR-019**: System MUST NOT re-emit per-category `typography.consistency.*`, `color.consistency.*`, or `spacing.consistency.*` findings under Consistency category.
- **FR-020**: System MUST NOT duplicate navigation or button category-specific consistency rules.
- **FR-021**: System MUST NOT implement UX heuristic meta-patterns — US-030.

### Key Entities

- **ConsistencyRuleConfig**: typography/color/spacing/dimension tolerances, variant property allowlist, minimum instance count for comparison (PROPOSED).
- **ConsistencyRuleInput**: `variablesComponents`, `classification`, optional `typography`, `colors`, `layout`, `config?`.

### PROPOSED v1 Rule IDs

| Rule ID | Area |
|---------|------|
| `consistency.variable.token_mismatch` | Variable/token binding |
| `consistency.component.override_drift` | Component instance overrides |
| `consistency.typography.application_mismatch` | Typography across instances |
| `consistency.color.application_mismatch` | Color across instances |
| `consistency.spacing.application_mismatch` | Spacing across instances |
| `consistency.component.usage_inconsistent` | Component usage patterns |

## Success Criteria

- **SC-001**: Token mismatch fixture → `consistency.variable.token_mismatch` finding (US-029 AC1).
- **SC-002**: Each application rule produces findings on violation fixtures (US-029 AC1).
- **SC-003**: 100% `category: 'Consistency'` (US-029 AC2).
- **SC-004**: Orchestrator merge test passes (ADR-005).
- **SC-005**: Worker integration test passes (US-035).
- **SC-006**: ≥80% coverage on consistency modules (GR-040).

## Confirmed Facts

- **CF-001**: US-015 **COMPLETE** — `VariablesComponentsDataset` with bindings, instances, definitions.
- **CF-002**: US-016–US-018 **COMPLETE** — classified components by type.
- **CF-003**: US-011–US-013 **COMPLETE** — typography, colors, layout for application joins.
- **CF-004**: BRD §9 category 11 = **Consistency**.
- **CF-005**: BRD §3 — improve design consistency (business objective).
- **CF-006**: US-035 **COMPLETE** — worker pipeline passes `variablesComponents` and classification.
- **CF-007**: Per-category `*.consistency.*` rules already exist under Typography, Colors, Spacing, Navigation, Buttons — **Verified** in `packages/rule-engine`.

## Dependencies

| Dependency | Status |
|------------|--------|
| US-015 | **COMPLETE** |
| US-016–US-018 | **COMPLETE** |
| US-035 | **COMPLETE** |
| US-019–US-028 | **COMPLETE** — boundary reference for per-category consistency |

## Out Of Scope

- AI-driven consistency analysis (US-031)
- UX heuristic anti-patterns (US-030)
- File-level Figma Variables API enrichment (OQ-01 — optional future)
- Re-scoring or migrating existing per-category consistency findings

## Requirement Traceability

| Requirement ID | Source |
| -------------- | ------ |
| FR-001–FR-010 | US-029 AC1–AC2; BRD §3, §7.5, §9; PROPOSED v1 |
| FR-011–FR-021 | ADR-005; scope boundaries |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-019 | Sibling — `typography.consistency.*` stays Typography |
| US-020 | Sibling — `color.consistency.*` stays Colors |
| US-022 | Sibling — `spacing.consistency.*` stays Spacing |
| US-025 | Sibling — button radius stays Buttons |
| US-026 | Sibling — `navigation.consistency.*` stays Navigation |
| US-030 | Downstream sibling — heuristics category |
| US-031 | Downstream — AI may complement cross-cutting gaps |
