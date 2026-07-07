# Feature Specification: Validate Button UX Rules

**Feature Branch**: `025-validate-button-ux-rules`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- Button rules evaluate classified `button` components within the linked frame subtree.
- **US-023 vs US-025 boundary**: Accessibility touch target rules flag undersized interactive elements under `category: Accessibility`; button rules evaluate CTA design patterns (visibility, radius consistency, states) under `category: Buttons` — distinct ruleIds. Size findings MAY coexist across categories with different semantics.
- **Variant detection (PROPOSED)**: Disabled and hover state rules use component variant metadata from US-015 when available; heuristic fallback via naming patterns.

**Input**: User description: "As a UI Designer, I want the system to validate button design patterns so that I can ensure CTAs are visible, appropriately sized, and consistently styled."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Detect Minimum Button Size Violations (Priority: P1)

Given classified button components with layout dimensions, the system evaluates minimum button size and produces findings when buttons fall below configured thresholds.

**Why this priority**: US-025 AC1; BRD §7.5 Buttons — minimum size.

**Independent Test**: Provide fixture with classified `button` whose layout width/height below configured minimum; run button rules; verify finding with `ruleId` matching `buttons.size.below_minimum` and `category: Buttons`.

**Acceptance Scenarios**:

1. **Given** classified buttons with layout dimensions below configured minimum button size, **When** button size rules execute, **Then** findings are generated (US-025 AC1; BRD §7.5).
2. **Given** buttons meeting minimum dimensions, **When** size rules execute, **Then** no size finding is generated (PROPOSED — positive control).
3. **Given** button without layout entry, **When** size rules execute, **Then** node skipped — best-effort (PROPOSED).

---

### User Story 2 — Detect CTA Visibility Issues (Priority: P1)

Given classified button components, the system evaluates CTA visibility (contrast against background, sufficient visual weight) and produces findings when CTAs lack visibility.

**Why this priority**: US-025 AC1; BRD §7.5 Buttons — CTA visibility.

**Independent Test**: Provide fixture with low-contrast or visually weak button; run button rules; verify finding with `ruleId` matching `buttons.cta.low_visibility`.

**Acceptance Scenarios**:

1. **Given** classified buttons with insufficient contrast against immediate background or low visual prominence, **When** CTA visibility rules execute, **Then** findings are generated (US-025 AC1; BRD §7.5; PROPOSED).
2. **Given** prominent CTA meeting visibility thresholds, **When** visibility rules execute, **Then** no visibility finding (PROPOSED — positive control).

---

### User Story 3 — Detect Radius Consistency Violations (Priority: P1)

Given multiple classified buttons in the frame subtree, the system evaluates corner radius consistency and produces findings when radius values are inconsistent across CTAs.

**Why this priority**: US-025 AC1; BRD §7.5 Buttons — radius consistency.

**Independent Test**: Provide fixture with buttons having mixed corner radii; run button rules; verify finding with `ruleId` matching `buttons.radius.inconsistent`.

**Acceptance Scenarios**:

1. **Given** multiple classified buttons with corner radii exceeding configured tolerance, **When** radius consistency rules execute, **Then** findings are generated (US-025 AC1; BRD §7.5; PROPOSED).
2. **Given** buttons with consistent radius values, **When** rules execute, **Then** no radius finding (PROPOSED — positive control).

---

### User Story 4 — Detect Missing Disabled State (Priority: P1)

Given classified button component instances, the system evaluates whether disabled state variants are defined and produces findings when disabled states are absent.

**Why this priority**: US-025 AC1; BRD §7.5 Buttons — disabled state definition.

**Independent Test**: Provide fixture with button instances lacking disabled variant; run button rules; verify finding with `ruleId` matching `buttons.state.disabled_missing`.

**Acceptance Scenarios**:

1. **Given** button component instances without disabled state variant, **When** disabled-state rules execute, **Then** findings are generated (US-025 AC1; BRD §7.5; PROPOSED).
2. **Given** buttons with disabled variant on master component, **When** rules execute, **Then** no disabled-state finding (PROPOSED — positive control via US-015).

---

### User Story 5 — Detect Missing Hover State (Priority: P1)

Given classified button component instances, the system evaluates whether hover state variants are defined and produces findings when hover states are absent.

**Why this priority**: US-025 AC1; BRD §7.5 Buttons — hover state definition.

**Independent Test**: Provide fixture with button instances lacking hover variant; run button rules; verify finding with `ruleId` matching `buttons.state.hover_missing`.

**Acceptance Scenarios**:

1. **Given** button component instances without hover state variant, **When** hover-state rules execute, **Then** findings are generated (US-025 AC1; BRD §7.5; PROPOSED).
2. **Given** buttons with hover variant defined, **When** rules execute, **Then** no hover-state finding (PROPOSED — positive control).

---

### User Story 6 — Categorize Findings Under Buttons (Priority: P1)

Every button rule violation produces a normalized finding categorized under Buttons per BRD §9 category 7.

**Why this priority**: US-025 AC2.

**Independent Test**: Trigger any button violation; verify `category: Buttons`.

**Acceptance Scenarios**:

1. **Given** a button rule violation, **When** a finding is created, **Then** it is categorized under `Buttons` (US-025 AC2; BRD §9 category 7).
2. **Given** all button rule findings, **When** inspected, **Then** `category` is always `'Buttons'` (US-025 AC2).

---

### User Story 7 — Consume Classification and Layout Datasets (Priority: P1)

Button rules operate on classified `button` components joined with `LayoutDataset` and optional component instance metadata.

**Independent Test**: Pass classification + layout to `runButtonRules()`; verify finding nodeIds in source datasets.

**Acceptance Scenarios**:

1. **Given** `ComponentClassificationResult` with `button` classified components, **When** button rules run, **Then** only `componentType: button` nodes are evaluated (US-016).
2. **Given** `LayoutDataset` entries joined by nodeId, **When** size and radius rules run, **Then** dimensions sourced from layout — not re-extracted (US-013).

---

### User Story 8 — Register Button Validator in Orchestrator (Priority: P1)

Register Buttons category validator in `runRuleValidation()` (ADR-005).

**Acceptance Scenarios**:

1. **Given** classification + layout datasets, **When** `runRuleValidation()` executes, **Then** it delegates to `runButtonRules()` and merges button findings (ADR-005).
2. **Given** zero classified buttons, **When** rules run, **Then** zero findings — not an error (PROPOSED).

---

### User Story 9 — Wire Worker Integration (Priority: P1)

Worker passes classification and layout to button rules via orchestrator (US-035; US-023 wire).

**Acceptance Scenarios**:

1. **Given** `ctx.classification` and `ctx.extraction.layout`, **When** `RuleValidationStage` runs, **Then** button rules receive required inputs.

---

### User Story 10 — Versioned Button Rule Configuration (Priority: P2)

Thresholds from `rule-sets/buttons/v1.json` (A-07).

**Acceptance Scenarios**:

1. **Given** config with `minButtonWidthPx`, `minButtonHeightPx`, `radiusTolerancePx`, **When** rules execute, **Then** thresholds read from config (A-07; PROPOSED).

---

### Edge Cases

- **Icon-only buttons**: Size evaluated on layout bounds; visibility uses fill contrast (PROPOSED).
- **Single button in frame**: Radius consistency rule produces zero findings (PROPOSED).
- **Heuristic-only buttons**: State rules use naming patterns when variant metadata absent.

## Requirements *(mandatory)*

### Functional Requirements

**Button rule validators**

- **FR-001**: System MUST expose `runButtonRules(input)` accepting classification, layout, optional colors/components, and button rule config.
- **FR-002**: System MUST evaluate classified buttons against layout dimensions for minimum size violations (US-025 AC1; BRD §7.5).
- **FR-003**: System MUST evaluate CTA visibility using contrast/prominence heuristics (US-025 AC1; BRD §7.5; PROPOSED).
- **FR-004**: System MUST evaluate corner radius consistency across classified buttons (US-025 AC1; BRD §7.5; PROPOSED).
- **FR-005**: System MUST evaluate button instances for disabled state variant presence (US-025 AC1; BRD §7.5; PROPOSED).
- **FR-006**: System MUST evaluate button instances for hover state variant presence (US-025 AC1; BRD §7.5; PROPOSED).
- **FR-007**: System MUST assign `category: 'Buttons'` on every button finding (US-025 AC2; BRD §9 category 7).
- **FR-008**: System MUST populate ADR-013 fields on each finding (ADR-013).
- **FR-009**: System MUST load config from `rule-sets/buttons/v1.json` (A-07).

**Orchestrator**

- **FR-010**: System MUST extend `RuleFinding.category` with `'Buttons'` (coordinate US-023/US-024).
- **FR-011**: System MUST register button validator in `runRuleValidation()` when classification present (ADR-005).
- **FR-012**: System MUST succeed with zero findings when no classified buttons (PROPOSED).

**Worker**

- **FR-013**: System MUST pass classification + layout via orchestrator (US-035).
- **FR-014**: System MUST merge button findings into `ctx.ruleFindings`.

**Testing & Docs**

- **FR-015**: Unit tests with labeled fixtures per rule (GR-040).
- **FR-016**: Integration tests for orchestrator and worker (GR-041).
- **FR-017**: Update `rule-engine-integration.md` (GR-073).

**Boundaries**

- **FR-018**: System MUST NOT implement navigation rules — US-026+.
- **FR-019**: System MUST NOT implement form rules — US-024.
- **FR-020**: Accessibility touch targets remain US-023 — not duplicated under Buttons unless size rule uses Buttons-specific thresholds.

### Key Entities

- **ButtonRuleConfig**: `minButtonWidthPx`, `minButtonHeightPx`, `radiusTolerancePx`, `disabledVariantNames`, `hoverVariantNames` (PROPOSED).
- **ButtonRuleInput**: `classification`, `layout`, `colors?`, `components?`, `config?`.

## Success Criteria

- **SC-001**: Size violation fixture → `buttons.size.below_minimum` finding (US-025 AC1).
- **SC-002**: Each of visibility, radius, disabled, hover rules produces findings on violation fixtures (US-025 AC1).
- **SC-003**: 100% `category: 'Buttons'` (US-025 AC2).
- **SC-004**: Orchestrator merge test passes (ADR-005).
- **SC-005**: Worker integration test passes (US-035).
- **SC-006**: ≥80% coverage on button modules (GR-040).

## Confirmed Facts

- **CF-001**: US-016 **COMPLETE** — `button` classification.
- **CF-002**: US-013 **COMPLETE** — `LayoutDataset` for dimensions.
- **CF-003**: US-012 **COMPLETE** — colors for CTA visibility contrast.
- **CF-004**: BRD §7.5 Buttons: min size, CTA visibility, radius consistency, disabled, hover.
- **CF-005**: BRD §9 category 7 = **Buttons**.

## Dependencies

| Dependency | Status |
|------------|--------|
| US-016 | **COMPLETE** |
| US-013 | **COMPLETE** |
| US-012 | **COMPLETE** (CTA visibility) |
| US-035 | **COMPLETE** |
| US-023 | **PLANNED** — classification wire |

## Out Of Scope

- Navigation rules (US-026+)
- Form rules (US-024)

## Requirement Traceability

| Requirement ID | Source |
| -------------- | ------ |
| FR-001–FR-009 | US-025 AC1–AC2; BRD §7.5, §9 |
| FR-010–FR-020 | ADR-005; scope |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-016 | Upstream classification |
| US-023 | Sibling — Accessibility touch target boundary |
| US-024 | Sibling — Forms category |
