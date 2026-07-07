# Feature Specification: Validate Form UX Rules

**Feature Branch**: `024-validate-form-ux-rules`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- Form rules evaluate classified form and input field components within the linked frame subtree.
- Node-scoped classification only; no file-level frame discovery.
- **US-023 vs US-024 boundary**: Accessibility touch target rules apply to `input_field` under Accessibility category; form rules evaluate form UX patterns (labels, placeholders, states) under Forms category — distinct ruleIds and categories.
- **Label detection (PROPOSED)**: Heuristic association of sibling or ancestor text nodes to `input_field` classified components within `FormGrouping` context.

**Input**: User description: "As a Product Manager, I want the system to validate form design patterns so that I can ensure forms have proper labels, states, and validation messaging."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Detect Missing Label Violations (Priority: P1)

Given classified input field components within form groupings, the system evaluates whether each input has an associated visible label and produces findings when labels are missing.

**Why this priority**: Core MVP form rule capability (US-024 AC1; BRD §7.5 Forms — missing labels; BRD §9 category 6).

**Independent Test**: Provide fixture with `input_field` in `FormGrouping` without associated label text node; run form rules; verify finding with `ruleId` matching `forms.label.missing` and `category: Forms`.

**Acceptance Scenarios**:

1. **Given** classified input fields within a form grouping without associated label text, **When** form label rules execute, **Then** findings are generated for missing labels (US-024 AC1; BRD §7.5).
2. **Given** an input field with a sibling or ancestor text node matching label heuristics, **When** form label rules execute, **Then** no missing-label finding is generated (PROPOSED — positive control).
3. **Given** isolated `input_field` not in a form grouping, **When** form label rules execute, **Then** missing-label finding MAY still be generated for the individual field (PROPOSED).
4. **Given** a missing-label finding, **When** inspected, **Then** `componentRef.nodeId` references the `input_field` nodeId (ADR-013; PROPOSED).

---

### User Story 2 — Detect Improper Placeholder Usage (Priority: P1)

Given classified input fields, the system evaluates placeholder usage patterns and produces findings when placeholders are used as substitutes for labels.

**Why this priority**: US-024 AC1; BRD §7.5 Forms — improper placeholder usage.

**Independent Test**: Provide fixture with input using placeholder text but no label; run form rules; verify finding with `ruleId` matching `forms.placeholder.*`.

**Acceptance Scenarios**:

1. **Given** input fields with placeholder text but no associated label, **When** form placeholder rules execute, **Then** findings are generated for improper placeholder usage (US-024 AC1; BRD §7.5).
2. **Given** input fields with both label and placeholder, **When** placeholder rules execute, **Then** no improper-placeholder finding is generated (PROPOSED — positive control).
3. **Given** input without detectable placeholder or label signals, **When** rules execute, **Then** missing-label finding takes precedence; placeholder rule does not duplicate (PROPOSED).

---

### User Story 3 — Detect Missing Required Indicators (Priority: P1)

Given form groupings with input fields, the system evaluates whether required fields have visible required indicators and produces findings when indicators are missing.

**Why this priority**: US-024 AC1; BRD §7.5 Forms — missing required indicators.

**Independent Test**: Provide fixture with required-field heuristic signals (e.g., asterisk on sibling, "required" in name) absent on mandatory-looking fields; run form rules; verify finding with `ruleId` matching `forms.required_indicator.missing`.

**Acceptance Scenarios**:

1. **Given** form input fields identified as required by heuristic signals without visible required indicator, **When** form required-indicator rules execute, **Then** findings are generated (US-024 AC1; BRD §7.5; PROPOSED).
2. **Given** optional fields without required signals, **When** required-indicator rules execute, **Then** no required-indicator finding is generated (PROPOSED — positive control).

---

### User Story 4 — Detect Missing Error States (Priority: P1)

Given form groupings and component instances, the system evaluates whether input fields have defined error state variants and produces findings when error states are absent.

**Why this priority**: US-024 AC1; BRD §7.5 Forms — missing error states.

**Independent Test**: Provide fixture with input component instances lacking error variant; run form rules; verify finding with `ruleId` matching `forms.error_state.missing`.

**Acceptance Scenarios**:

1. **Given** input field component instances without error state variant in design system, **When** form error-state rules execute, **Then** findings are generated for missing error states (US-024 AC1; BRD §7.5; PROPOSED).
2. **Given** input instances with error variant defined on master component, **When** error-state rules execute, **Then** no missing-error-state finding is generated (PROPOSED — positive control via US-015 component metadata).

---

### User Story 5 — Detect Missing Validation Messaging (Priority: P1)

Given form groupings, the system evaluates whether forms include validation or helper messaging patterns and produces findings when validation messaging is absent.

**Why this priority**: US-024 AC1; BRD §7.5 Forms — missing validation messaging.

**Independent Test**: Provide fixture with form grouping containing inputs but no helper/error text patterns; run form rules; verify finding with `ruleId` matching `forms.validation_message.missing`.

**Acceptance Scenarios**:

1. **Given** form groupings with multiple input fields and no validation or helper messaging text patterns, **When** form validation-message rules execute, **Then** findings are generated (US-024 AC1; BRD §7.5; PROPOSED).
2. **Given** form with helper text nodes associated with inputs, **When** validation-message rules execute, **Then** no missing-validation-message finding at form level (PROPOSED — positive control).

---

### User Story 6 — Categorize Findings Under Forms (Priority: P1)

Every form rule violation produces a normalized finding categorized under Forms per BRD §9 category 6.

**Why this priority**: US-024 AC2; downstream scoring and report filtering depend on consistent category assignment.

**Independent Test**: Trigger any form rule violation; inspect finding payload; verify `category` equals `Forms` and `source` equals `rule_engine`.

**Acceptance Scenarios**:

1. **Given** a form rule violation, **When** a finding is created, **Then** it is categorized under `Forms` (US-024 AC2; BRD §9 category 6).
2. **Given** any form finding, **When** inspected, **Then** it includes normalized fields per ADR-013 (PROPOSED).
3. **Given** form findings from all five rule areas, **When** inspected, **Then** all use `category: 'Forms'` — never `Accessibility` or `Buttons` (US-024 AC2).

---

### User Story 7 — Consume Classification and Extraction Datasets (Priority: P1)

Form rules operate on `ComponentClassificationResult` with `FormGrouping` and `input_field` classifications, optionally joined with hierarchy and component instance metadata — without re-implementing classification.

**Why this priority**: US-024 depends on US-016; establishes form validator as downstream consumer per [component-classification-integration.md](../../docs/architecture/component-classification-integration.md).

**Independent Test**: Run classification on fixture, pass dataset to `runFormRules()`; verify all finding nodeIds exist in classification output.

**Acceptance Scenarios**:

1. **Given** `ComponentClassificationResult` with `formGroupings` and `input_field` classified components, **When** form rules run, **Then** rules evaluate members of form groupings and standalone input fields (US-016 dependency).
2. **Given** `FormGrouping` with `memberNodeIds` and optional `buttonNodeId`, **When** form rules run, **Then** submit button is not evaluated as input field for label rules (PROPOSED).
3. **Given** hierarchy and component instance data for label/placeholder heuristics, **When** form rules run, **Then** rules join by `nodeId` without duplicating classification (GR-004).

---

### User Story 8 — Register Form Validator in Orchestrator (Priority: P1)

The modular rule engine orchestrator registers the Forms category validator, merging form findings into the combined result.

**Why this priority**: ADR-005 plugin pattern; US-023 established classification-aware orchestrator extension.

**Independent Test**: Call `runRuleValidation()` with classification dataset; verify merged findings include Forms-category results.

**Acceptance Scenarios**:

1. **Given** `RuleValidationInput` with `classification` dataset, **When** `runRuleValidation()` executes, **Then** it delegates to `runFormRules()` and merges form findings (ADR-005; PROPOSED).
2. **Given** input without classification or zero input fields, **When** validation runs, **Then** form rules produce zero findings — not an error (PROPOSED).
3. **Given** extended `RuleFinding.category` union, **When** form findings are created, **Then** `category` is literal `'Forms'` (PROPOSED).

---

### User Story 9 — Wire Worker Rule Validation Stage (Priority: P1)

The async worker passes classification output to the rule engine so form rules execute in validation jobs.

**Why this priority**: US-035 pipeline integration; US-023 establishes classification wire — US-024 consumes it.

**Independent Test**: Run worker pipeline with form violation fixture; verify `ctx.ruleFindings` includes form findings.

**Acceptance Scenarios**:

1. **Given** `ctx.classification.dataset` with form groupings, **When** `RuleValidationStage` executes, **Then** form rules receive classification input (US-035).
2. **Given** successful rule validation, **When** stage completes, **Then** `ctx.ruleFindings` includes form findings merged with other categories (existing worker contract).

---

### User Story 10 — Versioned Form Rule Configuration (Priority: P2)

Form rule heuristics and thresholds are loaded from versioned JSON configuration (A-07).

**Independent Test**: Load form rule config v1; verify heuristic flags read from config.

**Acceptance Scenarios**:

1. **Given** `rule-sets/forms/v1.json`, **When** form rules execute, **Then** heuristic toggles and patterns are read from config (A-07; PROPOSED).
2. **Given** invalid config, **When** form rules initialize, **Then** structured error returned (PROPOSED).

---

### Edge Cases

- **Empty form groupings**: Form rules evaluate standalone `input_field` components only (PROPOSED).
- **No classification dataset**: Form rules skipped — zero findings (PROPOSED).
- **Duplicate label and placeholder violation**: Emit missing-label only; placeholder rule suppressed when label absent (PROPOSED).
- **Non-component input frames**: Heuristic classification from US-016 still eligible for form rules.

## Requirements *(mandatory)*

### Functional Requirements

**Form rule validators (`packages/rule-engine`)**

- **FR-001**: System MUST expose `runFormRules(input)` accepting classification dataset and optional hierarchy/component metadata plus form rule config.
- **FR-002**: System MUST evaluate classified `input_field` components for associated labels and produce findings when labels are missing (US-024 AC1; BRD §7.5).
- **FR-003**: System MUST evaluate input fields for placeholder-used-as-label patterns and produce findings for improper placeholder usage (US-024 AC1; BRD §7.5).
- **FR-004**: System MUST evaluate required field heuristics and produce findings when required indicators are missing (US-024 AC1; BRD §7.5; PROPOSED).
- **FR-005**: System MUST evaluate input component instances for error state variants and produce findings when error states are missing (US-024 AC1; BRD §7.5; PROPOSED).
- **FR-006**: System MUST evaluate form groupings for validation/helper messaging patterns and produce findings when validation messaging is absent (US-024 AC1; BRD §7.5; PROPOSED).
- **FR-007**: System MUST assign `category: 'Forms'` on every form finding (US-024 AC2; BRD §9 category 6).
- **FR-008**: System MUST populate ADR-013 normalized finding fields on each form finding (ADR-013; PROPOSED).
- **FR-009**: System MUST load form rule config from versioned JSON (`rule-sets/forms/v1.json`) (A-07; PROPOSED).
- **FR-010**: System MUST include `ruleId`, `ruleSetVersion`, and stable `id` on each finding (PROPOSED).

**Orchestrator API**

- **FR-011**: System MUST extend `RuleFinding.category` union to include `'Forms'` (PROPOSED — coordinate with US-023/US-025).
- **FR-012**: System MUST update `runRuleValidation()` to register and invoke form validator when classification present (ADR-005).
- **FR-013**: System MUST succeed with empty findings when classification has zero `input_field` components (PROPOSED).
- **FR-014**: System MUST NOT throw unhandled exceptions at package boundary (GR-022).

**Worker integration**

- **FR-015**: System MUST pass `ctx.classification?.dataset` to form rules via `runRuleValidation()` (US-035; builds on US-023 wire).
- **FR-016**: System MUST merge form findings into `ctx.ruleFindings` on success (existing worker contract).

**Types and exports**

- **FR-017**: System MUST export `runFormRules`, `loadFormConfig` from `@ux-validator/rule-engine`.
- **FR-018**: System MUST depend on `@ux-validator/component-classifier` for `FormGrouping`, `ClassifiedComponent` — no duplicate models (GR-004).

**Testing**

- **FR-019**: Form rule logic MUST have unit tests with labeled fixtures per violation type (GR-040).
- **FR-020**: Orchestrator and worker integration MUST have tests verifying form findings path (GR-041; PROPOSED).

**Documentation**

- **FR-021**: System MUST update `docs/architecture/rule-engine-integration.md` with form validator contract (GR-073).

**Boundaries**

- **FR-022**: System MUST NOT implement button rules — deferred to US-025.
- **FR-023**: System MUST NOT implement runtime form validation logic — design-time rules only.
- **FR-024**: System MUST NOT implement accessibility touch target on inputs under Forms category — owned by US-023 Accessibility category.

### Key Entities

- **FormRuleConfig**: Heuristic toggles — `labelSiblingSearchDepth`, `placeholderAsLabelForbidden`, `requiredNamePatterns`, `errorVariantNames` (PROPOSED).
- **FormRuleInput**: `classification: ComponentClassificationDataset`, `hierarchy?`, `components?`, `config?`.
- **FormRuleResult**: Success with `findings: RuleFinding[]` or structured error.

## Non-Functional Requirements

### Performance

- **NFR-001**: Form rule evaluation SHOULD complete in under 2 seconds per frame subtree [ASSUMPTION].

### Reliability

- **NFR-002**: Empty classification is valid — zero findings (PROPOSED).
- **NFR-003**: Deterministic findings for identical input and config (BRD §8).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Given missing-label fixture, form rules produce ≥1 finding with `category: Forms`, `ruleId: forms.label.missing` (US-024 AC1).
- **SC-002**: Given placeholder-as-label fixture, form rules produce ≥1 improper-placeholder finding (US-024 AC1).
- **SC-003**: Given each of required-indicator, error-state, validation-message violation fixtures, respective rules produce ≥1 finding (US-024 AC1).
- **SC-004**: 100% of form findings have `category: 'Forms'` (US-024 AC2).
- **SC-005**: `runRuleValidation()` merges form findings when classification provided (ADR-005).
- **SC-006**: Worker integration test demonstrates form findings in `ctx.ruleFindings` (US-035).
- **SC-007**: Unit tests ≥80% coverage on form rule modules (GR-040).

## Confirmed Facts

- **CF-001**: US-016 **COMPLETE** — `FormGrouping`, `input_field` classification, `classifyComponents()`.
- **CF-002**: US-035 **COMPLETE** — worker pipeline; `ctx.classification` available.
- **CF-003**: US-023 **PLANNED** — establishes classification wire to `runRuleValidation()`.
- **CF-004**: BRD §7.5 Forms: missing labels, improper placeholder, missing required indicators, missing error states, missing validation messaging.
- **CF-005**: BRD §9 category 6 = **Forms**.
- **CF-006**: ADR-005 modular rule engine; ADR-013 normalized findings.

## Assumptions

- **A-001 (Non-blocking)**: Label heuristic searches sibling text nodes within form container up to configured depth (PROPOSED).
- **A-002 (Non-blocking)**: Placeholder detection uses text override or child text node patterns from component instances (PROPOSED).
- **A-003 (Non-blocking)**: Error state detection uses component variant names from US-015 metadata when available (PROPOSED).
- **A-004 (Non-blocking)**: JSON config satisfies A-07 for MVP.

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| **US-016** | **COMPLETE** | FormGrouping + input_field classification |
| **US-035** | **COMPLETE** | Worker pipeline |
| **US-023** | **PLANNED** | Classification wire pattern |
| US-025 | **NOT COMPLETE** | Sibling — Buttons category |

## Out Of Scope

- Button UX rules (US-025)
- Runtime form validation
- Accessibility touch targets under Forms category (US-023)
- Scoring formula (US-033)

## Open Questions

- **OQ-01 (Non-blocking)**: Required field detection — name pattern only or asterisk sibling? [PROPOSED: both heuristics in v1.json]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-010 | US-024 AC1–AC2 | BRD §7.5, §9; ADR-013 |
| FR-011–FR-014 | ADR-005 | Orchestrator |
| FR-015–FR-016 | US-035 | Worker |
| FR-017–FR-024 | Scope | PM mandate |
| SC-001–SC-007 | Acceptance criteria | US-024 AC1–AC2 |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-016 | **Upstream** — classification |
| US-023 | **Sibling** — classification wire; Accessibility vs Forms boundary |
| US-025 | **Sibling** — Buttons category |
| US-035 | **Integration** — worker |
