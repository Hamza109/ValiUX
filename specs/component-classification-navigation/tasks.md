# Tasks: Classify Navigation and Container Components

**Input**: Design documents from `/specs/component-classification-navigation/`

**Prerequisites**: `plan.md`, `spec.md`, **US-010 through US-015 COMPLETE** (`packages/design-extractor` with `extractDesign()`), **US-016 REQUIRED** (`packages/component-classifier` with `classifyInteractiveComponents()`, shared `ClassifiedComponent`, `ClassificationError`, `classifyComponents()` composer stub)

**Tests**: Unit tests with fixture JSON (GR-040, FR-026–FR-027). Macro-averaged per-category recall ≥80% on labeled navigation/container fixtures (SC-008). No E2E — no UI/API surface. No `apps/api` or `apps/web` tasks (FR-035).

**Organization**: Tasks extend existing `packages/component-classifier` from US-016. Library-only scope on branch `017-component-classification-navigation`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel
- **[Story]**: User story label (`[US1]`–`[US6]` per spec.md)

---

## Phase 1: Setup — US-016 Gate & Navigation Types (Priority: P1) 🎯

**Goal**: US-016 package verified; navigation types and extended `ComponentType` union exported from `@ux-validator/component-classifier`

**Independent Test**: `npm run build -w @ux-validator/component-classifier` succeeds; `NavigationComponentType` and `NavigationClassificationResult` importable from package entry without circular dependency on `@ux-validator/design-extractor` (SC-010)

**Requirements**: FR-001, FR-003, FR-004, FR-005

**Plan reference**: Phase 1 — Types & Package Extension Scaffold

**Blocking prerequisite**: US-016 merged — `packages/component-classifier` exists with interactive slice, shared types, composer stub

- [ ] T001 Verify US-016 completion gate — confirm `packages/component-classifier` builds, `classifyInteractiveComponents()` and `classifyComponents()` stub export from `packages/component-classifier/src/index.ts`; block US-017 if absent (plan PA-002; spec Dependencies)
- [ ] T002 [P] [US3] Extend `packages/component-classifier/src/types/classified-component.types.ts` — add `NavigationComponentType` (`nav_bar` | `menu` | `card` | `dialog` | `modal` | `tab` only); extend unified `ComponentType` union with US-017 values alongside US-016 interactive and US-018 reserved stub (FR-004, FR-005)
- [ ] T003 [P] [US3] Create `packages/component-classifier/src/types/navigation-classification.types.ts` — define `NavigationClassificationInput`, `NavigationClassificationDataset`, `NavigationClassificationResult` discriminated union reusing `ClassificationError` from US-016 (FR-002, FR-003, FR-018)
- [ ] T004 [US3] Extend `packages/component-classifier/src/types/component-classification.types.ts` — add `navigation` slice to `ComponentClassificationDataset`; extend `ComponentClassificationInput` with `navigation: NavigationClassificationInput` alongside existing `interactive` slice (FR-020)
- [ ] T005 [P] [US3] Update `packages/component-classifier/jest.config.js` — extend `collectCoverageFrom` to include `src/navigation.classifier.ts`, `src/classifiers/nav-bar.classifier.ts`, `src/classifiers/menu.classifier.ts`, `src/classifiers/card.classifier.ts`, `src/classifiers/dialog.classifier.ts`, `src/classifiers/modal.classifier.ts`, `src/classifiers/tab.classifier.ts`, `src/resolvers/layout-structure.resolver.ts`, `src/resolvers/navigation-conflict.resolver.ts` (SC-009)
- [ ] T006 [US3] Extend `packages/component-classifier/src/index.ts` — export `NavigationComponentType`, navigation input/dataset/result types, and placeholder `classifyNavigationComponents` signature (FR-003)

**Checkpoint**: Package builds with navigation types; no navigation classifier implementation yet

---

## Phase 2: Foundational — Input Validation, Adapter & Orchestrator Skeleton (Priority: P1) 🎯

**Goal**: `toNavigationClassificationInput()` adapter, input validation, and `classifyNavigationComponents()` skeleton with structured errors — no throw at package boundary

**Independent Test**: Missing hierarchy and `rootNodeId` mismatch return structured errors; adapter maps `extractDesign()` success shape correctly (US-003, US-006)

**Requirements**: FR-016, FR-018, FR-023, FR-024, GR-004, GR-012, GR-022

**Plan reference**: Phase 2 — User Story 3 — Input Validation & Adapter

**⚠️ CRITICAL**: Blocks all navigation classifier work (Phases 3–5)

- [ ] T007 [P] [US3] Extend `packages/component-classifier/src/adapters/extraction.adapter.ts` — export `toNavigationClassificationInput(extraction)` mapping `fileId`, `rootNodeId`, `hierarchyRootNodeId`, `hierarchy`, `variablesComponents`, optional `layout` from `extractDesign()` success (FR-023, A-004)
- [ ] T008 [US3] Extend `packages/component-classifier/src/adapters/extraction.adapter.ts` — export `toComponentClassificationInput(extraction)` composing `interactive` and `navigation` input slices for composer (FR-020, FR-023)
- [ ] T009 [US3] Create `packages/component-classifier/src/navigation.classifier.ts` — export `classifyNavigationComponents(input)` skeleton with `validateInput(input): ClassificationError | null` reusing US-016 validation pattern: missing hierarchy/empty nodes → `CLASSIFICATION_HIERARCHY_MISSING`; `rootNodeId`/`hierarchyRootNodeId` mismatch → `CLASSIFICATION_ROOT_MISMATCH`; missing `variablesComponents` → `CLASSIFICATION_VARIABLES_MISSING` (FR-018, US-006 AC1–AC2)
- [ ] T010 [US6] Implement no-throw boundary in `navigation.classifier.ts` — all validation failures return `{ success: false, error }`; guarantee GR-022 compliance at package boundary (FR-018, US-006 AC3)
- [ ] T011 [P] [US6] Reuse `packages/component-classifier/test/fixtures/invalid-missing-hierarchy.json` from US-016 for navigation error-path tests (FR-027)
- [ ] T012 [P] [US6] Reuse `packages/component-classifier/test/fixtures/root-node-id-mismatch.json` from US-016 for navigation provenance mismatch tests (FR-027)
- [ ] T013 [US3] Create `packages/component-classifier/test/navigation.classifier.spec.ts` — validation tests: missing hierarchy, root mismatch, missing variables; assert no thrown exceptions (US-006; SC-010)
- [ ] T014 [US3] Add adapter test in `navigation.classifier.spec.ts` — `extractDesign(fixture)` → `toNavigationClassificationInput()` → verify provenance IDs, hierarchy reference, and optional `layout` join match extraction output (FR-023, US-003 AC1)

**Checkpoint**: Validation and adapter tests green; orchestrator returns structured errors

---

## Phase 3: Resolvers — Instance Match, Naming & Layout Structure (Priority: P1) 🎯

**Goal**: Deterministic resolvers map instance-definition pairs, node names, and optional layout signals to navigation/container type signals

**Independent Test**: Resolver unit tests pass for all six navigation/container pattern families and layout structural heuristics

**Requirements**: FR-013, FR-014, FR-015, A-001, A-002, A-003

**Plan reference**: Technical Approach §5–7 — Instance-definition match, naming heuristic, layout structural heuristics

- [ ] T015 [P] [US1] Extend `packages/component-classifier/src/resolvers/naming-pattern.resolver.ts` — add navigation/container regex families for `nav_bar`, `menu`, `card`, `dialog`, `modal`, `tab` per plan §5 token-bound patterns; return null on ambiguous dual-match within same family (FR-013, OQ-01, OQ-02)
- [ ] T016 [US1] Extend `packages/component-classifier/src/resolvers/instance-definition.resolver.ts` — add navigation/container pattern families delegating to definition `name`/`key` and instance `name` for all six types (FR-014, US-003 AC2)
- [ ] T017 [P] [US1] Create `packages/component-classifier/src/resolvers/layout-structure.resolver.ts` — export layout join helpers: horizontal auto-layout row (≥3 children) → `nav_bar`/`tab` signal; vertical auto-layout (≥3 children) → `menu` signal; overlay sizing ≥80% parent area → `modal` boost; &lt;80% centered → `dialog` boost; layout signals never override `instance_match` (FR-015, plan §7)
- [ ] T018 [P] [US2] Create `packages/component-classifier/src/resolvers/navigation-conflict.resolver.ts` — export `resolveNavigationConflicts(instanceSignals, heuristicSignals)` enforcing: `instance_match` over heuristic; one `NavigationComponentType` per `nodeId`; type-priority for dialog/modal (`modal` &gt; `dialog` when overlay sizing) and tab/nav_bar (`tab` &gt; `nav_bar` when child active/inactive structure); skip ambiguous nodes (FR-012, plan §8–10)
- [ ] T019 [P] [US1] Create `packages/component-classifier/test/naming-pattern.resolver.spec.ts` — nav_bar (`Navbar`, `Header`, `topbar`), menu (`dropdown`, `popover`, `context menu`), card (`Card`, `tile`), dialog (`dialog`, `sheet`, `drawer`), modal (`modal`, `overlay`, `lightbox`), tab (`tabs`, `tab-bar`); ambiguous tokens return null (OQ-01, OQ-02)
- [ ] T020 [P] [US1] Extend `packages/component-classifier/test/instance-definition.resolver.spec.ts` — design-system Navbar instance → `nav_bar`; Menu/Dropdown instance → `menu`; Card instance → `card` (US-003 AC2)
- [ ] T021 [P] [US1] Create `packages/component-classifier/test/layout-structure.resolver.spec.ts` — horizontal row signal, vertical menu signal, modal overlay sizing, dialog centered overlay; verify layout secondary to instance match (FR-015)
- [ ] T022 [US2] Create `packages/component-classifier/test/navigation-conflict.resolver.spec.ts` — instance precedence; dialog vs modal disambiguation; tab vs nav_bar disambiguation; single type per `nodeId`; ambiguous skip (FR-012, OQ-01, OQ-02)

**Checkpoint**: Resolver tests green

---

## Phase 4: User Story 1 — Nav Bar & Menu Classification (Priority: P1) 🎯

**Goal**: Elements matching navigation bar and menu patterns classified as `nav_bar` and `menu` with traceable metadata

**Independent Test**: Run `classifyNavigationComponents()` on nav bar and menu fixtures; each expected element labeled with correct type, `instanceNodeId`/`componentId` when instance-matched (US-001)

**Requirements**: FR-006, FR-007, SC-001, SC-002

**Plan reference**: Phase 3 — User Story 1 — Nav Bar & Menu Classification

- [ ] T023 [US1] Create `packages/component-classifier/src/classifiers/nav-bar.classifier.ts` — export `classifyNavBars(context)` aggregating instance-match and heuristic signals for `nav_bar`; set `classificationMethod` per signal source (FR-006, FR-019)
- [ ] T024 [US1] Create `packages/component-classifier/src/classifiers/menu.classifier.ts` — export `classifyMenus(context)` aggregating instance-match and heuristic signals for `menu`; include dropdown/popover and inline navigation link groups when naming/instance signals match (FR-007, OQ-04)
- [ ] T025 [US1] Wire instance-match pass in `navigation.classifier.ts` — build lookups (`definitionByComponentId`, `nodeById`, optional `layoutByNodeId`), run nav-bar and menu classifiers over `variablesComponents.instances`, filter candidates to subtree via `subtree-scope.ts` (FR-016, FR-014)
- [ ] T026 [US1] Wire heuristic pass in `navigation.classifier.ts` — classify unmatched `FRAME`/`GROUP`/`INSTANCE` hierarchy nodes via naming-pattern and layout-structure resolvers for nav_bar and menu (US-001 AC3–AC4)
- [ ] T027 [P] [US1] Create `packages/component-classifier/test/fixtures/nav-bar-instances.json` — design-system Navbar/Header `ComponentInstanceEntry` fixtures with matching definitions (FR-027)
- [ ] T028 [P] [US1] Create `packages/component-classifier/test/fixtures/heuristic-named-navbar.json` — FRAME nodes named e.g. `Top Navigation Bar` without component instances (FR-027)
- [ ] T029 [P] [US1] Create `packages/component-classifier/test/fixtures/menu-dropdown-instances.json` — Menu/Dropdown component instances (FR-027)
- [ ] T030 [P] [US1] Create `packages/component-classifier/test/fixtures/inline-menu-links.json` — inline navigation link group matching menu patterns (OQ-04)
- [ ] T031 [US1] Create `packages/component-classifier/test/nav-bar.classifier.spec.ts` — instance-match labels `nav_bar` with `componentId`; heuristic-named frames classified when pattern matches (US-001 AC1–AC3; SC-001)
- [ ] T032 [US1] Create `packages/component-classifier/test/menu.classifier.spec.ts` — dropdown and inline menu classification (US-001 AC2; SC-002)
- [ ] T033 [US1] Add nav bar and menu acceptance tests in `navigation.classifier.spec.ts` — end-to-end `classifyNavigationComponents()` on nav/menu fixtures; classified `nodeId`s ⊆ `hierarchy.nodes` (US-001 AC4–AC5; FR-016)

**Checkpoint**: Nav bar and menu classification tests green

---

## Phase 5: User Story 2 — Container Classification (Priority: P1) 🎯

**Goal**: Card, dialog, modal, and tab patterns classified; intra-slice conflict resolution yields exactly one `componentType` per `nodeId`

**Independent Test**: Container fixtures classified as `card`, `dialog`, `modal`, or `tab`; conflict fixtures yield single type per node (US-002)

**Requirements**: FR-008, FR-009, FR-010, FR-011, FR-012, SC-003, SC-004, SC-005, SC-006

**Plan reference**: Phase 4 — User Story 2 — Container Classification

- [ ] T034 [US2] Create `packages/component-classifier/src/classifiers/card.classifier.ts` — export `classifyCards(context)` with instance-match and heuristic passes (FR-008)
- [ ] T035 [US2] Create `packages/component-classifier/src/classifiers/dialog.classifier.ts` — export `classifyDialogs(context)` with instance-match, naming, and layout sizing heuristics per plan §8 (FR-009, OQ-01)
- [ ] T036 [US2] Create `packages/component-classifier/src/classifiers/modal.classifier.ts` — export `classifyModals(context)` with instance-match, naming, and overlay sizing heuristics per plan §8 (FR-010, OQ-01)
- [ ] T037 [US2] Create `packages/component-classifier/src/classifiers/tab.classifier.ts` — export `classifyTabs(context)` with instance-match, naming, and child active/inactive structure heuristics per plan §9 (FR-011, OQ-02)
- [ ] T038 [US2] Wire container classifiers and `navigation-conflict.resolver.ts` in `navigation.classifier.ts` — merge all six type signals through conflict resolver before dataset assembly; navigation entries omit `formGroupId` (FR-012, FR-019)
- [ ] T039 [P] [US2] Create `packages/component-classifier/test/fixtures/card-instances.json` — Card/Tile component instances (FR-027)
- [ ] T040 [P] [US2] Create `packages/component-classifier/test/fixtures/dialog-instances.json` — Dialog/Sheet component instances (FR-027)
- [ ] T041 [P] [US2] Create `packages/component-classifier/test/fixtures/modal-overlay-instances.json` — Modal/Overlay component instances with layout sizing context (FR-027)
- [ ] T042 [P] [US2] Create `packages/component-classifier/test/fixtures/tab-group-instances.json` — Tab/Tabs component instances (FR-027)
- [ ] T043 [P] [US2] Create `packages/component-classifier/test/fixtures/dialog-vs-modal-conflict.json` — node with dual dialog/modal signals; expect single resolved type (OQ-01)
- [ ] T044 [P] [US2] Create `packages/component-classifier/test/fixtures/tab-vs-navbar-conflict.json` — horizontal row matching both tab and nav_bar; expect single resolved type (OQ-02)
- [ ] T045 [US2] Create `packages/component-classifier/test/card.classifier.spec.ts` — card instance and heuristic classification (US-002 AC1; SC-003)
- [ ] T046 [US2] Create `packages/component-classifier/test/dialog.classifier.spec.ts` — dialog classification (US-002 AC2; SC-004)
- [ ] T047 [US2] Create `packages/component-classifier/test/modal.classifier.spec.ts` — modal classification (US-002 AC3; SC-005)
- [ ] T048 [US2] Create `packages/component-classifier/test/tab.classifier.spec.ts` — tab classification (US-002 AC4; SC-006)
- [ ] T049 [US2] Add container conflict integration tests in `navigation.classifier.spec.ts` — `dialog-vs-modal-conflict.json` and `tab-vs-navbar-conflict.json` produce exactly one `ClassifiedComponent` per conflicting `nodeId` (US-002 AC5–AC6; FR-012)

**Checkpoint**: Container classification and conflict resolution tests green

---

## Phase 6: User Story 4 — Empty Success & Determinism (Priority: P1) 🎯

**Goal**: Valid subtrees with no navigation/container patterns succeed with empty `classifiedComponents`; repeated runs produce identical output

**Independent Test**: Typography/layout-only fixture returns `{ success: true, classifiedComponents: [] }` (US-004)

**Requirements**: FR-017, NFR-003, NFR-004, SC-007

**Plan reference**: Phase 5 — User Story 4 — Empty Success

- [ ] T050 [US4] Implement empty dataset success path in `navigation.classifier.ts` — zero matches after all passes returns success with provenance metadata (`fileId`, `rootNodeId`, `hierarchyRootNodeId`, `classifiedAt` ISO timestamp) and empty `classifiedComponents` (FR-017, NFR-003)
- [ ] T051 [P] [US4] Create `packages/component-classifier/test/fixtures/no-navigation-patterns.json` — typography/layout-only subtree with no navigation/container patterns (FR-027)
- [ ] T052 [US4] Add empty dataset tests in `navigation.classifier.spec.ts` — success with empty array, no error, no throw (US-004 AC1; SC-007)
- [ ] T053 [US4] Add determinism test in `navigation.classifier.spec.ts` — identical input produces identical `classifiedComponents` on repeated calls (NFR-004)

**Checkpoint**: Empty success and determinism tests green

---

## Phase 7: User Story 5 — Composer Extension (Priority: P1) 🎯

**Goal**: `classifyComponents()` chains interactive and navigation slices; fail-fast on either error; US-018 `dataDisplay` stub unchanged

**Independent Test**: Run `classifyComponents()` on mixed fixture; result includes populated `interactive` and `navigation` slices; `dataDisplay` remains stubbed/empty (US-005)

**Requirements**: FR-020, FR-021, SC-011

**Plan reference**: Phase 6 — User Story 5 — Composer Extension

- [ ] T054 [US5] Extend `packages/component-classifier/src/classifiers/component.classifier.ts` — invoke `classifyInteractiveComponents()` then `classifyNavigationComponents()`; return namespaced `ComponentClassificationDataset` with `interactive`, `navigation`, and unchanged US-018 `dataDisplay` stub; fail-fast — navigation error after interactive success returns structured error without partial success (FR-020, FR-021, US-005 AC1–AC4)
- [ ] T055 [P] [US5] Create `packages/component-classifier/test/fixtures/mixed-interactive-navigation.json` — fixture with both button/input and nav_bar/card patterns (FR-027)
- [ ] T056 [US5] Extend `packages/component-classifier/test/component.classifier.spec.ts` — composer merge: both slices populated; `dataDisplay` stub empty; cross-slice duplicate `nodeId` allowed across `interactive` and `navigation` when types differ (OQ-05, US-005 AC1–AC4)
- [ ] T057 [US5] Add composer fail-fast test in `component.classifier.spec.ts` — navigation validation error after interactive success returns `{ success: false, error }` (US-005 AC2)
- [ ] T058 [US5] Add composer empty-both-slices test in `component.classifier.spec.ts` — interactive and navigation both succeed with empty arrays → overall success (US-005 AC3)
- [ ] T059 [US5] Finalize `packages/component-classifier/src/index.ts` — export `classifyNavigationComponents`, `toNavigationClassificationInput`, `toComponentClassificationInput`, navigation classifiers/resolvers as needed; verify one-way import from `@ux-validator/design-extractor` only (FR-003, SC-010)

**Checkpoint**: Composer tests green; public API complete

---

## Phase 8: Unit Tests, Pipeline Smoke & Coverage (Priority: P1) 🎯

**Goal**: Full navigation unit test suite; pipeline smoke tests; line coverage ≥80% on navigation module

**Independent Test**: `npm run test -w @ux-validator/component-classifier` passes with navigation coverage threshold met

**Requirements**: FR-026, FR-027, SC-009

**Plan reference**: Testing Strategy — Unit Tests; Integration Tests — Pipeline smoke

- [ ] T060 [US3] Complete `navigation.classifier.spec.ts` — subtree scope assertion: all classified `nodeId`s exist in `hierarchy.nodes`; no nodes outside frame subtree classified (FR-016, US-003 AC1)
- [ ] T061 [US1] Verify navigation-slice `ClassifiedComponent` shape in classifier tests — includes `nodeId`, `componentType`, `name`, `parentNodeId`, `classificationMethod`, optional `componentId`; MUST NOT require `formGroupId` (FR-019)
- [ ] T062 [US3] Add pipeline smoke test in `packages/component-classifier/test/pipeline.integration.spec.ts` — `extractDesign(fixture)` → `toNavigationClassificationInput()` → `classifyNavigationComponents()`; verify end-to-end without live Figma API (FR-023)
- [ ] T063 [US5] Add composer pipeline smoke test in `packages/component-classifier/test/pipeline.integration.spec.ts` — `extractDesign(fixture)` → `toComponentClassificationInput()` → `classifyComponents()`; verify interactive + navigation slices (FR-020, FR-023)
- [ ] T064 [US3] Verify instance precedence integration test in `navigation.classifier.spec.ts` — instance + heuristic both present → `classificationMethod: 'instance_match'` wins (A-003)
- [ ] T065 [US3] Verify unit test line coverage ≥80% on navigation module paths per `jest.config.js` `collectCoverageFrom` (GR-040; SC-009)

**Checkpoint**: All navigation unit tests green; coverage threshold met

---

## Phase 9: Integration Docs, Recall Gate & Acceptance Matrix (Priority: P1) 🎯

**Goal**: `component-classification-integration.md` extended with US-017 flow; macro recall ≥80% on labeled fixtures; acceptance criteria mapped to fixture specs

**Independent Test**: Recall spec passes; integration doc describes US-017 stage sequence and US-026 handoff

**Requirements**: FR-022, FR-025, FR-028, SC-008

**Plan reference**: Phase 7 — Docs, Recall Gate & Pipeline Smoke

- [ ] T066 [US3] Extend `docs/architecture/component-classification-integration.md` — add US-017 stage flow (`classifyNavigationComponents()` in composer), `NavigationClassificationInput`/`NavigationClassificationDataset` contract, optional `LayoutDataset` join, empty-dataset behavior, composer merge semantics, US-026 downstream handoff filtering by `nav_bar` | `menu` | `card` | `dialog` | `modal` | `tab` (FR-022, FR-025)
- [ ] T067 [US3] Add US-035 `component_classification` stage sequence update to `docs/architecture/component-classification-integration.md` — document `classifyComponents()` chaining interactive + navigation + US-018 stub (plan §13)
- [ ] T068 [P] [US1] Create `packages/component-classifier/test/fixtures/labeled/README.md` — document ground-truth labeling conventions for six navigation/container categories; categories with zero labeled nodes excluded from macro mean (OQ-03, plan §14)
- [ ] T069 [US1] Create `packages/component-classifier/test/fixtures/labeled/navigation-recall.manifest.json` — ground-truth labels per fixture file with expected `nav_bar`, `menu`, `card`, `dialog`, `modal`, `tab` node IDs (OQ-03, plan §14)
- [ ] T070 [US1] Create `packages/component-classifier/test/navigation-recall.spec.ts` — aggregate manifest across labeled fixtures; compute macro-averaged per-category recall; fail when `macro_recall < 0.80` (FR-028, SC-008)
- [ ] T071 [US3] Add US-017 acceptance matrix section to `docs/architecture/component-classification-integration.md` — map SC-001–SC-011 verification criteria to fixture specs (GR-073)
- [ ] T072 [US3] Run full monorepo build — `npm run build` includes `@ux-validator/component-classifier` with navigation exports; no circular imports with `@ux-validator/design-extractor` (GR-004; SC-010)
- [ ] T073 [US3] Verify scope boundary — no classification logic for US-016 interactive types (`button`, `input_field`, `form`) or US-018 data-display types in navigation classifiers (FR-029, FR-030)
- [ ] T074 [US3] Verify out-of-scope boundaries — no changes to `apps/api`, `apps/web`, no HTTP endpoints, no worker, no storage (FR-031–FR-035)

**Checkpoint**: Integration doc extended; recall gate passes; monorepo build green

---

## Phase 10: Polish & Cross-Cutting Concerns

**Goal**: Regression safety, security verification, deployment readiness for library package extension

**Independent Test**: Full test suite green; constitution gates satisfied

**Requirements**: NFR-001, NFR-002, GR-022, GR-032, GR-040, GR-043, GR-094

**Plan reference**: Risks, Security Considerations, Performance Considerations

- [ ] T075 [P] [US4] Add regression note to `packages/component-classifier/test/fixtures/labeled/README.md` — update manifest entries when heuristics change; recall spec guards macro recall (plan — Regression Tests)
- [ ] T076 [US6] Verify no secrets or tokens in navigation classification output types or test fixtures — node IDs and component names only (NFR-002, GR-032)
- [ ] T077 [US3] Document performance assumption in `docs/architecture/component-classification-integration.md` — O(n) navigation pipeline, &lt;2s target per frame subtree, not CI-gated (NFR-001)
- [ ] T078 [US3] Run `npm run test -w @ux-validator/component-classifier` as CI-ready verification command; document in integration doc (deployment readiness)
- [ ] T079 [US3] Create `specs/component-classification-navigation/validation-report.md` — record SC-001–SC-011 evidence, macro recall score, coverage percentage, constitution check outcomes (GR-094)

**Checkpoint**: US-017 ready for code review and merge

---

## Dependencies & Execution Order

```text
US-010..US-015 (exports) ──► US-016 (package) ──► Phase 1 (T001–T006) ──► Phase 2 (T007–T014)
        │
        ├──► Phase 3 Resolvers (T015–T022)
        ├──► Phase 4 US1 Nav/Menu (T023–T033) — depends Phase 3
        ├──► Phase 5 US2 Containers (T034–T049) — depends Phase 3–4 orchestrator wiring
        ├──► Phase 6 US4 Empty (T050–T053) — depends orchestrator complete (Phases 4–5)
        ├──► Phase 7 US5 Composer (T054–T059) — depends Phases 4–6
        ├──► Phase 8 (T060–T065) — depends Phases 4–7
        ├──► Phase 9 (T066–T074) — depends Phase 8
        └──► Phase 10 (T075–T079) — depends Phase 9
```

**Cross-story sequencing**: US-017 requires US-016 merged — **REQUIRED** (spec Dependencies; plan PA-002). US-010–US-015 already complete (CF-001).

**Within-story order**: Resolvers (Phase 3) before nav/menu classifiers (Phase 4); container classifiers (Phase 5) after nav/menu wiring; conflict resolver integrated before container tests; orchestrator complete before empty/composer/recall tests.

**Parallel opportunities**: T002–T005, T007, T011–T012, T015–T022, T027–T030, T039–T044, T051, T055, T068–T069, T075–T076.

---

## Implementation Strategy

1. **Confirm US-016 merged** — `packages/component-classifier` builds with interactive slice and composer stub (T001).
2. **Phase 1–2** — navigation types, validation, adapter, orchestrator skeleton.
3. **Phase 3** — shared resolvers (naming, instance-definition extension, layout-structure, navigation-conflict).
4. **Phase 4** — nav bar and menu classifiers (US1 MVP slice).
5. **Phase 5** — card, dialog, modal, tab classifiers with conflict resolution (US2).
6. **Phase 6–7** — empty success, composer extension.
7. **Phase 8–10** — full test suite, pipeline smoke, recall gate, integration doc, validation report.

**MVP-first path**: Phases 1–4 deliver nav_bar and menu classification only; stop and validate SC-001–SC-002 before proceeding to container types.

**Incremental delivery**: Each user-story phase adds independently testable capability without breaking US-016 interactive slice.

**Parallel team strategy**: After Phase 3, one developer can own nav/menu classifiers (Phase 4) while another owns container classifiers (Phase 5) if orchestrator interface is agreed.

---

## Definition of Done

- [ ] US-017 AC1–AC2 satisfied via unit tests (SC-001–SC-006)
- [ ] FR-001–FR-035 addressed (out-of-scope items verified absent)
- [ ] `classifyNavigationComponents` and navigation types exported from `@ux-validator/component-classifier`
- [ ] `classifyComponents()` chains interactive + navigation slices; US-018 `dataDisplay` stub unchanged (FR-020, FR-021)
- [ ] No duplicate hierarchy or extraction models in classifier package (FR-024, GR-004)
- [ ] Unit tests pass with ≥80% line coverage on navigation module (GR-040, SC-009)
- [ ] Macro-averaged per-category recall ≥80% on labeled navigation/container fixture set (SC-008)
- [ ] `docs/architecture/component-classification-integration.md` extended with US-017 flow (FR-022)
- [ ] No changes to `apps/api` or `apps/web` (FR-035)
- [ ] Package boundary never throws unhandled exceptions (GR-022, FR-018)
- [ ] US-016 dependency satisfied; US-010–US-015 exports consumed only

---

## Evidence Reviewed

- `specs/component-classification-navigation/spec.md`
- `specs/component-classification-navigation/plan.md`
- `specs/component-classification-interactive/spec.md`
- `specs/component-classification-interactive/plan.md`
- `specs/component-classification-interactive/tasks.md` (structure reference)
- `.specify/memory/constitution.md`
- `docs/architecture/implementation-guidelines.md`
- `docs/architecture/design-extraction-integration.md`
- `docs/product/validation-entry-workflow.md`
- `docs/backlog/user-stories.md` (US-017)
- `packages/design-extractor/src/types/variables-components.types.ts`
- `packages/design-extractor/src/types/layout.types.ts`
- `packages/design-extractor/src/extractors/design.extractor.ts`

---

## Open Questions / Discovery Tasks

| ID | Task | Owner | Status |
|----|------|-------|--------|
| OQ-01 | T015, T018, T043 — dialog vs modal heuristic tuning | Implementer | Resolved in plan §8; tune via T069–T070 |
| OQ-02 | T015, T018, T044 — tab vs nav_bar disambiguation | Implementer | Resolved in plan §9; tune via T069–T070 |
| OQ-03 | T068–T070 — fixture labeling and recall manifest | Implementer | Resolved in plan §14 |
| OQ-04 | T024, T030 — menu includes inline link groups | Implementer | Resolved in plan §6 |
| OQ-05 | T056 — cross-slice `nodeId` overlap policy | Implementer | Resolved in plan §10 — allowed |

---

## Task Traceability Matrix

| Task / Phase | Source Requirement | Plan Reference | Evidence |
|--------------|-------------------|----------------|----------|
| Phase 1 T001–T006 | FR-001, FR-003–FR-005 | Phase 1 | plan.md Project Structure |
| Phase 2 T007–T014 | FR-016, FR-018, FR-023–FR-024, US-003, US-006 | Phase 2 | plan.md Technical Approach §1–2 |
| Phase 3 T015–T022 | FR-013–FR-015, A-001–A-003 | Technical Approach §5–10 | spec.md edge cases |
| Phase 4 T023–T033 | FR-006–FR-007, SC-001–SC-002 | Phase 3 | spec.md US-001 |
| Phase 5 T034–T049 | FR-008–FR-012, SC-003–SC-006 | Phase 4 | spec.md US-002 |
| Phase 6 T050–T053 | FR-017, NFR-003–NFR-004, SC-007 | Phase 5 | spec.md US-004 |
| Phase 7 T054–T059 | FR-020–FR-021, SC-011 | Phase 6 | spec.md US-005 |
| Phase 8 T060–T065 | FR-026–FR-027, SC-009 | Testing Strategy | GR-040 |
| Phase 9 T066–T074 | FR-022, FR-025, FR-028, SC-008, SC-010 | Phase 7 | plan.md Integration doc decision |
| Phase 10 T075–T079 | NFR-001–NFR-002, GR-032, GR-043, GR-094 | Risks, Security | constitution.md |

## Cross-Story Task Dependencies

| US-017 Task | Requires |
|-------------|----------|
| T001 | US-016 merged; `packages/component-classifier` buildable |
| T007–T008, T014, T062–T063 | `extractDesign()` composer and extraction types (US-015) |
| T016, T020 | `ComponentInstanceEntry`, `ComponentDefinitionEntry` types (US-015) |
| T017, T021 | `LayoutEntry.autoLayout` from US-013 `layout.types.ts` |
| T025–T026 | `subtree-scope.ts`, `definition-lookup.ts`, `hierarchy-lookup.ts` from US-016 |
| T054–T059 | Phases 4–6 orchestrator complete; US-016 `classifyInteractiveComponents()` |
| T066–T071 | Phase 8 tests green for acceptance matrix evidence |
| T069–T070 | Phases 4–5 fixtures with ground-truth labels |

---

## High-Risk Implementation Areas

| Area | Risk | Mitigating Tasks |
|------|------|------------------|
| US-016 not merged before US-017 | HIGH | T001 |
| Heuristic false positives on generic names (`Header`, `Card`) | MEDIUM | T015, T018, T069–T070 |
| Dialog vs modal ambiguity without layout data | MEDIUM | T017, T035–T036, T043 |
| Tab vs nav_bar horizontal row confusion | MEDIUM | T037, T044, T018 |
| Component definitions outside subtree | MEDIUM | T016, T020 |
| Cross-slice `nodeId` overlap confuses downstream rules | LOW | T056, T066 (OQ-05 documentation) |
| Recall gate skewed by sparse categories | LOW | T068, T070 |

---

## Summary

| Metric | Value |
|--------|-------|
| **Feature** | Classify Navigation and Container Components (US-017) |
| **Tasks file** | `specs/component-classification-navigation/tasks.md` |
| **Total tasks** | 79 |
| **Phases** | 10 |
| **Discovery tasks** | 0 (5 OQs resolved in plan; tuning via T069–T070) |
| **Constitution applied** | Yes (GR-004, GR-012, GR-022, GR-040, GR-073, GR-093, GR-094) |
| **Ready for implementation** | Yes (pending US-016 merge) |
