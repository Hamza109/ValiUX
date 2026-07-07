# Feature Specification: Validate Typography UX Rules

**Feature Branch**: `019-validate-typography-ux-rules`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- Rules evaluate typography within the linked frame subtree (`TypographyDataset.rootNodeId`).
- Node-scoped extraction only; no file-level frame discovery.

**Input**: User description: "As a UX Designer, I want the system to validate typography against UX best practices so that I can identify font hierarchy, consistency, and readability issues early."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Detect Font Hierarchy Violations (Priority: P1)

Given extracted typography data within the target frame subtree, the system evaluates font hierarchy relationships (heading vs body vs caption scale) and produces findings when hierarchy is inconsistent or unclear.

**Why this priority**: Core MVP rule capability (US-019 AC1; BRD §7.5 Typography — font hierarchy; BRD §9 category 1).

**Independent Test**: Provide labeled typography fixture with heading and body text at identical font sizes or inverted weight hierarchy; run typography rules; verify at least one finding with rule identifier for hierarchy violation and `category: Typography`.

**Acceptance Scenarios**:

1. **Given** extracted typography data with heading and body text at the same font size, **When** typography rules execute, **Then** a finding is generated for font hierarchy violation (US-019 AC1; BRD §7.5).
2. **Given** extracted typography data with a clear heading/body/caption scale, **When** typography rules execute, **Then** no hierarchy violation finding is generated for that scale (PROPOSED — positive control).
3. **Given** a hierarchy violation finding, **When** the finding is created, **Then** it references the affected text node via `componentRef.nodeId` matching a `TypographyEntry.nodeId` (ADR-013; PROPOSED).

---

### User Story 2 — Detect Consistency, Readability, and Font Usage Issues (Priority: P1)

Given extracted typography data, the system evaluates font consistency across similar roles, minimum font size, line height, and inappropriate font family usage — producing findings for each violation class.

**Why this priority**: Core MVP rule capability (US-019 AC2; BRD §7.5 Typography — font consistency, minimum font size, line height, font usage).

**Independent Test**: Provide labeled fixtures for each sub-rule (too-small body text, inconsistent font families for same role, insufficient line height, decorative font on body copy); run typography rules; verify findings per violation type.

**Acceptance Scenarios**:

1. **Given** body text below the configured minimum font size threshold, **When** typography rules execute, **Then** a finding is generated for minimum font size violation (US-019 AC2; BRD §7.5).
2. **Given** similar UI roles (e.g., multiple labels) using different font families, **When** typography rules execute, **Then** a finding is generated for font consistency violation (US-019 AC2; BRD §7.5).
3. **Given** text with line height below the configured minimum ratio, **When** typography rules execute, **Then** a finding is generated for line height violation (US-019 AC2; BRD §7.5).
4. **Given** decorative or display font applied to long body copy, **When** typography rules execute, **Then** a finding is generated for font usage violation (US-019 AC2; BRD §7.5; PROPOSED — heuristic based on font family classification list in rule config).
5. **Given** typography entries with missing optional fields (e.g., no `lineHeight`), **When** applicable rules run, **Then** rules skip or apply best-effort evaluation without throwing — no unhandled exception (PROPOSED).

---

### User Story 3 — Categorize Findings Under Typography (Priority: P1)

Every typography rule violation produces a normalized finding categorized under Typography per BRD §9.

**Why this priority**: US-019 AC3; downstream scoring (US-033), AI review grounding (ADR-006), and report filtering (US-038) depend on consistent category assignment.

**Independent Test**: Trigger any typography rule violation; inspect finding payload; verify `category` equals `Typography` (BRD §9 category 1) and `source` equals `rule_engine`.

**Acceptance Scenarios**:

1. **Given** a typography rule violation, **When** a finding is created, **Then** it is categorized under `Typography` (US-019 AC3; BRD §9 category 1).
2. **Given** any typography finding, **When** inspected, **Then** it includes normalized fields: category, severity, description, reason, recommendation, impact, and component reference per ADR-013 (PROPOSED — extends current stub `RuleFinding` shape).
3. **Given** multiple typography findings, **When** returned from rule validation, **Then** each finding has a stable unique `id` and `ruleId` traceable to the rule config version (A-07; PROPOSED).

---

### User Story 4 — Consume Extracted Typography Dataset (Priority: P1)

Typography rules operate on `TypographyDataset` from `@ux-validator/design-extractor` scoped to the same frame subtree as extraction — without re-implementing extraction or requiring component classification.

**Why this priority**: US-019 depends on US-011; establishes `rule-engine` as downstream consumer per [design-extraction-integration.md](../../docs/architecture/design-extraction-integration.md).

**Independent Test**: Run `extractDesign()` on a fixture, pass `typography` dataset to `runTypographyRules()`; verify all finding `componentRef.nodeId` values exist in dataset `entries` and provenance IDs match `rootNodeId`.

**Acceptance Scenarios**:

1. **Given** a successful `DesignExtractionResult` with `typography` dataset, **When** typography rules run, **Then** input comprises `TypographyDataset` plus optional `DesignHierarchy` for role inference (US-011 dependency; PROPOSED — hierarchy aids heading/body role detection).
2. **Given** `TypographyDataset.rootNodeId`, **When** rules evaluate entries, **Then** only entries within the linked frame subtree are evaluated — no file-level discovery (validation entry workflow stakeholder decision).
3. **Given** component classification output from US-016–US-018, **When** typography rules run, **Then** classification is **not required** — typography rules primarily consume `TypographyDataset` (PROPOSED — classification may enrich future rules but is optional for US-019).
4. **Given** shared types from `@ux-validator/design-extractor`, **When** rule engine imports typography types, **Then** no circular dependency exists (GR-004).

---

### User Story 5 — First Real Rule-Engine Slice via Orchestrator (Priority: P1)

The modular rule engine orchestrator replaces the typography portion of the current stub — returning real typography findings while other rule categories remain empty until US-020+.

**Why this priority**: US-019 is the first real rule-engine slice (ADR-005); unblocks pipeline integration and downstream AI/scoring with real rule findings.

**Independent Test**: Call `runRuleValidation()` with typography dataset input; verify non-empty findings for violation fixture and empty findings for clean fixture; verify color/layout rules are not invoked.

**Acceptance Scenarios**:

1. **Given** extended `RuleValidationInput` including `typography` dataset, **When** `runRuleValidation()` executes, **Then** it delegates to `runTypographyRules()` and merges typography findings into the result (PROPOSED — Option A orchestrator pattern).
2. **Given** `runRuleValidation()` input without typography dataset, **When** validation runs, **Then** a structured error is returned — not silent empty success (PROPOSED).
3. **Given** a clean typography fixture, **When** `runRuleValidation()` executes, **Then** `{ success: true, findings: [] }` is returned (replaces current unconditional stub).
4. **Given** US-020+ rule categories, **When** `runRuleValidation()` runs after US-019, **Then** orchestrator can register additional category validators without changing typography module API (ADR-005 plugin pattern — PROPOSED).

---

### User Story 6 — Wire Worker Rule Validation Stage (Priority: P1)

The async worker `rule_validation` stage passes extracted typography data to the rule engine instead of the current stub input.

**Why this priority**: US-035 pipeline integration; delivers end-to-end typography validation in validation jobs.

**Independent Test**: Run worker pipeline benchmark with typography violation fixture; verify `ctx.ruleFindingCount > 0` for violation fixture and stage completes without error.

**Acceptance Scenarios**:

1. **Given** `PipelineContext.extraction` containing `typography` dataset, **When** `RuleValidationStage` executes, **Then** it passes typography (and hierarchy) to `runRuleValidation()` (US-035 integration; [validation-pipeline-integration.md](../../docs/architecture/validation-pipeline-integration.md)).
2. **Given** successful rule validation, **When** stage completes, **Then** `ctx.ruleFindingCount` reflects typography findings count (existing worker contract).
3. **Given** rule validation failure (structured error from rule engine), **When** stage handles result, **Then** job fails with meaningful error code — consistent with pipeline error posture (PROPOSED — `RULE_VALIDATION_FAILED`).

---

### User Story 7 — Succeed with Empty Typography Dataset (Priority: P2)

Designs without text elements must not fail rule validation when typography dataset is empty.

**Why this priority**: Consistent with US-011 empty-dataset posture; prevents false pipeline failures on icon-only frames.

**Independent Test**: Provide empty `TypographyDataset` (zero entries); run typography rules; verify `{ success: true, findings: [] }`.

**Acceptance Scenarios**:

1. **Given** an empty typography dataset (zero entries), **When** typography rules execute, **Then** validation succeeds with zero findings and no error (PROPOSED — parallel to extraction empty-dataset posture).
2. **Given** an empty typography dataset, **When** worker `rule_validation` stage runs, **Then** stage completes successfully with `ruleFindingCount: 0`.

---

### User Story 8 — Versioned Rule Thresholds (Priority: P2)

Typography rule thresholds are loaded from a versioned configuration source so rules can be tuned without code changes.

**Why this priority**: Backlog assumption A-07; ADR-005 versioned rule sets — JSON config acceptable for MVP when DB table deferred.

**Independent Test**: Load rule config v1; run rules with borderline font size; change threshold in config; verify finding presence/absence changes deterministically.

**Acceptance Scenarios**:

1. **Given** a versioned typography rule config file in `rule-engine` package, **When** rules execute, **Then** thresholds (minimum body font size, line height ratio, max font families per role group, hierarchy level definitions) are read from config (A-07; PROPOSED — `rule-sets/typography/v1.json`).
2. **Given** rule config version identifier, **When** findings are created, **Then** `ruleSetVersion` is attached to result metadata for traceability (PROPOSED).
3. **Given** invalid or missing rule config, **When** typography rules initialize, **Then** structured error returned — not silent default-threshold fallback without logging (PROPOSED).

---

### Edge Cases

- **Hidden/invisible text layers**: Evaluate if present in `TypographyDataset` entries (PROPOSED — may generate readability findings; no special skip).
- **Text inside component instances**: Evaluate entries extracted by US-011 regardless of instance depth.
- **Missing `lineHeight` on entry**: Line-height rule skips entry or flags as incomplete data — not a crash (PROPOSED).
- **Missing `fontFamily` or `fontSize`**: Hierarchy and min-size rules skip or flag incomplete — best-effort per US-011 extraction posture (PROPOSED).
- **Mixed font families within single TEXT node**: Node-level style only — per-character overrides out of scope (A-002 from US-011).
- **Very large typography datasets (100+ text nodes)**: Rules complete within pipeline budget (NFR-001).
- **Identical font size across all text**: Hierarchy rule flags flat hierarchy (PROPOSED).
- **Single text node in frame**: Hierarchy rules may produce no violation — insufficient levels for comparison (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Typography rule validators (`packages/rule-engine`)**

- **FR-001**: System MUST expose `runTypographyRules(input)` accepting `TypographyDataset` and optional `DesignHierarchy` for role inference.
- **FR-002**: System MUST evaluate font hierarchy and produce findings when heading/body/caption scale is inconsistent per configured hierarchy rules (US-019 AC1; BRD §7.5).
- **FR-003**: System MUST evaluate font consistency and produce findings when similar text roles use different font families beyond configured tolerance (US-019 AC2; BRD §7.5).
- **FR-004**: System MUST evaluate minimum font size and produce findings when text falls below configured px threshold for its inferred role (US-019 AC2; BRD §7.5).
- **FR-005**: System MUST evaluate line height and produce findings when ratio falls below configured minimum for readable body text (US-019 AC2; BRD §7.5).
- **FR-006**: System MUST evaluate font usage and produce findings when display/decorative fonts are used for body-length text per configured heuristics (US-019 AC2; BRD §7.5).
- **FR-007**: System MUST assign `category: 'Typography'` on every typography finding (US-019 AC3; BRD §9 category 1).
- **FR-008**: System MUST populate ADR-013 normalized finding fields: `severity`, `description`, `reason`, `recommendation`, `impact`, `componentRef` (with `nodeId`, optional `name`) on each finding (ADR-013; PROPOSED).
- **FR-009**: System MUST load typography rule thresholds from versioned JSON config in package (A-07; PROPOSED — DB `rule_sets` table deferred).
- **FR-010**: System MUST include `ruleId`, `ruleSetVersion`, and stable `id` on each finding for traceability (PROPOSED).

**Orchestrator API**

- **FR-011**: System MUST extend `RuleValidationInput` to include `typography: TypographyDataset` and optional `hierarchy: DesignHierarchy`.
- **FR-012**: System MUST update `runRuleValidation()` to invoke typography validator and return merged findings — replacing unconditional empty stub for typography input (US-019; ADR-005 first slice).
- **FR-013**: System MUST return structured error when required typography input is missing or invalid (GR-012).
- **FR-014**: System MUST NOT throw unhandled exceptions at package boundary (GR-022).
- **FR-015**: System MUST succeed with empty findings when `TypographyDataset.entries` is empty (PROPOSED).

**Worker integration**

- **FR-016**: System MUST update `RuleValidationStage` to pass `ctx.extraction.typography` and hierarchy to `runRuleValidation()` (US-035; validation-pipeline-integration.md).
- **FR-017**: System MUST set `ctx.ruleFindingCount` from typography findings count on success (existing worker contract).
- **FR-018**: System MUST fail pipeline stage with structured error when rule validation returns failure (PROPOSED — `RULE_VALIDATION_FAILED`).

**Types and exports**

- **FR-019**: System MUST export `runTypographyRules`, extended `RuleFinding`, `RuleValidationInput`, `RuleValidationResult` from `@ux-validator/rule-engine`.
- **FR-020**: System MUST depend on `@ux-validator/design-extractor` for `TypographyDataset`, `TypographyEntry`, `DesignHierarchy` — no duplicate typography model (GR-003, GR-004).
- **FR-021**: System MUST NOT depend on `@ux-validator/component-classifier` for US-019 typography validation (PROPOSED — optional future enrichment only).

**Testing**

- **FR-022**: Typography rule business logic MUST have unit tests with labeled fixtures per violation type (GR-040).
- **FR-023**: Unit tests MUST use fixture JSON — no live Figma API (GR-040).
- **FR-024**: Orchestrator and worker integration MUST have at least one integration test verifying non-stub findings path (GR-041; PROPOSED).

**Documentation**

- **FR-025**: System MUST create or update architecture integration doc for rule-engine typography contract (GR-073; PROPOSED — `docs/architecture/rule-engine-integration.md` or extend validation-pipeline-integration.md).
- **FR-026**: System MUST cross-link US-019 in `design-extraction-integration.md` downstream consumer section (GR-073).

**Boundaries**

- **FR-027**: System MUST NOT implement color, layout, spacing, or other category validators — deferred to US-020+ (scope boundary).
- **FR-028**: System MUST NOT implement `rule_sets` database table or admin UI — deferred (scope boundary; JSON config for A-07).
- **FR-029**: System MUST NOT persist findings to `findings` DB table — deferred unless minimal report-builder pass-through requires in-memory handoff only (ADR-013; scope boundary).
- **FR-030**: System MUST NOT implement scoring formula changes — deferred to US-033.
- **FR-031**: System MUST NOT implement report viewing UI — deferred to US-038.
- **FR-032**: System MUST NOT implement AI review — deferred to US-031.
- **FR-033**: System MUST NOT re-implement typography extraction — owned by US-011 (`packages/design-extractor`).

### Key Entities

- **RuleFinding**: Normalized UX issue record. Attributes: `id`, `source` (`rule_engine`), `category` (`Typography`), `severity`, `title`, `description`, `reason`, `recommendation`, `impact`, `ruleId`, `ruleSetVersion`, `componentRef` (`nodeId`, `name?`) — per ADR-013 (PROPOSED extension of current stub).
- **TypographyRuleConfig**: Versioned threshold configuration. Attributes: `version`, `minimumBodyFontSizePx`, `minimumLineHeightRatio`, `maxFontFamiliesPerRoleGroup`, `hierarchyLevels` (role → expected size/weight ranges), `displayFontFamilies` (list for usage heuristic) — PROPOSED.
- **TypographyRuleInput**: Rule validator input. Attributes: `typography: TypographyDataset`, `hierarchy?: DesignHierarchy`, `config?: TypographyRuleConfig`.
- **TypographyRuleResult**: Discriminated union — success with `findings: RuleFinding[]` or structured error.
- **RuleValidationInput** (extended): Attributes: `jobId`, `typography`, `hierarchy?`, `classifiedComponentCount?` (retained for forward compatibility; unused by typography rules in US-019).
- **RuleValidationResult**: `{ success: true, findings: RuleFinding[], ruleSetVersion?: string }` or structured error.

## Non-Functional Requirements

### Performance

- **NFR-001**: Typography rule evaluation for typical frame subtree (&lt;100 text nodes) SHOULD complete in under 2 seconds [ASSUMPTION — supports BRD §8 30s total pipeline budget].

### Security

- **NFR-002**: Raw text `characters` from typography entries MUST NOT be logged at info level in production (GR-033 — may contain PII; log node IDs and rule IDs only).

### Reliability

- **NFR-003**: Empty typography dataset is valid success — zero findings, not an error (US-011 posture).
- **NFR-004**: Deterministic findings for identical input and config version (BRD §8 Maintainability).
- **NFR-005**: Rule engine MUST NOT throw at package boundary — structured errors only (GR-022).

### Accessibility

- Not applicable — no UI. Minimum font size and line height rules support accessibility outcomes indirectly (BRD §7.5).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Given labeled hierarchy-violation fixture, typography rules produce ≥1 hierarchy finding with `category: Typography` (US-019 AC1).
- **SC-002**: Given labeled fixtures for consistency, min size, line height, and font usage, each sub-rule produces ≥1 finding when violated (US-019 AC2).
- **SC-003**: 100% of typography findings have `category: 'Typography'` (US-019 AC3).
- **SC-004**: `runRuleValidation()` returns non-empty findings for violation fixture and empty findings for clean fixture — stub replaced (US-019 orchestrator).
- **SC-005**: Worker `rule_validation` stage passes typography from extraction context — integration test or benchmark demonstrates `ruleFindingCount > 0` for violation fixture (US-035).
- **SC-006**: Unit tests pass with ≥80% line coverage on typography rule modules (GR-040).
- **SC-007**: Typography types imported from `@ux-validator/design-extractor` — no circular dependencies (GR-004).

## Confirmed Facts

- **CF-001**: US-011 **COMPLETE** — `@ux-validator/design-extractor` exports `TypographyDataset`, `TypographyEntry`, `extractTypography()` with 101+ tests (`packages/design-extractor/`).
- **CF-002**: US-016–US-018 **COMPLETE** — `@ux-validator/component-classifier` exports `classifyComponents()` (`packages/component-classifier/`).
- **CF-003**: US-035 **COMPLETE** — async worker pipeline with `rule_validation` stage; integration doc at `docs/architecture/validation-pipeline-integration.md`.
- **CF-004**: `packages/rule-engine/src/index.ts` — `runRuleValidation()` is a **STUB** returning `{ success: true, findings: [] }`.
- **CF-005**: `RuleValidationInput` today only accepts `{ jobId, classifiedComponentCount }` — insufficient for typography rules.
- **CF-006**: Worker `rule-validation.stage.ts` has `ctx.extraction` with full `DesignExtractionResult` but does not pass typography to rule engine.
- **CF-007**: BRD §7.5 requires validation of: font hierarchy, font consistency, minimum font size, line height, font usage.
- **CF-008**: BRD §9 category 1 = **Typography**.
- **CF-009**: ADR-005 (PROPOSED) — modular rule engine with versioned rule sets; one validator per category family.
- **CF-010**: ADR-013 (PROPOSED) — normalized findings with category, severity, description, reason, recommendation, impact, component ref.
- **CF-011**: Module boundary: `rule-engine` owns deterministic UX rule findings; must NOT own AI or extraction (`implementation-guidelines.md`).
- **CF-012**: No typography-specific rule validators exist; no `rule_sets` DB migration implemented.

## Assumptions

- **A-001 (Non-blocking)**: Node-level `TypographyEntry` fields are sufficient for MVP hierarchy inference — role detection uses font size/weight clustering and optional hierarchy context (PROPOSED).
- **A-002 (Non-blocking)**: JSON config file in `rule-engine` package satisfies A-07 for MVP; DB-backed `rule_sets` deferred.
- **A-003 (Non-blocking)**: Component classification (US-016–US-018) is listed as dependency for epic sequencing but **not required** for typography rule input in US-019.
- **A-004 (Non-blocking)**: Severity levels follow project-standard set: `critical`, `high`, `medium`, `low` (PROPOSED — align with BRD §7.8 five severities where applicable).
- **A-005 (Non-blocking)**: Findings remain in-memory through pipeline stages; DB persistence deferred per scope boundary.

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| **US-011** | **COMPLETE** | Provides `TypographyDataset`, `extractTypography()` |
| **US-010** | **COMPLETE** | Provides `DesignHierarchy` for optional role inference |
| **US-035** | **COMPLETE** | Worker pipeline — `rule_validation` stage integration target |
| US-016–US-018 | **COMPLETE** | Epic sequencing; optional enrichment — not required input |
| US-020–US-030 | **NOT COMPLETE** | Sibling rule categories — orchestrator stubs remain empty |
| US-033 | **NOT COMPLETE** | Downstream scoring consumer of findings |
| US-038 | **NOT COMPLETE** | Downstream report UI |
| US-031 | **NOT COMPLETE** | Downstream AI review — receives rule findings as context |

## Out Of Scope

- Color, layout, spacing, accessibility, forms, buttons, navigation, and other rule categories (US-020–US-030)
- Full `rule_sets` database table and admin configuration UI
- Findings database persistence (ADR-013 table migration)
- Scoring formula integration with real findings (US-033)
- Report viewing UI (US-038)
- AI review implementation (US-031)
- Typography extraction changes (US-011)
- Component classification changes (US-016–US-018)
- HTTP API endpoint changes
- UI changes

## Open Questions

- **OQ-01 (Non-blocking)**: Hierarchy role inference — size/weight clustering only vs explicit naming heuristics (`heading`, `title`, `body` in node `name`)? [PROPOSED: combine both — naming heuristics as high-signal override]
- **OQ-02 (Non-blocking)**: Default threshold values for minimum body font size (12px vs 14px) and line height ratio (1.4 vs 1.5)? [PROPOSED: 12px body minimum, 1.5 line height ratio — document in config with rationale]
- **OQ-03 (Non-blocking)**: Should incomplete typography entries (missing `fontSize`) generate a separate data-quality finding vs silent skip? [PROPOSED: silent skip for MVP; log at debug only]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-010 | US-019 AC1–AC3 | BRD §7.5, §9; ADR-013 |
| FR-011–FR-015 | US-019, ADR-005 | Orchestrator first slice; stub replacement |
| FR-016–FR-018 | US-035 | validation-pipeline-integration.md |
| FR-019–FR-021 | GR-003, GR-004 | Module boundaries |
| FR-022–FR-024 | GR-040, GR-041 | Constitution testing |
| FR-025–FR-026 | GR-073 | Documentation |
| FR-027–FR-033 | Scope boundaries | PM mandate; US-020+ deferred |
| NFR-001–NFR-005 | BRD §8 | Performance, reliability |
| NFR-002 | GR-033 | Secure logging |
| SC-001–SC-007 | Acceptance criteria | US-019 AC1–AC3 |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-011 | **Upstream** — provides `TypographyDataset` |
| US-010 | **Upstream** — provides `DesignHierarchy` for optional role inference |
| US-035 | **Integration** — worker `rule_validation` stage wires rule engine |
| US-020+ | **Sibling** — future orchestrator plugins; empty until implemented |
| US-033 | **Downstream** — scoring consumes findings |
| US-031 | **Downstream** — AI review grounded on rule findings (ADR-006) |
| US-038 | **Downstream** — report displays findings by category |
