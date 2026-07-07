# Feature Specification: Validate Accessibility UX Rules

**Feature Branch**: `023-validate-accessibility-ux-rules`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- Rules evaluate accessibility concerns within the linked frame subtree (`rootNodeId` from extraction/classification provenance).
- Node-scoped extraction only; no file-level frame discovery.
- **US-020 vs US-023 boundary (Option A+C — CONFIRMED)**: US-020 continues to emit contrast findings with `category: 'Colors'` and `ruleId: color.contrast.below_wcag_aa`. US-023 **additionally** re-evaluates the same `ColorDataset.contrastPairs` and emits parallel findings with `category: 'Accessibility'` and distinct `ruleId` values (`accessibility.contrast.*`). US-023 also adds non-contrast accessibility rules (touch target minimum size, minimum body text size). US-033 Accessibility score consumes **Accessibility** category findings only — not Colors-category contrast duplicates.
- **US-019 vs US-023 typography boundary**: Typography rules own font hierarchy, scale consistency, and style usage (BRD §9 category 1). Accessibility rules own minimum readable text size thresholds for body/content text detectable from extraction — not full typography system validation.

**Input**: User description: "As a QA Team member, I want the system to validate accessibility-related design properties so that accessibility issues are discovered before development."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Detect Contrast Violations Under Accessibility Category (Priority: P1)

Given extracted color contrast pairs and typography context within the target frame subtree, the system evaluates contrast ratios for accessibility compliance and produces findings categorized under Accessibility — distinct from Colors-category contrast findings from US-020.

**Why this priority**: Resolves backlog `[NEEDS CLARIFICATION]` for accessibility rules beyond contrast; BRD §9 category 5 requires Accessibility findings; supports Accessibility score (BRD §7.7).

**Independent Test**: Provide labeled fixture with `contrastPairs` below WCAG AA threshold; run accessibility rules; verify ≥1 finding with `category: Accessibility` and `ruleId` matching `accessibility.contrast.*` — not `color.contrast.*`.

**Acceptance Scenarios**:

1. **Given** text and background color pairs from `ColorDataset.contrastPairs`, **When** accessibility contrast rules execute, **Then** findings are generated for contrast ratio violations below configured WCAG threshold with `category: Accessibility` (US-023 AC1; BRD §7.5; stakeholder Option A).
2. **Given** the same contrast violation evaluated by US-020 color rules, **When** both validators run, **Then** US-020 produces `category: Colors` finding and US-023 produces separate `category: Accessibility` finding with distinct `ruleId` values — no category collision (US-020 vs US-023 boundary).
3. **Given** a contrast pair meeting WCAG AA ratio, **When** accessibility contrast rules execute, **Then** no accessibility contrast finding is generated for that pair (PROPOSED — positive control).
4. **Given** an accessibility contrast finding, **When** inspected, **Then** it references the text node via `componentRef.nodeId` matching `ContrastPair.textNodeId` (ADR-013; PROPOSED).

---

### User Story 2 — Detect Touch Target Size Violations (Priority: P1)

Given classified interactive components (buttons, input fields) and layout dimensions, the system evaluates minimum touch target size and produces accessibility findings when interactive elements fall below configured thresholds.

**Why this priority**: US-023 AC1 — accessibility violations detectable from design properties; A-07 includes touch target checks; WCAG-adjacent 44×44px minimum (PROPOSED).

**Independent Test**: Provide fixture with classified `button` or `input_field` components whose `LayoutEntry` width or height is below 44px; run accessibility rules; verify finding with `ruleId` matching `accessibility.touch_target.*` and `category: Accessibility`.

**Acceptance Scenarios**:

1. **Given** classified interactive components (`button`, `input_field`) with layout dimensions below configured minimum touch target size, **When** accessibility touch target rules execute, **Then** findings are generated with `category: Accessibility` (US-023 AC1; A-07; PROPOSED).
2. **Given** an interactive component meeting minimum width and height, **When** touch target rules execute, **Then** no touch target finding is generated (PROPOSED — positive control).
3. **Given** layout dataset without dimensions for a classified interactive node, **When** touch target rules execute, **Then** the node is skipped — best-effort, no crash (PROPOSED).
4. **Given** touch target violation on a classified button, **When** US-025 button size rules run later, **Then** button rules MAY also flag size — categories differ (`Accessibility` vs `Buttons`) and ruleIds differ (US-025 boundary — PROPOSED).

---

### User Story 3 — Detect Minimum Text Size Accessibility Violations (Priority: P1)

Given extracted typography data, the system evaluates whether body/content text sizes meet minimum accessibility thresholds and produces findings when text is too small for readable access.

**Why this priority**: Resolves backlog clarification for accessibility-detectable properties beyond contrast; complements US-019 typography rules with accessibility-specific minimum size gate.

**Independent Test**: Provide fixture with typography entries below configured minimum body text size (e.g., 12px); run accessibility rules; verify finding with `ruleId` matching `accessibility.text_size.*` and `category: Accessibility`.

**Acceptance Scenarios**:

1. **Given** typography entries for body/content text below configured minimum accessible font size, **When** accessibility text size rules execute, **Then** findings are generated with `category: Accessibility` (US-023 AC1; PROPOSED).
2. **Given** heading or display text below body minimum but above decorative threshold, **When** rules execute, **Then** heading sizes are excluded per configured role allowlist — no false positive on intentional display typography (US-019 boundary; PROPOSED).
3. **Given** typography entries meeting minimum size, **When** accessibility text size rules execute, **Then** no text size finding is generated (PROPOSED — positive control).

---

### User Story 4 — Categorize Findings Under Accessibility (Priority: P1)

Every accessibility rule violation produces a normalized finding categorized under Accessibility per BRD §9 category 5.

**Why this priority**: US-023 AC2; downstream Accessibility score (US-033), AI review grounding (ADR-006), and report filtering depend on consistent category assignment.

**Independent Test**: Trigger any accessibility rule violation; inspect finding payload; verify `category` equals `Accessibility` and `source` equals `rule_engine`.

**Acceptance Scenarios**:

1. **Given** an accessibility rule violation, **When** a finding is created, **Then** it is categorized under `Accessibility` (US-023 AC2; BRD §9 category 5).
2. **Given** any accessibility finding, **When** inspected, **Then** it includes normalized fields per ADR-013: category, severity, description, reason, recommendation, impact, component reference (PROPOSED).
3. **Given** accessibility findings from contrast, touch target, and text size rules, **When** inspected, **Then** all use `category: 'Accessibility'` — never `Colors`, `Typography`, `Buttons`, or `Forms` (US-023 AC2).

---

### User Story 5 — Consume Extraction and Classification Datasets (Priority: P1)

Accessibility rules operate on `ColorDataset`, `TypographyDataset`, `LayoutDataset`, and classified interactive components from upstream packages — without re-implementing extraction or classification.

**Why this priority**: US-023 depends on US-011, US-012, US-013, US-016; establishes accessibility validator as downstream consumer per architecture integration docs.

**Independent Test**: Run extraction and classification on fixture, pass datasets to `runAccessibilityRules()`; verify all finding `componentRef.nodeId` values exist in source datasets and provenance IDs match frame subtree `rootNodeId`.

**Acceptance Scenarios**:

1. **Given** a successful `DesignExtractionResult` with colors, typography, and layout datasets, **When** accessibility rules run, **Then** input comprises upstream datasets scoped to the linked frame subtree (US-011, US-012, US-013 dependencies).
2. **Given** `ComponentClassificationResult` with interactive classified components, **When** touch target rules run, **Then** only `button` and `input_field` types are evaluated for touch targets (US-016 dependency; PROPOSED).
3. **Given** shared types from `@ux-validator/design-extractor` and `@ux-validator/component-classifier`, **When** rule engine imports types, **Then** no circular dependency exists (GR-004).

---

### User Story 6 — Register Accessibility Validator in Orchestrator (Priority: P1)

The modular rule engine orchestrator registers the accessibility category validator alongside typography, colors, layout, and spacing — merging accessibility findings into the combined result.

**Why this priority**: ADR-005 plugin pattern; US-019–US-022 established category slices; US-023 extends orchestrator without changing existing category APIs.

**Independent Test**: Call `runRuleValidation()` with colors + typography + layout + classification datasets; verify merged findings include accessibility-category results; existing category findings unchanged.

**Acceptance Scenarios**:

1. **Given** extended `RuleValidationInput` including optional datasets for accessibility evaluation, **When** `runRuleValidation()` executes, **Then** it delegates to `runAccessibilityRules()` and merges accessibility findings (ADR-005; PROPOSED).
2. **Given** `runRuleValidation()` input without colors, typography, layout, or classification needed for accessibility, **When** validation runs, **Then** accessibility rules are skipped or produce zero findings — other present categories still run (PROPOSED).
3. **Given** `RuleFinding.category` union extended, **When** accessibility findings are created, **Then** `category` is literal `'Accessibility'` (PROPOSED).

---

### User Story 7 — Wire Worker Rule Validation Stage (Priority: P1)

The async worker `rule_validation` stage passes extracted datasets and classification output to the rule engine so accessibility rules execute in validation jobs.

**Why this priority**: US-035 pipeline integration; delivers end-to-end accessibility validation.

**Independent Test**: Run worker pipeline with accessibility violation fixture; verify `ctx.ruleFindings` includes accessibility findings and stage completes without error.

**Acceptance Scenarios**:

1. **Given** `PipelineContext.extraction` containing colors, typography, and layout datasets plus `ctx.classification.dataset`, **When** `RuleValidationStage` executes, **Then** it passes required inputs to `runRuleValidation()` (US-035; [rule-engine-integration.md](../../docs/architecture/rule-engine-integration.md)).
2. **Given** successful rule validation, **When** stage completes, **Then** `ctx.ruleFindings` includes accessibility findings merged with other category findings (existing worker contract).
3. **Given** rule validation failure from accessibility validator, **When** stage handles result, **Then** job fails with meaningful error code (PROPOSED — `RULE_ACCESSIBILITY_INVALID` or shared `RULE_VALIDATION_FAILED`).

---

### User Story 8 — Succeed with Empty or Partial Datasets (Priority: P2)

Designs without contrast pairs, interactive components, or evaluable typography must not fail accessibility rule validation.

**Why this priority**: Consistent with US-011–US-016 empty-dataset posture; prevents false pipeline failures on sparse wireframes.

**Independent Test**: Provide empty `contrastPairs`, zero interactive classifications, and minimal typography; run accessibility rules; verify `{ success: true, findings: [] }`.

**Acceptance Scenarios**:

1. **Given** empty contrast pairs and no classified interactive components, **When** accessibility rules execute, **Then** validation succeeds with zero findings and no error (PROPOSED).
2. **Given** partial datasets (colors only, no layout), **When** accessibility rules execute, **Then** contrast rules run; touch target rules produce zero findings — not an error (PROPOSED).

---

### User Story 9 — Versioned Accessibility Rule Thresholds (Priority: P2)

Accessibility rule thresholds are loaded from a versioned configuration source so rules can be tuned without code changes.

**Why this priority**: Backlog assumption A-07; ADR-005 versioned rule sets — JSON config acceptable for MVP.

**Independent Test**: Load accessibility rule config v1; run touch target rule with 40×40px button; change minimum to 48px in config; verify finding presence changes deterministically.

**Acceptance Scenarios**:

1. **Given** a versioned accessibility rule config file in `rule-engine` package, **When** rules execute, **Then** thresholds (WCAG contrast ratios, minimum touch target px, minimum body text size px) are read from config (A-07; PROPOSED — `rule-sets/accessibility/v1.json`).
2. **Given** rule config version identifier, **When** findings are created, **Then** `ruleSetVersion` is attached for traceability (PROPOSED).
3. **Given** invalid or missing accessibility rule config, **When** accessibility rules initialize, **Then** structured error returned — not silent fallback (PROPOSED).

---

### Edge Cases

- **Gradient/image fills**: Excluded from contrast evaluation per US-012; accessibility contrast uses `contrastPairs` only.
- **Duplicate contrast findings**: US-020 Colors + US-023 Accessibility findings for same pair are intentional — scoring uses category filter (stakeholder decision).
- **Icon-only buttons**: Touch target evaluated on layout bounds; text size rules skip nodes without text (PROPOSED).
- **Nested interactive elements**: Touch target evaluated per classified node — not aggregated parent (PROPOSED).
- **Very small frames**: Rules complete within pipeline budget (NFR-001).
- **Classification absent**: Touch target rules skipped; contrast and text size rules still run when datasets present (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Accessibility rule validators (`packages/rule-engine`)**

- **FR-001**: System MUST expose `runAccessibilityRules(input)` accepting colors, typography, layout, and classification datasets plus optional accessibility rule config.
- **FR-002**: System MUST evaluate contrast ratios on `ColorDataset.contrastPairs` and produce findings with `category: Accessibility` and `ruleId` prefixed `accessibility.contrast.` when ratio falls below configured WCAG threshold (US-023 AC1; BRD §7.5; stakeholder Option A).
- **FR-003**: System MUST evaluate classified `button` and `input_field` components against layout dimensions and produce touch target findings when width or height falls below configured minimum (US-023 AC1; A-07; PROPOSED).
- **FR-004**: System MUST evaluate typography entries for body/content text below configured minimum accessible font size and produce findings with `ruleId` prefixed `accessibility.text_size.` (US-023 AC1; PROPOSED).
- **FR-005**: System MUST assign `category: 'Accessibility'` on every accessibility finding (US-023 AC2; BRD §9 category 5).
- **FR-006**: System MUST populate ADR-013 normalized finding fields on each accessibility finding (ADR-013; PROPOSED).
- **FR-007**: System MUST load accessibility rule thresholds from versioned JSON config in package (A-07; PROPOSED — `rule-sets/accessibility/v1.json`).
- **FR-008**: System MUST include `ruleId`, `ruleSetVersion`, and stable `id` on each finding (PROPOSED).
- **FR-009**: System MUST NOT modify or suppress US-020 `category: Colors` contrast findings — parallel emission only (US-020 vs US-023 boundary).

**Orchestrator API**

- **FR-010**: System MUST extend `RuleValidationInput` with optional `classification` dataset from component-classifier (PROPOSED).
- **FR-011**: System MUST extend `RuleFinding.category` union to include `'Accessibility'` alongside existing categories (PROPOSED).
- **FR-012**: System MUST update `runRuleValidation()` to register and invoke accessibility validator, merging findings with existing category results (ADR-005).
- **FR-013**: System MUST update `hasAnyDataset()` to treat classification dataset as sufficient input when paired with at least one extraction dataset required by enabled accessibility sub-rules (PROPOSED).
- **FR-014**: System MUST return structured error when accessibility input is present but invalid (missing `rootNodeId` on required datasets) (GR-012).
- **FR-015**: System MUST NOT throw unhandled exceptions at package boundary (GR-022).
- **FR-016**: System MUST succeed with empty findings when no evaluable contrast pairs, interactive components, or typography entries exist (PROPOSED).

**Worker integration**

- **FR-017**: System MUST update `RuleValidationStage` to pass `ctx.classification?.dataset` and required extraction datasets to `runRuleValidation()` (US-035).
- **FR-018**: System MUST merge accessibility findings into `ctx.ruleFindings` on success (existing worker contract).
- **FR-019**: System MUST fail pipeline stage with structured error when accessibility rule validation returns failure (PROPOSED).

**Types and exports**

- **FR-020**: System MUST export `runAccessibilityRules`, `loadAccessibilityConfig`, extended `RuleFinding`, `RuleValidationInput` from `@ux-validator/rule-engine`.
- **FR-021**: System MUST depend on `@ux-validator/design-extractor` and `@ux-validator/component-classifier` for input types — no duplicate models (GR-003, GR-004).

**Testing**

- **FR-022**: Accessibility rule business logic MUST have unit tests with labeled fixtures per violation type (GR-040).
- **FR-023**: Unit tests MUST use fixture JSON — no live Figma API (GR-040).
- **FR-024**: Orchestrator and worker integration MUST have tests verifying accessibility findings path when datasets present (GR-041; PROPOSED).
- **FR-025**: Unit tests MUST verify US-020 contrast findings remain `category: Colors` when both validators run (US-020 boundary).

**Documentation**

- **FR-026**: System MUST update `docs/architecture/rule-engine-integration.md` with accessibility validator contract (GR-073).
- **FR-027**: System MUST document US-020 vs US-023 dual-contrast emission and US-033 scoring consumption guidance (GR-073).

**Boundaries**

- **FR-028**: System MUST NOT implement form or button category validators — deferred to US-024, US-025.
- **FR-029**: System MUST NOT implement screen reader, ARIA, or focus-order rules — not extractable from Figma (out of scope).
- **FR-030**: System MUST NOT implement Accessibility score formula — deferred to US-033.
- **FR-031**: System MUST NOT re-implement color extraction, typography extraction, layout extraction, or classification — owned by upstream stories.
- **FR-032**: System MUST NOT persist findings to DB — in-memory through pipeline only.

### Key Entities

- **RuleFinding** (extended): `category` union includes `'Accessibility'`.
- **AccessibilityRuleConfig**: Versioned thresholds — `wcagAaNormalTextRatio`, `wcagAaLargeTextRatio`, `minTouchTargetPx`, `minBodyTextSizePx`, `excludedTypographyRoles` (PROPOSED).
- **AccessibilityRuleInput**: `colors?`, `typography?`, `layout?`, `classification?`, `config?`.
- **AccessibilityRuleResult**: Discriminated union — success with `findings: RuleFinding[]` or structured error.

## Non-Functional Requirements

### Performance

- **NFR-001**: Accessibility rule evaluation for typical frame subtree SHOULD complete in under 2 seconds [ASSUMPTION — supports BRD §8 30s pipeline budget].

### Security

- **NFR-002**: Raw design values MUST NOT be logged at info level beyond node IDs and rule IDs in production (GR-033).

### Reliability

- **NFR-003**: Empty or partial datasets are valid success — zero findings for unevaluable sub-rules, not an error (PROPOSED).
- **NFR-004**: Deterministic findings for identical input and config version (BRD §8).
- **NFR-005**: Rule engine MUST NOT throw at package boundary — structured errors only (GR-022).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Given labeled contrast-violation fixture, accessibility contrast rule produces ≥1 finding with `category: Accessibility` and `ruleId` matching `accessibility.contrast.*` (US-023 AC1).
- **SC-002**: Given labeled touch-target violation fixture, touch target rule produces ≥1 finding with `category: Accessibility` (US-023 AC1).
- **SC-003**: Given labeled small body text fixture, text size rule produces ≥1 finding with `category: Accessibility` (US-023 AC1).
- **SC-004**: 100% of accessibility findings have `category: 'Accessibility'` (US-023 AC2).
- **SC-005**: Given same contrast violation, US-020 produces `Colors` finding and US-023 produces `Accessibility` finding — both present, distinct ruleIds (US-020 boundary).
- **SC-006**: `runRuleValidation()` merges accessibility findings with other categories when datasets provided (ADR-005).
- **SC-007**: Worker `rule_validation` stage passes classification and extraction datasets — integration test demonstrates accessibility findings in `ctx.ruleFindings` (US-035).
- **SC-008**: Unit tests pass with ≥80% line coverage on accessibility rule modules (GR-040).

## Confirmed Facts

- **CF-001**: US-011 **COMPLETE** — `TypographyDataset` in `@ux-validator/design-extractor`.
- **CF-002**: US-012 **COMPLETE** — `ColorDataset`, `ContrastPair`, `contrastPairs`.
- **CF-003**: US-013 **COMPLETE** — `LayoutDataset`, `LayoutEntry` with width, height, x, y.
- **CF-004**: US-016 **COMPLETE** — `ClassifiedComponent` with `componentType: 'button' | 'input_field' | 'form'`; `FormGrouping`; `classifyComponents()` → `ComponentClassificationResult`.
- **CF-005**: US-019–US-022 **COMPLETE** — typography, color, layout, spacing validators; `runRuleValidation()` orchestrator.
- **CF-006**: US-020 **COMPLETE** — contrast findings use `category: 'Colors'`, `ruleId: color.contrast.below_wcag_aa`; spec defers Accessibility category to US-023.
- **CF-007**: US-035 **COMPLETE** — worker pipeline; `RuleValidationStage` passes typography, colors, layout; `ctx.classification` available but not passed to `runRuleValidation()`.
- **CF-008**: `RuleFinding.category` today: `'Typography' | 'Colors' | 'Layout' | 'Spacing'` — must extend for Accessibility.
- **CF-009**: BRD §9 category 5 = **Accessibility**; BRD §7.7 includes separate Accessibility score.
- **CF-010**: ADR-005 — modular rule engine; ADR-013 — normalized findings.

## Assumptions

- **A-001 (Non-blocking)**: Minimum touch target default 44×44px per platform accessibility guidance (PROPOSED).
- **A-002 (Non-blocking)**: Minimum body text size default 12px; headings excluded via role allowlist (PROPOSED).
- **A-003 (Non-blocking)**: WCAG AA 4.5:1 normal text as default accessibility contrast threshold — mirrors US-020 (PROPOSED).
- **A-004 (Non-blocking)**: Dual contrast emission (Colors + Accessibility) is intentional; US-033 filters by category for Accessibility score (stakeholder decision).
- **A-005 (Non-blocking)**: JSON config satisfies A-07 for MVP; DB-backed `rule_sets` deferred.

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| **US-011** | **COMPLETE** | Provides `TypographyDataset` |
| **US-012** | **COMPLETE** | Provides `ColorDataset`, `contrastPairs` |
| **US-013** | **COMPLETE** | Provides `LayoutDataset` for touch targets |
| **US-016** | **COMPLETE** | Provides classified interactive components |
| **US-019–US-022** | **COMPLETE** | Orchestrator pattern |
| **US-020** | **COMPLETE** | Parallel Colors-category contrast — not replaced |
| **US-035** | **COMPLETE** | Worker pipeline integration |
| US-024, US-025 | **NOT COMPLETE** | Sibling — Forms/Buttons categories |
| US-033 | **NOT COMPLETE** | Downstream Accessibility score |

## Out Of Scope

- Form and button category validators (US-024, US-025)
- Screen reader, ARIA, focus order, keyboard navigation
- Accessibility score formula (US-033)
- Suppressing or deduplicating US-020 Colors contrast findings
- Findings database persistence
- HTTP API or UI changes

## Open Questions

- **OQ-01 (Non-blocking)**: Large text 3:1 threshold for accessibility contrast — defer to same posture as US-020 (normal text 4.5:1 for all pairs in MVP)? [PROPOSED: yes — align with US-020]
- **OQ-02 (Non-blocking)**: Touch target — evaluate width AND height vs either dimension below minimum? [PROPOSED: either dimension below minimum triggers finding]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-009 | US-023 AC1–AC2 | BRD §7.5, §9; ADR-013; stakeholder Option A+C |
| FR-010–FR-016 | US-023, ADR-005 | Orchestrator extension; US-019–US-022 pattern |
| FR-017–FR-019 | US-035 | rule-engine-integration.md |
| FR-020–FR-021 | GR-003, GR-004 | Module boundaries |
| FR-022–FR-025 | GR-040, GR-041 | Constitution testing |
| FR-026–FR-027 | GR-073 | Documentation |
| FR-028–FR-032 | Scope boundaries | PM mandate |
| NFR-001–NFR-005 | BRD §8 | Performance, reliability |
| SC-001–SC-008 | Acceptance criteria | US-023 AC1–AC2 |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-011, US-012, US-013 | **Upstream** — extraction datasets |
| US-016 | **Upstream** — interactive classification for touch targets |
| US-019 | **Boundary** — typography scale vs accessibility min text size |
| US-020 | **Sibling** — parallel contrast under Colors category |
| US-024, US-025 | **Sibling** — Forms/Buttons categories |
| US-033 | **Downstream** — Accessibility score consumes Accessibility findings |
| US-035 | **Integration** — worker stage wire |
