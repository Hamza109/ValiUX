# Tasks: Validate Typography UX Rules

**Input**: Design documents from `/specs/typography-ux-rules/`

**Prerequisites**: `plan.md`, `spec.md`, **US-011 COMPLETE** (`TypographyDataset` in `@ux-validator/design-extractor`), **US-035 COMPLETE** (worker pipeline with stub `rule_validation` stage)

**Tests**: Unit tests with labeled fixtures (GR-040, FR-022–FR-023). Per-rule violation fixtures for SC-001–SC-002. ≥80% line coverage on validators + utils (SC-006). Worker integration test for SC-005. No E2E — no UI surface.

**Organization**: Extend `packages/rule-engine`; touch `apps/worker` rule validation stage only. Branch `019-validate-typography-ux-rules`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel
- **[Story]**: User story label (`[US1]`–`[US8]` per spec.md)

---

## Phase 1: Package Dependencies & Types (Priority: P1) 🎯

**Goal**: `@ux-validator/rule-engine` has design-extractor dependency, ADR-013 finding types, extended validation input, and error codes

**Independent Test**: `npm run build -w @ux-validator/rule-engine` succeeds; types importable; `TypographyDataset` resolves from `@ux-validator/design-extractor` (SC-007)

**Requirements**: FR-019, FR-020, FR-011, FR-007, FR-008, FR-010, FR-013

**Plan reference**: Phase 1 — Types, config, package deps

- [ ] T001 Update `packages/rule-engine/package.json` — add `@ux-validator/design-extractor` workspace dependency; ensure `jest` scripts present (FR-020)
- [ ] T002 [P] Create `packages/rule-engine/jest.config.js` — `collectCoverageFrom` targeting `src/validators/`, `src/utils/`, `src/orchestrator/`, `src/config/` (SC-006)
- [ ] T003 [P] Create `packages/rule-engine/src/types/rule-error.codes.ts` — export `RULE_TYPOGRAPHY_MISSING`, `RULE_TYPOGRAPHY_INVALID`, `RULE_CONFIG_LOAD_FAILED`, `RULE_VALIDATION_FAILED` (FR-013)
- [ ] T004 [P] Create `packages/rule-engine/src/types/rule-finding.types.ts` — define `FindingSeverity`, `ComponentRef`, `RuleFinding` per ADR-013 plan data model (FR-007, FR-008, FR-010)
- [ ] T005 [P] Create `packages/rule-engine/src/types/typography-rule.types.ts` — define `TypographyRuleConfig`, `TypographyRuleInput`, `InferredRole`, `TypographyRuleResult` discriminated union (FR-001, FR-009)
- [ ] T006 [P] Create `packages/rule-engine/src/types/rule-validation.types.ts` — define extended `RuleValidationInput` (`typography`, optional `hierarchy`, `classifiedComponentCount?`), `RuleValidationResult`, `RuleValidationError` (FR-011)
- [ ] T007 [US3] Update `packages/rule-engine/src/index.ts` — export all public types, error codes, placeholder signatures for `runTypographyRules` and updated `runRuleValidation` (FR-019)

**Checkpoint**: Package builds; types export without validator implementation

---

## Phase 2: Rule Config & Finding Factory (Priority: P1) 🎯

**Goal**: Versioned typography thresholds load from JSON; normalized findings built consistently

**Independent Test**: `loadTypographyConfig()` returns v1 defaults; `createTypographyFinding()` produces ADR-013 shape with `category: 'Typography'`

**Requirements**: FR-009, FR-007, FR-008, FR-010, A-07

**Plan reference**: Data Model — TypographyRuleConfig v1 defaults

- [ ] T008 [US8] Create `packages/rule-engine/src/rule-sets/typography/v1.json` — thresholds: `minimumBodyFontSizePx: 12`, `minimumCaptionFontSizePx: 10`, `minimumLineHeightRatio: 1.5`, `maxFontFamiliesPerRoleGroup: 1`, `hierarchyMinSizeSteps: 2`, `displayFontFamilies` array (OQ-02 resolution; FR-009)
- [ ] T009 [US8] Create `packages/rule-engine/src/config/load-typography-config.ts` — export `loadTypographyConfig(version?)` loading bundled JSON; validate required fields; return structured error on missing/invalid config (FR-009, US-008 AC3)
- [ ] T010 [P] [US3] Create `packages/rule-engine/src/utils/finding-factory.ts` — export `createTypographyFinding(params)` building `RuleFinding` with `source: 'rule_engine'`, `category: 'Typography'`, stable `id` (hash of ruleId+nodeId), `ruleSetVersion` (FR-007, FR-008, FR-010)
- [ ] T011 [P] Create `packages/rule-engine/test/config/load-typography-config.spec.ts` — valid load, missing file error, invalid JSON shape error (US-008)
- [ ] T012 [US3] Create `packages/rule-engine/test/utils/finding-factory.spec.ts` — assert all ADR-013 fields populated; `category` always `Typography` (SC-003)

**Checkpoint**: Config loader and finding factory tests green

---

## Phase 3: Role Inference Utilities (Priority: P1) 🎯

**Goal**: Text roles (heading/body/caption) inferred from naming heuristics and size/weight clustering

**Independent Test**: Fixture with varied sizes and named nodes → correct role map; flat single-size frame → all body role (OQ-01)

**Requirements**: FR-002 (supports hierarchy), A-001

**Plan reference**: Technical Approach §1 — Role inference

- [ ] T013 [P] [US1] Create `packages/rule-engine/src/utils/naming-heuristics.ts` — export `inferRoleFromName(name)` matching heading/title/h1-h6/subtitle/caption/label/body patterns (OQ-01)
- [ ] T014 [US1] Create `packages/rule-engine/src/utils/role-inference.ts` — export `inferTextRoles(entries, hierarchy?)` combining naming pass, size clustering, weight pass; return `Map<string, InferredRole>` (FR-002; plan §1)
- [ ] T015 [P] [US1] Create `packages/rule-engine/test/fixtures/clean-typography-scale.json` — TypographyDataset with clear heading/body/caption scale (positive control)
- [ ] T016 [P] [US1] Create `packages/rule-engine/test/fixtures/hierarchy-flat-sizes.json` — heading and body at same fontSize (violation fixture)
- [ ] T017 [US1] Create `packages/rule-engine/test/role-inference.spec.ts` — naming heuristics, clustering, flat-scale fixture roles, single-node frame (spec edge case)

**Checkpoint**: Role inference tests green

---

## Phase 4: User Story 1 — Font Hierarchy Validator (Priority: P1) 🎯

**Goal**: Hierarchy rule detects flat scale and inverted weight violations

**Independent Test**: Run `hierarchy.rule.ts` on `hierarchy-flat-sizes.json` → ≥1 finding with `ruleId` matching `typography.hierarchy.*` (SC-001)

**Requirements**: FR-002, SC-001

**Plan reference**: Validator rules — hierarchy.rule.ts

- [ ] T018 [US1] Create `packages/rule-engine/src/validators/typography/hierarchy.rule.ts` — export `evaluateHierarchy(entries, roles, config)` detecting `typography.hierarchy.flat_scale` and `typography.hierarchy.inverted_weight` (FR-002)
- [ ] T019 [US1] Create `packages/rule-engine/test/hierarchy.rule.spec.ts` — flat scale violation produces finding; clean scale produces none; finding references `componentRef.nodeId` (US-001 AC1–AC3)
- [ ] T020 [P] [US1] Create `packages/rule-engine/test/fixtures/labeled/hierarchy-violation.manifest.json` — expected findings for SC-001 gate

**Checkpoint**: Hierarchy rule tests green

---

## Phase 5: User Story 2a — Font Consistency Validator (Priority: P1) 🎯

**Goal**: Consistency rule detects mixed font families within same role group

**Independent Test**: Run on `inconsistent-label-fonts.json` → finding with `typography.consistency.mixed_families` (SC-002)

**Requirements**: FR-003, SC-002

- [ ] T021 [US2] Create `packages/rule-engine/test/fixtures/inconsistent-label-fonts.json` — multiple label-role entries with different `fontFamily` (FR-003)
- [ ] T022 [US2] Create `packages/rule-engine/src/validators/typography/consistency.rule.ts` — export `evaluateConsistency(entries, roles, config)` (FR-003)
- [ ] T023 [US2] Create `packages/rule-engine/test/consistency.rule.spec.ts` — mixed families violation; consistent families pass (US-002 AC2)
- [ ] T024 [P] [US2] Create `packages/rule-engine/test/fixtures/labeled/consistency-violation.manifest.json` (SC-002)

**Checkpoint**: Consistency rule tests green

---

## Phase 6: User Story 2b — Minimum Font Size Validator (Priority: P1) 🎯

**Goal**: Min size rule detects body text below configured threshold

**Independent Test**: Run on `body-too-small.json` → finding with `typography.min_size.body_below_threshold` (SC-002)

**Requirements**: FR-004, SC-002

- [ ] T025 [P] [US2] Create `packages/rule-engine/test/fixtures/body-too-small.json` — body role entry with `fontSize: 10` (below 12px threshold)
- [ ] T026 [US2] Create `packages/rule-engine/src/validators/typography/min-font-size.rule.ts` — export `evaluateMinFontSize(entries, roles, config)` (FR-004)
- [ ] T027 [US2] Create `packages/rule-engine/test/min-font-size.rule.spec.ts` — below threshold violation; at-threshold pass; skip missing fontSize (OQ-03)
- [ ] T028 [P] [US2] Create `packages/rule-engine/test/fixtures/labeled/min-size-violation.manifest.json` (SC-002)

**Checkpoint**: Min font size rule tests green

---

## Phase 7: User Story 2c — Line Height Validator (Priority: P1) 🎯

**Goal**: Line height rule detects readability violations

**Independent Test**: Run on `tight-line-height.json` → finding with `typography.line_height.below_minimum` (SC-002)

**Requirements**: FR-005, SC-002

- [ ] T029 [P] [US2] Create `packages/rule-engine/test/fixtures/tight-line-height.json` — body entry with lineHeight ratio &lt; 1.5
- [ ] T030 [US2] Create `packages/rule-engine/src/validators/typography/line-height.rule.ts` — export `evaluateLineHeight(entries, roles, config)` using `NormalizedLineHeight` from design-extractor types (FR-005)
- [ ] T031 [US2] Create `packages/rule-engine/test/line-height.rule.spec.ts` — below minimum violation; adequate pass; skip missing lineHeight (spec edge case)
- [ ] T032 [P] [US2] Create `packages/rule-engine/test/fixtures/labeled/line-height-violation.manifest.json` (SC-002)

**Checkpoint**: Line height rule tests green

---

## Phase 8: User Story 2d — Font Usage Validator (Priority: P1) 🎯

**Goal**: Font usage rule detects display/decorative fonts on body-length text

**Independent Test**: Run on `display-font-body.json` → finding with `typography.font_usage.display_on_body` (SC-002)

**Requirements**: FR-006, SC-002

- [ ] T033 [P] [US2] Create `packages/rule-engine/test/fixtures/display-font-body.json` — body role with display font family and long `characters` string
- [ ] T034 [US2] Create `packages/rule-engine/src/validators/typography/font-usage.rule.ts` — export `evaluateFontUsage(entries, roles, config)` (FR-006)
- [ ] T035 [US2] Create `packages/rule-engine/test/font-usage.rule.spec.ts` — display font on body violation; display font on short heading pass (US-002 AC4)
- [ ] T036 [P] [US2] Create `packages/rule-engine/test/fixtures/labeled/font-usage-violation.manifest.json` (SC-002)

**Checkpoint**: Font usage rule tests green

---

## Phase 9: Typography Orchestrator — runTypographyRules (Priority: P1) 🎯

**Goal**: `runTypographyRules()` validates input, runs all five validators, dedupes findings, handles empty dataset

**Independent Test**: Violation fixtures → non-empty findings; `empty-typography.json` → `{ success: true, findings: [] }`; all findings `category: Typography` (SC-003, FR-015)

**Requirements**: FR-001, FR-007, FR-014, FR-015, SC-003

**Plan reference**: Phase 4 — Typography orchestrator

- [ ] T037 [P] [US7] Create `packages/rule-engine/test/fixtures/empty-typography.json` — zero entries dataset (FR-015)
- [ ] T038 [US4] Create `packages/rule-engine/src/validators/typography/typography.validator.ts` — export `runTypographyRules(input)` pipeline: validate input → load config → infer roles → run 5 validators → dedupe by nodeId+ruleId → return result with `ruleSetVersion` (FR-001, FR-014)
- [ ] T039 [US4] Implement input validation in `typography.validator.ts` — missing/null typography → structured error `RULE_TYPOGRAPHY_MISSING`; validate `rootNodeId` present (FR-013, FR-014)
- [ ] T040 [US7] Implement empty dataset early exit in `typography.validator.ts` — zero entries → success with empty findings (FR-015, US-007)
- [ ] T041 [US1] Create `packages/rule-engine/test/typography.validator.spec.ts` — full pipeline on violation fixture; empty dataset; all findings category Typography; no throw on boundary (SC-003, GR-022)
- [ ] T042 [P] [US1] Create `packages/rule-engine/test/fixtures/labeled/clean-typography.manifest.json` — zero expected findings positive control

**Checkpoint**: `runTypographyRules()` tests green for all fixture types

---

## Phase 10: User Story 5 — runRuleValidation Orchestrator (Priority: P1) 🎯

**Goal**: `runRuleValidation()` replaces stub — delegates to typography validator only

**Independent Test**: `runRuleValidation({ typography })` returns non-empty findings for violation fixture, empty for clean fixture; missing typography → structured error (SC-004)

**Requirements**: FR-011, FR-012, FR-013, FR-014, FR-015, SC-004

**Plan reference**: Phase 5 — Orchestrator plugin pattern

- [ ] T043 [US5] Create `packages/rule-engine/src/orchestrator/run-rule-validation.ts` — export `runRuleValidation(input)` with `CATEGORY_VALIDATORS` array (typography only); validate typography present; merge findings (FR-012, ADR-005)
- [ ] T044 [US5] Update `packages/rule-engine/src/index.ts` — re-export from orchestrator; remove inline stub implementation (FR-012)
- [ ] T045 [US5] Create `packages/rule-engine/test/run-rule-validation.spec.ts` — violation → non-empty; clean → empty; missing typography → error; no throw (SC-004, FR-014)
- [ ] T046 [US5] Add no-throw guarantee test — invalid input paths return discriminated union, never throw (GR-022)

**Checkpoint**: Stub replaced; orchestrator tests green

---

## Phase 11: User Story 6 — Worker Rule Validation Stage (Priority: P1) 🎯

**Goal**: Worker passes extraction typography + hierarchy to rule engine; stores findings on context

**Independent Test**: Stage execute with mock `ctx.extraction` containing violation fixture → `ruleFindingCount > 0` (SC-005)

**Requirements**: FR-016, FR-017, FR-018, SC-005

**Plan reference**: Phase 6 — Worker integration

- [ ] T047 [US6] Update `apps/worker/src/pipeline/pipeline.types.ts` — add optional `ruleFindings?: import('@ux-validator/rule-engine').RuleFinding[]` to `PipelineContext` (PA-003)
- [ ] T048 [US6] Update `apps/worker/src/pipeline/stages/rule-validation.stage.ts` — pass `ctx.extraction.typography`, `ctx.extraction.hierarchy` to `runRuleValidation()`; set `ctx.ruleFindings` and `ctx.ruleFindingCount`; return `RULE_VALIDATION_FAILED` on error (FR-016, FR-017, FR-018)
- [ ] T049 [US6] Add guard in `rule-validation.stage.ts` — if `ctx.extraction` missing, fail stage with meaningful error (FR-018)
- [ ] T050 [US6] Create or update `apps/worker/test/rule-validation.stage.spec.ts` — mock extraction with typography violation fixture; assert `ruleFindingCount > 0` and findings stored (SC-005, FR-024)
- [ ] T051 [US6] Update `apps/worker/src/pipeline/pipeline.orchestrator.ts` if needed — initialize `ruleFindings: undefined` in context factory (PA-003)

**Checkpoint**: Worker integration test green

---

## Phase 12: Labeled Fixtures Gate & Coverage (Priority: P1) 🎯

**Goal**: All labeled manifests pass; coverage ≥80% on rule modules

**Independent Test**: `npm run test -w @ux-validator/rule-engine` with coverage meets SC-006; labeled manifest runner passes SC-001–SC-003

**Requirements**: FR-022, FR-023, SC-001, SC-002, SC-003, SC-006

- [ ] T052 [US1] Create `packages/rule-engine/test/labeled-manifest.runner.spec.ts` — iterate `test/fixtures/labeled/*.manifest.json`; assert expected `ruleId`, `category`, `nodeIds` per manifest (SC-001, SC-002, SC-003)
- [ ] T053 [US1] Run coverage gate — `npm run test -w @ux-validator/rule-engine -- --coverage`; verify ≥80% lines on `src/validators/`, `src/utils/`, `src/orchestrator/` (SC-006, GR-040)
- [ ] T054 [P] [US4] Add adapter test in `typography.validator.spec.ts` — build `TypographyDataset` from `extractDesign(fixture)` output; verify finding nodeIds exist in dataset entries (FR-020, US-004 AC1)

**Checkpoint**: All tests green; coverage gate met

---

## Phase 13: Architecture Documentation (Priority: P2) 🎯

**Goal**: Integration contracts documented; cross-links updated

**Independent Test**: Docs exist and reference correct APIs and pipeline stage behavior

**Requirements**: FR-025, FR-026, GR-073

- [ ] T055 Create `docs/architecture/rule-engine-integration.md` — document `runTypographyRules`, `runRuleValidation`, input/output contracts, config versioning, worker stage wiring, ADR-005 plugin extension point for US-020+ (FR-025)
- [ ] T056 Update `docs/architecture/validation-pipeline-integration.md` — `rule_validation` stage no longer full stub; typography findings produced; add `RULE_VALIDATION_FAILED` error code (FR-025)
- [ ] T057 Update `docs/architecture/design-extraction-integration.md` — confirm US-019 downstream consumer active with API reference (FR-026)

**Checkpoint**: Documentation complete

---

## Phase 14: Build Verification & Definition of Done (Priority: P2) 🎯

**Goal**: Monorepo builds; worker tests pass; no regressions in pipeline benchmark

**Independent Test**: `npm run build` and `npm run test -w @ux-validator/worker` succeed

**Requirements**: GR-070, GR-072

- [ ] T058 Run `npm run build -w @ux-validator/rule-engine` — verify dist exports (FR-019)
- [ ] T059 Run `npm run build -w @ux-validator/worker` — verify stage compiles with extended types
- [ ] T060 Run `npm run test -w @ux-validator/worker` — full worker test suite green
- [ ] T061 [P] Run `npm run benchmark:pipeline -w @ux-validator/worker` — verify still &lt; 30s with typography rules enabled (NFR-001; informational)

**Checkpoint**: Build and test verification complete

---

## Dependencies & Execution Order

```text
Phase 1 (T001–T007)
  → Phase 2 (T008–T012)
  → Phase 3 (T013–T017)
  → Phases 4–8 (T018–T036) — validators can parallelize after Phase 3
  → Phase 9 (T037–T042)
  → Phase 10 (T043–T046)
  → Phase 11 (T047–T051)
  → Phase 12 (T052–T054)
  → Phase 13 (T055–T057)
  → Phase 14 (T058–T061)
```

**Parallel opportunities**: T003–T006 after T001; validator phases 4–8 after T017; T055–T057 parallel with T052–T054.

---

## Definition of Done

- [ ] All 61 tasks complete
- [ ] `runRuleValidation()` returns real typography findings — stub removed (SC-004)
- [ ] All five BRD §7.5 typography areas have passing unit tests (SC-001, SC-002)
- [ ] 100% typography findings have `category: 'Typography'` (SC-003)
- [ ] Worker `rule_validation` stage wired with integration test (SC-005)
- [ ] ≥80% line coverage on rule-engine validators/utils (SC-006)
- [ ] `docs/architecture/rule-engine-integration.md` created
- [ ] No changes to `apps/api`, `apps/web`, scoring formula, or findings DB
- [ ] PR on branch `019-validate-typography-ux-rules`

---

## Requirement → Task Index

| Requirement | Tasks |
|-------------|-------|
| FR-001 | T038 |
| FR-002 | T018–T020 |
| FR-003 | T021–T024 |
| FR-004 | T025–T028 |
| FR-005 | T029–T032 |
| FR-006 | T033–T036 |
| FR-007–FR-010 | T004, T010, T012 |
| FR-009 | T008–T009 |
| FR-011–FR-015 | T006, T038–T040, T043–T046 |
| FR-016–FR-018 | T047–T051 |
| FR-019–FR-021 | T001, T007, T044 |
| FR-022–FR-024 | T019, T023, T027, T031, T035, T041, T045, T050, T052 |
| FR-025–FR-026 | T055–T057 |
| SC-001–SC-007 | T020, T024, T028, T032, T036, T041, T045, T050, T052–T054 |
