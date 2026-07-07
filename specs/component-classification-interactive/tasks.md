# Tasks: Classify Interactive UI Components

**Input**: Design documents from `/specs/component-classification-interactive/`

**Prerequisites**: `plan.md`, `spec.md`, **US-010 through US-015 COMPLETE** (`packages/design-extractor` with `extractDesign()` returning `DesignHierarchy` and `VariablesComponentsDataset`)

**Tests**: Unit tests with fixture JSON (GR-040, FR-020–FR-022). Macro-averaged per-category recall ≥80% on labeled fixtures (SC-005). No E2E — no UI/API surface. No `apps/api` or `apps/web` tasks (FR-028).

**Organization**: Tasks establish new `packages/component-classifier` library. Library-only scope on branch `016-component-classification-interactive`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel
- **[Story]**: User story label (`[US1]`–`[US6]` per spec.md)

---

## Phase 1: Package Scaffold & Types (Priority: P1) 🎯

**Goal**: `@ux-validator/component-classifier` package exists with public types, error codes, and monorepo build wiring

**Independent Test**: `npm run build -w @ux-validator/component-classifier` succeeds; types importable from package entry without circular dependency on `@ux-validator/design-extractor` (SC-007)

**Requirements**: FR-001, FR-003, FR-004, FR-014, FR-015

**Plan reference**: Phase 1 — Package Scaffold & Types

**Blocking prerequisite**: US-010–US-015 exports available in `@ux-validator/design-extractor`

- [ ] T001 Create `packages/component-classifier/package.json` — name `@ux-validator/component-classifier`, workspace dependency on `@ux-validator/design-extractor`, scripts `build`/`test`/`clean` mirroring `packages/design-extractor/package.json` (FR-001)
- [ ] T002 [P] Create `packages/component-classifier/tsconfig.json` — strict TypeScript, `rootDir: ./src`, `outDir: ./dist`, mirror `packages/design-extractor/tsconfig.json`
- [ ] T003 [P] Create `packages/component-classifier/jest.config.js` — `collectCoverageFrom` targeting `src/classifiers/`, `src/resolvers/`, `src/interactive.classifier.ts`, `src/utils/` (SC-006)
- [ ] T004 [P] Update root `package.json` `build` script — add `npm run build -w @ux-validator/component-classifier` after `design-extractor` and before `api` (plan — root monorepo touch)
- [ ] T005 [P] [US4] Create `packages/component-classifier/src/types/classification-error.codes.ts` — export `CLASSIFICATION_HIERARCHY_MISSING`, `CLASSIFICATION_ROOT_MISMATCH`, `CLASSIFICATION_VARIABLES_MISSING`, `CLASSIFICATION_SCOPE_VIOLATION` constants (FR-013; plan error codes table)
- [ ] T006 [P] [US4] Create `packages/component-classifier/src/types/classified-component.types.ts` — define `InteractiveComponentType` (`button` | `input_field` | `form` only), `ClassificationMethod` (`instance_match` | `heuristic`), `ClassifiedComponent`, `FormGrouping` with fields per spec Key Entities (FR-003, FR-004, FR-014, FR-015)
- [ ] T007 [P] [US4] Create `packages/component-classifier/src/types/interactive-classification.types.ts` — define `InteractiveClassificationInput`, `InteractiveClassificationDataset`, `ClassificationError`, `InteractiveClassificationResult` discriminated union, stub `ComponentClassificationInput`/`ComponentClassificationResult` for future US-017/018 (FR-002, FR-003, FR-013)
- [ ] T008 [US4] Create `packages/component-classifier/src/index.ts` — export all public types, error codes, and placeholder function signatures for `classifyInteractiveComponents` and `classifyComponents` (FR-003)

**Checkpoint**: Package builds; types export without implementation logic

---

## Phase 2: Input Validation, Lookups & Adapter (Priority: P1) 🎯

**Goal**: Classification input validated; extraction output adapter and hierarchy/definition lookup utilities unit-tested

**Independent Test**: `toInteractiveClassificationInput(extractDesign(...))` produces valid input; missing hierarchy and root mismatch return structured errors — no throw (US-006)

**Requirements**: FR-011, FR-013, FR-016, FR-017, GR-004, GR-012, GR-022

**Plan reference**: Phase 2 — User Story 4 — Input Validation & Lookups

- [ ] T009 [P] [US4] Create `packages/component-classifier/src/utils/subtree-scope.ts` — export `isNodeInSubtree(nodeId, hierarchy)` and `filterNodesInSubtree(nodeIds, hierarchy)` scoped to extraction provenance (FR-011)
- [ ] T010 [P] [US4] Create `packages/component-classifier/src/utils/definition-lookup.ts` — export `buildDefinitionByComponentId(definitions)` returning `Map<string, ComponentDefinitionEntry>` from `@ux-validator/design-extractor` (FR-010, FR-017)
- [ ] T011 [P] [US4] Create `packages/component-classifier/src/utils/hierarchy-lookup.ts` — export `buildNodeById(hierarchy)`, `getAncestorChain(nodeId, hierarchy)`, `getDescendantNodeIds(nodeId, hierarchy)` for form grouping (FR-011)
- [ ] T012 [US4] Create `packages/component-classifier/src/adapters/extraction.adapter.ts` — export `toInteractiveClassificationInput(extraction)` mapping `extractDesign()` success shape to `InteractiveClassificationInput` using shared `fileId`, `rootNodeId`, `hierarchyRootNodeId`, `hierarchy`, `variablesComponents`, optional `layout`/`media` (FR-016, A-005)
- [ ] T013 [US4] Create `packages/component-classifier/src/interactive.classifier.ts` — export `classifyInteractiveComponents(input)` skeleton with `validateInput(input): ClassificationError | null` checking missing hierarchy/empty nodes, missing `variablesComponents`, `rootNodeId`/`hierarchyRootNodeId` mismatch vs `hierarchy.rootNodeId` (FR-013, US-006 AC1–AC2)
- [ ] T014 [US6] Implement no-throw boundary in `interactive.classifier.ts` — all validation failures return `{ success: false, error }`; wrap internal logic in try/catch only if needed to guarantee GR-022 compliance (FR-013, US-006 AC3)
- [ ] T015 [P] [US4] Create `packages/component-classifier/test/fixtures/invalid-missing-hierarchy.json` — fixture metadata for error-path tests (FR-021)
- [ ] T016 [P] [US6] Create `packages/component-classifier/test/fixtures/root-node-id-mismatch.json` — hierarchy with provenance ID mismatch (FR-021)
- [ ] T017 [US4] Create `packages/component-classifier/test/interactive.classifier.spec.ts` — validation tests: missing hierarchy → `CLASSIFICATION_HIERARCHY_MISSING`, root mismatch → `CLASSIFICATION_ROOT_MISMATCH`, missing variables → `CLASSIFICATION_VARIABLES_MISSING`; assert no thrown exceptions (US-006; SC-008)
- [ ] T018 [US4] Add adapter test in `interactive.classifier.spec.ts` — `extractDesign(fixture)` → `toInteractiveClassificationInput()` → verify provenance IDs and hierarchy reference match extraction output (FR-016, US-004 AC1)

**Checkpoint**: Validation and adapter tests green; orchestrator returns structured errors

---

## Phase 3: Resolvers — Instance Match & Naming Heuristics (Priority: P1) 🎯

**Goal**: Deterministic resolvers map instance-definition pairs and node names to type signals

**Independent Test**: Resolver unit tests pass for button/input definition names, keys, and heuristic node names

**Requirements**: FR-009, FR-010, A-001, A-002, A-004

**Plan reference**: Technical Approach §4–5 — Instance-definition match and naming heuristic fallback

- [ ] T019 [P] [US1] Create `packages/component-classifier/src/resolvers/naming-pattern.resolver.ts` — export `resolveNamingPattern(name, key?)` applying token-bound regex families for `button`, `input_field`, optional `form` per plan tables; return null on ambiguous dual-match (OQ-01)
- [ ] T020 [US1] Create `packages/component-classifier/src/resolvers/instance-definition.resolver.ts` — export `resolveInstanceDefinitionMatch(instance, definition)` joining `ComponentInstanceEntry` + `ComponentDefinitionEntry`; check definition `name`/`key`, instance `name`, TEXT `componentProperties` overrides (FR-010, US-001 AC2)
- [ ] T021 [P] [US1] Create `packages/component-classifier/test/naming-pattern.resolver.spec.ts` — button patterns (`Button`, `btn`, `cta`, `submit`), input patterns (`TextField`, `input`, `password`), form patterns (`Form`, `signup`); ambiguous name returns null (OQ-01)
- [ ] T022 [P] [US1] Create `packages/component-classifier/test/instance-definition.resolver.spec.ts` — design-system Button instance → `button`; TextField instance → `input_field`; instance name fallback when definition outside subtree (US-001 AC2, US-004 AC2)

**Checkpoint**: Resolver tests green

---

## Phase 4: User Story 1 — Button Classification (Priority: P1) 🎯

**Goal**: Elements matching button patterns classified as `button` with traceable metadata

**Independent Test**: Run classification on button fixtures; each expected button labeled `button` with `instanceNodeId`/`componentId` when instance-matched (US-001)

**Requirements**: FR-005, FR-008, SC-001

**Plan reference**: Phase 3 — User Story 1 — Button Classification

- [ ] T023 [US1] Create `packages/component-classifier/src/classifiers/button.classifier.ts` — export `classifyButtons(context)` aggregating instance-match and heuristic signals for button type; set `classificationMethod` per signal source (FR-005, FR-009)
- [ ] T024 [US1] Wire instance-match pass in `interactive.classifier.ts` — build lookups, run button classifier instance pass over `variablesComponents.instances`, filter candidates to subtree via `subtree-scope.ts` (FR-011, FR-010)
- [ ] T025 [US1] Wire heuristic pass in `interactive.classifier.ts` — classify unmatched `FRAME`/`GROUP`/`INSTANCE` hierarchy nodes via naming-pattern resolver (US-001 AC3)
- [ ] T026 [P] [US1] Create `packages/component-classifier/test/fixtures/button-component-instances.json` — design-system Button `ComponentInstanceEntry` fixtures with matching definitions (FR-021)
- [ ] T027 [P] [US1] Create `packages/component-classifier/test/fixtures/heuristic-named-buttons.json` — FRAME nodes named e.g. `Primary Button` without component instances (FR-021)
- [ ] T028 [US1] Create `packages/component-classifier/test/button.classifier.spec.ts` — verify instance-match labels `button` with `componentId`; heuristic-named frames classified when pattern matches (US-001 AC1–AC3; SC-001)
- [ ] T029 [US1] Add button acceptance tests in `interactive.classifier.spec.ts` — end-to-end `classifyInteractiveComponents()` on button fixtures; classified `nodeId`s ⊆ hierarchy nodes (US-001 AC4 downstream filterability; FR-011)

**Checkpoint**: Button classification tests green

---

## Phase 5: User Story 2 — Input Field Classification & Conflict Resolution (Priority: P1) 🎯

**Goal**: Input field patterns classified; exactly one `componentType` per `nodeId`

**Independent Test**: Input fixtures classified as `input_field`; conflict fixture yields single type per node (US-002)

**Requirements**: FR-006, FR-008, SC-002

**Plan reference**: Phase 4 — User Story 2 — Input Field Classification

- [ ] T030 [US2] Create `packages/component-classifier/src/classifiers/input-field.classifier.ts` — export `classifyInputFields(context)` with instance-match and heuristic passes parallel to button classifier (FR-006)
- [ ] T031 [US2] Create `packages/component-classifier/src/resolvers/conflict.resolver.ts` — export `resolveConflicts(instanceSignals, heuristicSignals)` enforcing: instance_match wins over heuristic; ambiguous dual heuristic → skip; never two records per `nodeId` (FR-008, A-004, US-002 AC4)
- [ ] T032 [US2] Wire input-field classifier and conflict resolver in `interactive.classifier.ts` — merge button + input signals through conflict resolver before dataset assembly (FR-008)
- [ ] T033 [P] [US2] Create `packages/component-classifier/test/fixtures/input-field-instances.json` — TextField/Input component instances (FR-021)
- [ ] T034 [P] [US2] Create `packages/component-classifier/test/fixtures/conflict-button-input-signals.json` — node with dual button/input heuristic signals (FR-021)
- [ ] T035 [US2] Create `packages/component-classifier/test/input-field.classifier.spec.ts` — instance and heuristic input_field classification (US-002 AC1–AC2; SC-002)
- [ ] T036 [US2] Create `packages/component-classifier/test/conflict.resolver.spec.ts` — instance precedence over heuristic; single type per node; ambiguous dual-match skipped (US-002 AC4; FR-008)
- [ ] T037 [US2] Add conflict integration test in `interactive.classifier.spec.ts` — `conflict-button-input-signals.json` produces exactly one `ClassifiedComponent` per conflicting `nodeId` (US-002 AC4)

**Checkpoint**: Input field and conflict resolution tests green

---

## Phase 6: User Story 3 — Form Grouping (Priority: P1) 🎯

**Goal**: Form groupings identified with stable IDs; member input fields linked via `formGroupId`

**Independent Test**: Form fixture produces `FormGrouping` with correct members and optional submit `buttonNodeId` (US-003)

**Requirements**: FR-007, FR-014, FR-015, SC-003

**Plan reference**: Phase 5 — User Story 3 — Form Grouping

- [ ] T038 [US3] Create `packages/component-classifier/src/classifiers/form-grouping.classifier.ts` — export `resolveFormGroupings(inputFields, buttons, hierarchy)` implementing nearest `FRAME`/`GROUP` ancestor with ≥2 classified `input_field` descendants; deterministic `formGroupId` (`form:{containerNodeId}`); optional submit `buttonNodeId` among descendants (FR-007, A-003, OQ-02)
- [ ] T039 [US3] Implement `attachFormGroupIds(classifiedComponents, formGroupings)` in `interactive.classifier.ts` — set `formGroupId` on member `input_field` records (FR-014, US-002 AC3)
- [ ] T040 [US3] Wire form grouping pass in `interactive.classifier.ts` after conflict resolution — emit `formGroupings[]` in success dataset (FR-007)
- [ ] T041 [US3] Implement optional `componentType: 'form'` on container when instance-definition match identifies explicit Form component — `FormGrouping` remains canonical (OQ-03)
- [ ] T042 [P] [US3] Create `packages/component-classifier/test/fixtures/form-with-submit.json` — container with ≥2 input instances + submit button (FR-021)
- [ ] T043 [P] [US3] Create `packages/component-classifier/test/fixtures/isolated-single-input.json` — single `input_field`, no `FormGrouping` (US-003 AC3)
- [ ] T044 [P] [US3] Create `packages/component-classifier/test/fixtures/nested-form-containers.json` — nested containers verifying nearest-ancestor grouping wins (OQ-02)
- [ ] T045 [US3] Create `packages/component-classifier/test/form-grouping.classifier.spec.ts` — grouped form members + optional `buttonNodeId`; isolated input produces no grouping; submit-only container produces no grouping (US-003 AC1–AC4; SC-003)
- [ ] T046 [US3] Add form grouping integration tests in `interactive.classifier.spec.ts` — verify `formGroupId` on members references emitted `FormGrouping.formGroupId` (US-002 AC3)

**Checkpoint**: Form grouping tests green

---

## Phase 7: User Story 5 — Empty Success & Determinism (Priority: P1) 🎯

**Goal**: Valid subtrees with no interactive patterns succeed with empty arrays; repeated runs produce identical output

**Independent Test**: Typography/layout-only fixture returns `{ success: true, classifiedComponents: [], formGroupings: [] }` (US-005)

**Requirements**: FR-012, NFR-003, NFR-004, SC-004

**Plan reference**: Phase 6 — User Story 5 — Empty Success

- [ ] T047 [US5] Implement empty dataset success path in `interactive.classifier.ts` — zero matches after all passes returns success with provenance metadata (`fileId`, `rootNodeId`, `hierarchyRootNodeId`, `classifiedAt` ISO timestamp) and empty arrays (FR-012, NFR-003)
- [ ] T048 [P] [US5] Create `packages/component-classifier/test/fixtures/no-interactive-patterns.json` — typography/layout-only subtree (FR-021)
- [ ] T049 [US5] Add empty dataset tests in `interactive.classifier.spec.ts` — success with empty arrays, no error, no throw (US-005 AC1; SC-004)
- [ ] T050 [US5] Add determinism test in `interactive.classifier.spec.ts` — identical input produces identical `classifiedComponents` and `formGroupings` on repeated calls (NFR-004)

**Checkpoint**: Empty success and determinism tests green

---

## Phase 8: Unit Tests, Fixtures & Coverage (Priority: P1) 🎯

**Goal**: Full unit test suite for classifiers/resolvers/orchestrator; line coverage ≥80%

**Independent Test**: `npm run test -w @ux-validator/component-classifier` passes with coverage threshold met

**Requirements**: FR-020, FR-021, SC-006

**Plan reference**: Testing Strategy — Unit Tests

- [ ] T051 [US4] Complete `interactive.classifier.spec.ts` — subtree scope assertion: all classified `nodeId`s exist in `hierarchy.nodes`; no nodes outside frame subtree classified (FR-011, US-004 AC1)
- [ ] T052 [US1] Verify `ClassifiedComponent` shape in button tests — includes `nodeId`, `componentType`, `name`, `parentNodeId`, `classificationMethod`, optional `componentId` (FR-014)
- [ ] T053 [US3] Verify `FormGrouping` shape in form tests — includes `formGroupId`, `containerNodeId`, `memberNodeIds`, optional `buttonNodeId`, optional `name` (FR-015)
- [ ] T054 [US4] Add pipeline smoke test in `packages/component-classifier/test/pipeline.integration.spec.ts` — `extractDesign(fixture)` from `@ux-validator/design-extractor` → `toInteractiveClassificationInput()` → `classifyInteractiveComponents()`; verify end-to-end without live Figma API (FR-016, FR-021)
- [ ] T055 [US4] Verify unit test line coverage ≥80% on `src/classifiers/`, `src/resolvers/`, `src/interactive.classifier.ts`, `src/utils/` via Jest `collectCoverageFrom` (GR-040; SC-006)

**Checkpoint**: All unit tests green; coverage threshold met

---

## Phase 9: Composer Stub, Integration Docs & Precision Gate (Priority: P1) 🎯

**Goal**: `classifyComponents()` stub documented; integration contract created; macro recall ≥80% on labeled fixtures

**Independent Test**: Precision spec passes; integration doc describes US-035 stage sequence; exports verified in monorepo build

**Requirements**: FR-018, FR-019, FR-022, FR-023, SC-005, SC-007, SC-008

**Plan reference**: Phase 7 — Composer Stub, Docs & Precision Gate

- [ ] T056 [US4] Create `packages/component-classifier/src/classifiers/component.classifier.ts` — export `classifyComponents(input)` stub delegating to `classifyInteractiveComponents()`; return namespaced dataset with `interactive` slice only; placeholder comments for US-017/US-018 (FR-019, FR-023)
- [ ] T057 [US4] Finalize `packages/component-classifier/src/index.ts` — export `classifyInteractiveComponents`, `classifyComponents`, `toInteractiveClassificationInput`, resolver helpers, all public types; verify one-way import from `@ux-validator/design-extractor` only (FR-003, FR-017, SC-007)
- [ ] T058 [US4] Create `docs/architecture/component-classification-integration.md` — document upstream `extractDesign()` handoff, `InteractiveClassificationInput`/`InteractiveClassificationDataset` contract, US-035 `component_classification` stage sequence, downstream US-024/US-025 consumption, empty-dataset and error handling, out-of-scope boundaries (FR-018, FR-019)
- [ ] T059 [P] [US4] Update `docs/architecture/design-extraction-integration.md` — add one-row downstream pointer: "See [component-classification-integration.md](./component-classification-integration.md)" under classification boundary (plan cross-linking)
- [ ] T060 [P] [US4] Create `packages/component-classifier/test/fixtures/labeled/README.md` — document ground-truth labeling conventions for button, input_field, form_grouping categories (OQ-04)
- [ ] T061 [US1] Create `packages/component-classifier/test/fixtures/labeled/interactive-precision.manifest.json` — ground-truth labels per fixture file with expected `buttons`, `inputFields`, `formGroupings` node/container IDs (OQ-04, OQ-05)
- [ ] T062 [US1] Create `packages/component-classifier/test/interactive-precision.spec.ts` — aggregate manifest across labeled fixtures; compute macro-averaged per-category recall (`recall_button`, `recall_input_field`, `recall_form_grouping`); fail when `macro_recall < 0.80` (FR-022, SC-005)
- [ ] T063 [US4] Add US-016 acceptance matrix section to `docs/architecture/component-classification-integration.md` — map SC-001–SC-008 verification criteria to fixture specs (GR-073)
- [ ] T064 [US4] Run full monorepo build — `npm run build` includes `@ux-validator/component-classifier`; no circular imports with `@ux-validator/design-extractor` (GR-004; SC-007)
- [ ] T065 [US4] Verify scope boundary — no classification logic for US-017/US-018 types (navigation, cards, dialogs, lists, tables, badges, etc.) in classifier source (FR-023)
- [ ] T066 [US4] Verify out-of-scope boundaries — no changes to `apps/api`, `apps/web`, no HTTP endpoints, no worker, no storage (FR-024–FR-028)

**Checkpoint**: Integration doc complete; precision gate passes; monorepo build green

---

## Phase 10: Polish & Cross-Cutting Concerns

**Goal**: Regression safety, security verification, deployment readiness for library package

**Independent Test**: Full test suite green; constitution gates satisfied

**Requirements**: NFR-001, NFR-002, GR-022, GR-032, GR-040, GR-043

**Plan reference**: Risks, Security Considerations, Performance Considerations

- [ ] T067 [P] [US4] Add regression note to `packages/component-classifier/test/fixtures/labeled/README.md` — update manifest entries when heuristics change; precision spec guards macro recall (plan — Regression Tests)
- [ ] T068 [US6] Verify no secrets or tokens in classification output types or test fixtures — node IDs and component names only (NFR-002, GR-032)
- [ ] T069 [US4] Document performance assumption in `docs/architecture/component-classification-integration.md` — O(n) pipeline, &lt;2s target per frame subtree, not CI-gated (NFR-001)
- [ ] T070 [US4] Run `npm run test -w @ux-validator/component-classifier` as CI-ready verification command; document in integration doc (deployment readiness)
- [ ] T071 [US4] Create `specs/component-classification-interactive/validation-report.md` — record SC-001–SC-008 evidence, macro recall score, coverage percentage, constitution check outcomes (GR-094)

**Checkpoint**: US-016 ready for code review and merge

---

## Dependencies & Execution Order

```text
US-010..US-015 (exports) ──► Phase 1 (T001–T008) ──► Phase 2 (T009–T018) ──► Phase 3 (T019–T022)
        │
        ├──► Phase 4 US1 (T023–T029)
        ├──► Phase 5 US2 (T030–T037) — depends Phase 4 conflict wiring foundation (T031–T032)
        ├──► Phase 6 US3 (T038–T046) — depends Phase 5 classified input_fields
        ├──► Phase 7 US5 (T047–T050) — depends orchestrator complete (Phase 4–6)
        ├──► Phase 8 (T051–T055) — depends Phases 4–7
        ├──► Phase 9 (T056–T066) — depends Phase 8
        └──► Phase 10 (T067–T071) — depends Phase 9
```

**Cross-story sequencing**: US-016 requires US-010–US-015 complete — **CONFIRMED** (CF-001, PA-001).

**Within-story order**: Resolvers (Phase 3) before button classifier wiring (Phase 4); conflict resolver (Phase 5) before form grouping (Phase 6); orchestrator complete before empty/precision tests.

**Parallel opportunities**: T002–T007, T009–T011, T015–T016, T019–T022, T026–T027, T033–T034, T042–T044, T048, T059–T060, T067–T068.

---

## Implementation Strategy

1. **Confirm US-010–US-015 green** — extraction types and `extractDesign()` available (already complete).
2. **Phase 1–2** — package scaffold, types, validation, lookups, adapter.
3. **Phase 3–4** — resolvers then button classification (US1 MVP slice).
4. **Phase 5–6** — input fields, conflict resolution, form grouping.
5. **Phase 7–8** — empty success, full test suite, pipeline smoke, coverage gate.
6. **Phase 9–10** — composer stub, integration doc, precision gate, validation report.

**MVP-first path**: Phases 1–4 deliver button classification only; stop and validate SC-001 before proceeding to input/form slices.

**Incremental delivery**: Each user-story phase adds independently testable capability without breaking prior phases.

---

## Definition of Done

- [ ] US-016 AC1–AC3 satisfied via unit tests (SC-001–SC-003)
- [ ] FR-001–FR-028 addressed (out-of-scope items verified absent)
- [ ] `classifyInteractiveComponents` and types exported from `@ux-validator/component-classifier`
- [ ] No duplicate hierarchy or extraction models in classifier package (FR-017, GR-004)
- [ ] Unit tests pass with ≥80% line coverage on classifiers/resolvers/orchestrator (GR-040, SC-006)
- [ ] Macro-averaged per-category recall ≥80% on labeled fixture set (SC-005)
- [ ] `classifyComponents()` stub exported; US-017/US-018 not implemented (FR-019, FR-023)
- [ ] `docs/architecture/component-classification-integration.md` created; extraction doc cross-linked (FR-018)
- [ ] No changes to `apps/api` or `apps/web` (FR-028)
- [ ] Package boundary never throws unhandled exceptions (GR-022, FR-013)
- [ ] US-010–US-015 dependency satisfied

---

## Evidence Reviewed

- `specs/component-classification-interactive/spec.md`
- `specs/component-classification-interactive/plan.md`
- `specs/design-color-extraction/tasks.md` (reference depth/structure)
- `specs/design-hierarchy-extraction/` through `specs/design-variables-components-extraction/` (US-010–US-015)
- `.specify/memory/constitution.md`
- `docs/architecture/implementation-guidelines.md`
- `docs/architecture/design-extraction-integration.md`
- `docs/product/validation-entry-workflow.md`
- `docs/backlog/user-stories.md` (US-016)
- `packages/design-extractor/package.json`, `tsconfig.json`, `jest.config.js`
- `packages/design-extractor/src/types/variables-components.types.ts`
- `packages/design-extractor/src/extractors/design.extractor.ts`
- `packages/design-extractor/test/variables-components.extractor.spec.ts` (fixture patterns)
- Root `package.json` (monorepo build script)

---

## Open Questions / Discovery Tasks

| ID | Task | Owner | Status |
|----|------|-------|--------|
| OQ-01 | T019–T021 — regex token tuning during fixture labeling | Implementer | Resolved in plan; tune via T061–T062 |
| OQ-02 | T038, T044 — nested form container behavior | Implementer | Resolved in plan — nearest ancestor |
| OQ-03 | T041 — optional `form` type on container | Implementer | Resolved in plan — grouping canonical |
| OQ-04 | T060–T061 — fixture labeling process | Implementer | Resolved in plan — manifest + README |
| OQ-05 | T062 — macro recall formula | Implementer | Resolved in plan — ≥0.80 macro recall gate |

---

## Task Traceability Matrix

| Task / Phase | Source Requirement | Plan Reference | Evidence |
|--------------|-------------------|----------------|----------|
| Phase 1 T001–T008 | FR-001, FR-003, FR-004, FR-014, FR-015 | Phase 1 | plan.md Project Structure |
| Phase 2 T009–T018 | FR-011, FR-013, FR-016, FR-017, US-004, US-006 | Phase 2 | plan.md Technical Approach §1–2 |
| Phase 3 T019–T022 | FR-009, FR-010, A-001, A-002 | Technical Approach §4–5 | spec.md US-001 |
| Phase 4 T023–T029 | FR-005, FR-008, SC-001 | Phase 3 | spec.md US-001 |
| Phase 5 T030–T037 | FR-006, FR-008, SC-002 | Phase 4 | spec.md US-002 |
| Phase 6 T038–T046 | FR-007, FR-014, FR-015, SC-003 | Phase 5 | spec.md US-003 |
| Phase 7 T047–T050 | FR-012, NFR-003, NFR-004, SC-004 | Phase 6 | spec.md US-005 |
| Phase 8 T051–T055 | FR-020, FR-021, SC-006 | Testing Strategy | GR-040 |
| Phase 9 T056–T066 | FR-018, FR-019, FR-022, FR-023, SC-005, SC-007 | Phase 7 | plan.md Integration doc decision |
| Phase 10 T067–T071 | NFR-001, NFR-002, GR-032, GR-043, GR-094 | Risks, Security | constitution.md |

## Cross-Story Task Dependencies

| US-016 Task | Requires |
|-------------|----------|
| T001–T008 | US-010–US-015 merged; `@ux-validator/design-extractor` buildable |
| T012, T018, T054 | `extractDesign()` composer and extraction types (US-015) |
| T020 | `ComponentInstanceEntry`, `ComponentDefinitionEntry` types (US-015) |
| T009–T011 | `DesignHierarchy` node model (US-010) |
| T056–T057 | Phases 4–7 orchestrator complete |
| T058–T059 | Phase 8 tests green for acceptance matrix evidence |
| T061–T062 | Phases 4–6 fixtures with ground-truth labels |

---

## High-Risk Implementation Areas

| Area | Risk | Mitigating Tasks |
|------|------|------------------|
| Heuristic false positives | MEDIUM | T019, T031, T061–T062 |
| Component definitions outside subtree | MEDIUM | T020, T022 |
| Form nesting ambiguity | MEDIUM | T038, T044, T045 |
| Monorepo build omitting package | LOW | T004, T064 |
| FR-022 "precision" vs recall gate wording | LOW | T062, T071 |

---

## Summary

| Metric | Value |
|--------|-------|
| **Feature** | Classify Interactive UI Components (US-016) |
| **Tasks file** | `specs/component-classification-interactive/tasks.md` |
| **Total tasks** | 71 |
| **Phases** | 10 |
| **Discovery tasks** | 0 (5 OQs resolved in plan; tuning via T061–T062) |
| **Constitution applied** | Yes (GR-004, GR-012, GR-022, GR-040, GR-073, GR-093, GR-094) |
| **Ready for implementation** | Yes |
