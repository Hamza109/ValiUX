# Feature Specification: Validate Color UX Rules

**Feature Branch**: `020-validate-color-ux-rules`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- Rules evaluate colors within the linked frame subtree (`ColorDataset.rootNodeId`).
- Node-scoped extraction only; no file-level frame discovery.
- **US-020 vs US-023 boundary**: US-020 owns contrast-ratio findings with `category: 'Colors'`. US-023 may aggregate accessibility findings later; US-020 does not implement the Accessibility category.

**Input**: User description: "As a UI Designer, I want the system to validate color usage and contrast so that I can ensure accessible and consistent color application."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Detect Color Consistency and Brand Usage Violations (Priority: P1)

Given extracted color data within the target frame subtree, the system evaluates color consistency, primary color usage, and secondary color usage — producing findings when palette application is inconsistent or off-brand.

**Why this priority**: Core MVP rule capability (US-020 AC1; BRD §7.5 Color — color consistency, primary/secondary usage; BRD §9 category 2).

**Independent Test**: Provide labeled color fixture with mixed hex values for same semantic role (e.g., multiple primary blues) and off-palette accent usage; run color rules; verify findings for consistency and primary/secondary usage with `category: Colors`.

**Acceptance Scenarios**:

1. **Given** extracted color data with inconsistent color values for the same semantic usage group, **When** color rules execute, **Then** a finding is generated for color consistency violation (US-020 AC1; BRD §7.5).
2. **Given** extracted color data where primary brand colors are overused or underused relative to configured thresholds, **When** color rules execute, **Then** findings are generated for primary color usage violations (US-020 AC1; BRD §7.5; PROPOSED).
3. **Given** extracted color data where secondary/accent colors appear outside allowed contexts, **When** color rules execute, **Then** findings are generated for secondary color usage violations (US-020 AC1; BRD §7.5; PROPOSED).
4. **Given** a consistent palette fixture, **When** color rules execute, **Then** no consistency or brand-usage findings are generated (PROPOSED — positive control).

---

### User Story 2 — Detect Contrast Ratio Violations (Priority: P1)

Given prepared foreground/background color pairs from extraction, the system evaluates contrast ratios and produces findings when text readability thresholds are not met.

**Why this priority**: US-020 AC2; BRD §7.5 Color — contrast ratio; supports accessibility outcomes while findings remain in Colors category.

**Independent Test**: Provide labeled fixture with `contrastPairs` where foreground/background ratio falls below configured WCAG AA threshold; run contrast rules; verify finding with `ruleId` matching contrast violation and `category: Colors`.

**Acceptance Scenarios**:

1. **Given** text and background color pairs from `ColorDataset.contrastPairs`, **When** contrast rules execute, **Then** findings are generated for contrast ratio violations below configured threshold (US-020 AC2; BRD §7.5).
2. **Given** a contrast pair meeting WCAG AA ratio for normal text, **When** contrast rules execute, **Then** no contrast violation finding is generated for that pair (PROPOSED — positive control).
3. **Given** a contrast violation finding, **When** inspected, **Then** it references the text node via `componentRef.nodeId` matching `ContrastPair.textNodeId` (ADR-013; PROPOSED).
4. **Given** contrast pairs with gradient or non-solid backgrounds excluded at extraction, **When** contrast rules execute, **Then** only solid-pair entries from `contrastPairs` are evaluated — no crash (US-012 posture).

---

### User Story 3 — Categorize Findings Under Colors (Priority: P1)

Every color rule violation produces a normalized finding categorized under Colors per BRD §9.

**Why this priority**: US-020 AC3; downstream scoring (US-033), AI review grounding (ADR-006), and report filtering (US-038) depend on consistent category assignment.

**Independent Test**: Trigger any color rule violation; inspect finding payload; verify `category` equals `Colors` and `source` equals `rule_engine`.

**Acceptance Scenarios**:

1. **Given** a color rule violation, **When** a finding is created, **Then** it is categorized under `Colors` (US-020 AC3; BRD §9 category 2).
2. **Given** any color finding, **When** inspected, **Then** it includes normalized fields per ADR-013: category, severity, description, reason, recommendation, impact, component reference (PROPOSED).
3. **Given** contrast findings from US-020, **When** categorized, **Then** they use `category: 'Colors'` — not `Accessibility` (US-020 vs US-023 boundary; stakeholder decision).

---

### User Story 4 — Consume Extracted Color Dataset (Priority: P1)

Color rules operate on `ColorDataset` from `@ux-validator/design-extractor` scoped to the same frame subtree as extraction — without re-implementing extraction.

**Why this priority**: US-020 depends on US-012; establishes color validator as downstream consumer per [design-extraction-integration.md](../../docs/architecture/design-extraction-integration.md).

**Independent Test**: Run color extraction on fixture, pass `colors` dataset to `runColorRules()`; verify all finding `componentRef.nodeId` values exist in dataset `entries` or `contrastPairs` and provenance IDs match `rootNodeId`.

**Acceptance Scenarios**:

1. **Given** a successful `DesignExtractionResult` with `colors` dataset, **When** color rules run, **Then** input comprises `ColorDataset` with `entries` and `contrastPairs` (US-012 dependency).
2. **Given** `ColorDataset.rootNodeId`, **When** rules evaluate entries, **Then** only colors within the linked frame subtree are evaluated (validation entry workflow).
3. **Given** shared types from `@ux-validator/design-extractor`, **When** rule engine imports color types, **Then** no circular dependency exists (GR-004).

---

### User Story 5 — Register Color Validator in Orchestrator (Priority: P1)

The modular rule engine orchestrator registers the color category validator alongside typography — merging color findings into the combined result.

**Why this priority**: ADR-005 plugin pattern; US-019 established typography slice; US-020 extends orchestrator without changing typography API.

**Independent Test**: Call `runRuleValidation()` with typography + colors datasets; verify merged findings include color-category results; typography findings unchanged.

**Acceptance Scenarios**:

1. **Given** extended `RuleValidationInput` including optional `colors: ColorDataset`, **When** `runRuleValidation()` executes, **Then** it delegates to `runColorRules()` and merges color findings (ADR-005; PROPOSED).
2. **Given** `runRuleValidation()` input without colors dataset, **When** validation runs, **Then** color rules are skipped — typography and other present categories still run (PROPOSED).
3. **Given** `RuleFinding.category` union extended, **When** color findings are created, **Then** `category` is literal `'Colors'` (PROPOSED — extends US-019 `'Typography'` only type).

---

### User Story 6 — Wire Worker Rule Validation Stage (Priority: P1)

The async worker `rule_validation` stage passes extracted color data to the rule engine alongside typography.

**Why this priority**: US-035 pipeline integration; delivers end-to-end color validation in validation jobs.

**Independent Test**: Run worker pipeline with color violation fixture; verify `ctx.ruleFindingCount` includes color findings and stage completes without error.

**Acceptance Scenarios**:

1. **Given** `PipelineContext.extraction` containing `colors` dataset, **When** `RuleValidationStage` executes, **Then** it passes `colors` to `runRuleValidation()` (US-035; [rule-engine-integration.md](../../docs/architecture/rule-engine-integration.md)).
2. **Given** successful rule validation, **When** stage completes, **Then** `ctx.ruleFindings` includes color findings merged with typography findings (existing worker contract).
3. **Given** rule validation failure from color validator, **When** stage handles result, **Then** job fails with meaningful error code (PROPOSED — `RULE_COLORS_INVALID` or shared `RULE_VALIDATION_FAILED`).

---

### User Story 7 — Succeed with Empty Color Dataset (Priority: P2)

Designs without extractable colors must not fail rule validation when color dataset is empty.

**Why this priority**: Consistent with US-012 empty-dataset posture; prevents false pipeline failures on sparse wireframes.

**Independent Test**: Provide empty `ColorDataset` (zero entries, zero contrast pairs); run color rules; verify `{ success: true, findings: [] }`.

**Acceptance Scenarios**:

1. **Given** an empty color dataset, **When** color rules execute, **Then** validation succeeds with zero findings and no error (PROPOSED — parallel to US-011/US-012 posture).
2. **Given** an empty color dataset, **When** worker `rule_validation` stage runs, **Then** stage completes successfully — color contributes zero findings.

---

### User Story 8 — Versioned Color Rule Thresholds (Priority: P2)

Color rule thresholds are loaded from a versioned configuration source so rules can be tuned without code changes.

**Why this priority**: Backlog assumption A-07; ADR-005 versioned rule sets — JSON config acceptable for MVP.

**Independent Test**: Load color rule config v1; run contrast rule with borderline ratio; change threshold in config; verify finding presence/absence changes deterministically.

**Acceptance Scenarios**:

1. **Given** a versioned color rule config file in `rule-engine` package, **When** rules execute, **Then** thresholds (WCAG contrast ratios, primary/secondary palette definitions, consistency tolerance) are read from config (A-07; PROPOSED — `rule-sets/color/v1.json`).
2. **Given** rule config version identifier, **When** findings are created, **Then** `ruleSetVersion` is attached for traceability (PROPOSED).
3. **Given** invalid or missing color rule config, **When** color rules initialize, **Then** structured error returned — not silent fallback (PROPOSED).

---

### Edge Cases

- **Hidden/invisible layers**: Evaluate if present in `ColorDataset` entries (PROPOSED).
- **Gradient/image fills**: Present in `entries` with `paintType` metadata; excluded from contrast evaluation (US-012).
- **Multiple fills on same node**: Each SOLID paint evaluated per `paintIndex` for consistency grouping (PROPOSED).
- **Missing `color` on entry**: Consistency rules skip entry — best-effort, no crash (PROPOSED).
- **No resolvable contrast pairs**: Contrast rules produce zero findings — not an error (US-012).
- **Very large color datasets (100+ entries)**: Rules complete within pipeline budget (NFR-001).
- **Identical colors with different hex casing**: Normalized comparison uses canonical hex from extraction (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Color rule validators (`packages/rule-engine`)**

- **FR-001**: System MUST expose `runColorRules(input)` accepting `ColorDataset` and optional color rule config.
- **FR-002**: System MUST evaluate color consistency and produce findings when similar usage groups use inconsistent color values beyond configured tolerance (US-020 AC1; BRD §7.5).
- **FR-003**: System MUST evaluate primary color usage and produce findings when primary palette colors are misapplied per configured rules (US-020 AC1; BRD §7.5; PROPOSED).
- **FR-004**: System MUST evaluate secondary color usage and produce findings when secondary/accent colors are misapplied per configured rules (US-020 AC1; BRD §7.5; PROPOSED).
- **FR-005**: System MUST evaluate contrast ratios on `ColorDataset.contrastPairs` and produce findings when ratio falls below configured WCAG threshold (US-020 AC2; BRD §7.5).
- **FR-006**: System MUST assign `category: 'Colors'` on every color finding including contrast findings (US-020 AC3; BRD §9 category 2).
- **FR-007**: System MUST populate ADR-013 normalized finding fields on each color finding (ADR-013; PROPOSED).
- **FR-008**: System MUST load color rule thresholds from versioned JSON config in package (A-07; PROPOSED — `rule-sets/color/v1.json`).
- **FR-009**: System MUST include `ruleId`, `ruleSetVersion`, and stable `id` on each finding (PROPOSED).

**Orchestrator API**

- **FR-010**: System MUST extend `RuleValidationInput` with optional `colors: ColorDataset`.
- **FR-011**: System MUST extend `RuleFinding.category` union to include `'Colors'` alongside `'Typography'` (PROPOSED — cross-story with US-021/US-022).
- **FR-012**: System MUST update `runRuleValidation()` to register and invoke color validator, merging findings with typography results (ADR-005).
- **FR-013**: System MUST return structured error when color input is present but invalid (missing `rootNodeId`) (GR-012).
- **FR-014**: System MUST NOT throw unhandled exceptions at package boundary (GR-022).
- **FR-015**: System MUST succeed with empty findings when `ColorDataset.entries` and `contrastPairs` are both empty (PROPOSED).

**Worker integration**

- **FR-016**: System MUST update `RuleValidationStage` to pass `ctx.extraction.colors` to `runRuleValidation()` (US-035).
- **FR-017**: System MUST merge color findings into `ctx.ruleFindings` on success (existing worker contract).
- **FR-018**: System MUST fail pipeline stage with structured error when color rule validation returns failure (PROPOSED).

**Types and exports**

- **FR-019**: System MUST export `runColorRules`, `loadColorConfig`, extended `RuleFinding`, `RuleValidationInput` from `@ux-validator/rule-engine`.
- **FR-020**: System MUST depend on `@ux-validator/design-extractor` for `ColorDataset`, `ColorEntry`, `ContrastPair`, `ColorValue` — no duplicate color model (GR-003, GR-004).

**Testing**

- **FR-021**: Color rule business logic MUST have unit tests with labeled fixtures per violation type (GR-040).
- **FR-022**: Unit tests MUST use fixture JSON — no live Figma API (GR-040).
- **FR-023**: Orchestrator and worker integration MUST have tests verifying color findings path when colors dataset present (GR-041; PROPOSED).

**Documentation**

- **FR-024**: System MUST update `docs/architecture/rule-engine-integration.md` with color validator contract (GR-073).
- **FR-025**: System MUST cross-link US-020 in `design-extraction-integration.md` downstream consumer section (GR-073).

**Boundaries**

- **FR-026**: System MUST NOT implement Accessibility category findings — deferred to US-023 (US-020 vs US-023 boundary).
- **FR-027**: System MUST NOT implement layout or spacing validators — deferred to US-021/US-022.
- **FR-028**: System MUST NOT implement `rule_sets` database table or admin UI — deferred (A-07 JSON config).
- **FR-029**: System MUST NOT persist findings to DB — in-memory through pipeline only.
- **FR-030**: System MUST NOT implement scoring, report UI, or AI review — deferred to US-033/US-038/US-031.
- **FR-031**: System MUST NOT re-implement color extraction — owned by US-012.

### Key Entities

- **RuleFinding** (extended): `category` union includes `'Colors'`; contrast findings use Colors category per stakeholder decision.
- **ColorRuleConfig**: Versioned thresholds — `wcagAaNormalTextRatio`, `wcagAaLargeTextRatio`, `primaryPalette`, `secondaryPalette`, `consistencyHexTolerance` (PROPOSED).
- **ColorRuleInput**: `colors: ColorDataset`, `config?: ColorRuleConfig`.
- **ColorRuleResult**: Discriminated union — success with `findings: RuleFinding[]` or structured error.

## Non-Functional Requirements

### Performance

- **NFR-001**: Color rule evaluation for typical frame subtree (&lt;100 color entries) SHOULD complete in under 2 seconds [ASSUMPTION — supports BRD §8 30s pipeline budget].

### Security

- **NFR-002**: Raw color values MUST NOT be logged at info level beyond node IDs and rule IDs in production (GR-033).

### Reliability

- **NFR-003**: Empty color dataset is valid success — zero findings, not an error (US-012 posture).
- **NFR-004**: Deterministic findings for identical input and config version (BRD §8).
- **NFR-005**: Rule engine MUST NOT throw at package boundary — structured errors only (GR-022).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Given labeled consistency-violation fixture, color rules produce ≥1 consistency finding with `category: Colors` (US-020 AC1).
- **SC-002**: Given labeled primary/secondary usage violation fixtures, each sub-rule produces ≥1 finding when violated (US-020 AC1).
- **SC-003**: Given labeled contrast-violation fixture, contrast rule produces ≥1 finding with `category: Colors` (US-020 AC2).
- **SC-004**: 100% of color findings have `category: 'Colors'` (US-020 AC3).
- **SC-005**: `runRuleValidation()` merges color findings with typography when both datasets provided (ADR-005).
- **SC-006**: Worker `rule_validation` stage passes colors from extraction — integration test demonstrates color findings in `ctx.ruleFindings` (US-035).
- **SC-007**: Unit tests pass with ≥80% line coverage on color rule modules (GR-040).

## Confirmed Facts

- **CF-001**: US-012 **COMPLETE** — `@ux-validator/design-extractor` exports `ColorDataset`, `ColorEntry`, `ContrastPair`, `ColorValue` (`packages/design-extractor/src/types/color.types.ts`).
- **CF-002**: US-019 **COMPLETE** — typography validators, `runTypographyRules()`, `runRuleValidation()` orchestrator (typography only), `RuleFinding` with `category: 'Typography'` literal.
- **CF-003**: US-035 **COMPLETE** — worker pipeline with `rule_validation` stage passing typography; does not pass `colors` yet.
- **CF-004**: `RuleValidationInput` today requires `typography` — no `colors` field (`packages/rule-engine/src/types/rule-validation.types.ts`).
- **CF-005**: No color validators, no `rule-sets/color/v1.json` exist in rule-engine.
- **CF-006**: BRD §7.5 Color requires: color consistency, primary color usage, secondary color usage, contrast ratio.
- **CF-007**: BRD §9 category 2 = **Colors**.
- **CF-008**: ADR-005 — modular rule engine with versioned rule sets; plugin registry per category.
- **CF-009**: ADR-013 — normalized findings with category, severity, description, reason, recommendation, impact, component ref.

## Assumptions

- **A-001 (Non-blocking)**: Primary/secondary palette definitions live in JSON config as hex arrays — not Figma variables (PROPOSED).
- **A-002 (Non-blocking)**: WCAG AA 4.5:1 normal text, 3:1 large text as default contrast thresholds (PROPOSED).
- **A-003 (Non-blocking)**: Contrast findings remain `category: 'Colors'` in US-020; US-023 may reference or aggregate later.
- **A-004 (Non-blocking)**: JSON config satisfies A-07 for MVP; DB-backed `rule_sets` deferred.
- **A-005 (Non-blocking)**: Findings remain in-memory through pipeline; DB persistence deferred.

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| **US-012** | **COMPLETE** | Provides `ColorDataset`, `ContrastPair` |
| **US-019** | **COMPLETE** | Orchestrator pattern, `RuleFinding` shape |
| **US-035** | **COMPLETE** | Worker pipeline — `rule_validation` stage |
| US-023 | **NOT COMPLETE** | Downstream — Accessibility aggregation; out of scope |
| US-033 | **NOT COMPLETE** | Downstream scoring |
| US-038 | **NOT COMPLETE** | Downstream report UI |

## Out Of Scope

- Accessibility category findings and aggregation (US-023)
- Layout and spacing rule validators (US-021, US-022)
- `rule_sets` database table and admin UI
- Findings database persistence
- Scoring, report UI, AI review
- Color extraction changes (US-012)
- HTTP API or UI changes

## Open Questions

- **OQ-01 (Non-blocking)**: Primary/secondary palette — static config vs inferred dominant colors from frame? [PROPOSED: static palette in v1.json with optional dominant-color heuristic for consistency only]
- **OQ-02 (Non-blocking)**: Large text threshold for 3:1 contrast — 18pt regular / 14pt bold? [PROPOSED: configurable `largeTextMinFontSizePx` deferred — use normal text 4.5:1 for all pairs in MVP]
- **OQ-03 (Non-blocking)**: Consistency grouping — by `usage` type or by parent frame? [PROPOSED: group by `usage` + semantic role heuristic]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-009 | US-020 AC1–AC3 | BRD §7.5, §9; ADR-013 |
| FR-010–FR-015 | US-020, ADR-005 | Orchestrator extension; US-019 pattern |
| FR-016–FR-018 | US-035 | rule-engine-integration.md |
| FR-019–FR-020 | GR-003, GR-004 | Module boundaries |
| FR-021–FR-023 | GR-040, GR-041 | Constitution testing |
| FR-024–FR-025 | GR-073 | Documentation |
| FR-026–FR-031 | Scope boundaries | PM mandate |
| NFR-001–NFR-005 | BRD §8 | Performance, reliability |
| SC-001–SC-007 | Acceptance criteria | US-020 AC1–AC3 |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-012 | **Upstream** — provides `ColorDataset`, `ContrastPair` |
| US-019 | **Pattern** — typography validator/orchestrator model |
| US-021, US-022 | **Sibling** — layout/spacing validators; shared orchestrator extension |
| US-023 | **Downstream** — may aggregate contrast; US-020 owns Colors category |
| US-035 | **Integration** — worker stage wire |
