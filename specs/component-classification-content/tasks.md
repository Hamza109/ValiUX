# Tasks: Classify Content and Status Components

**Input**: Design documents from `/specs/component-classification-content/`

**Prerequisites**: `plan.md`, `spec.md`, **US-010 through US-015 COMPLETE** (`packages/design-extractor` with `extractDesign()` returning `DesignHierarchy`, `LayoutDataset`, `MediaDataset`, and `VariablesComponentsDataset`), **US-016 REQUIRED** (`packages/component-classifier` with `classifyInteractiveComponents()`, shared `ClassifiedComponent`, `ClassificationError`, composer stub), **US-017 REQUIRED** (`classifyNavigationComponents()`, composer chaining interactive + navigation slices with `dataDisplay` stub reserved for US-018)

**Tests**: Unit tests with fixture JSON (GR-040, FR-031–FR-032). Macro-averaged per-category recall ≥80% on labeled content/status fixtures across all eight categories (SC-010, FR-033). No E2E — no UI/API surface. No `apps/api` or `apps/web` tasks (FR-040).

**Organization**: Tasks extend existing `packages/component-classifier` from US-016/017. Library-only scope on branch `018-component-classification-content`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel
- **[Story]**: User story label (`[US1]`–`[US7]` per spec.md)

---

## Phase 1: Setup — US-016/017 Gate & Content Types (Priority: P1) 🎯

**Goal**: US-016 and US-017 package verified; content types, extended `ComponentType` union, and `media_join` classification method exported from `@ux-validator/component-classifier`

**Independent Test**: `npm run build -w @ux-validator/component-classifier` succeeds; `ContentComponentType` and `ContentClassificationResult` importable from package entry without circular dependency on `@ux-validator/design-extractor` (SC-012)

**Requirements**: FR-001, FR-003, FR-004, FR-005

**Plan reference**: Phase 1 — Types & Package Extension Scaffold

**Blocking prerequisite**: US-016 and US-017 merged — `packages/component-classifier` exists with interactive and navigation slices, shared types, composer with `dataDisplay` stub

- [ ] T001 Verify US-016 and US-017 completion gate — confirm `packages/component-classifier` builds, `classifyInteractiveComponents()`, `classifyNavigationComponents()`, and `classifyComponents()` stub export from `packages/component-classifier/src/index.ts`; block US-018 if absent (plan PA-002; spec Dependencies)
- [ ] T002 [P] [US4] Extend `packages/component-classifier/src/types/classified-component.types.ts` — add `ContentComponentType` (`list` | `table` | `badge` | `chip` | `alert` | `avatar` | `image` | `icon` only); extend unified `ComponentType` union to complete EPIC-04 taxonomy (17 values); add `media_join` to `ClassificationMethod` (FR-003–FR-005)
- [ ] T003 [P] [US4] Create `packages/component-classifier/src/types/content-classification.types.ts` — define `ContentClassificationInput`, `ContentClassificationDataset`, `ContentClassificationResult` discriminated union reusing `ClassificationError` from US-016 (FR-002, FR-003, FR-022)
- [ ] T004 [US4] Modify `packages/component-classifier/src/types/component-classification.types.ts` — replace US-017 `dataDisplay` stub with `content: ContentClassificationDataset` slice; extend `ComponentClassificationInput` with `content: ContentClassificationInput` alongside `interactive` and `navigation` slices (FR-024, FR-025, OQ-05)
- [ ] T005 [P] [US4] Update `packages/component-classifier/jest.config.js` — extend `collectCoverageFrom` to include `src/content.classifier.ts`, `src/classifiers/list.classifier.ts`, `src/classifiers/table.classifier.ts`, `src/classifiers/badge.classifier.ts`, `src/classifiers/chip.classifier.ts`, `src/classifiers/alert.classifier.ts`, `src/classifiers/avatar.classifier.ts`, `src/classifiers/image.classifier.ts`, `src/classifiers/icon.classifier.ts`, `src/resolvers/media-join.resolver.ts`, `src/resolvers/content-conflict.resolver.ts` (SC-011)
- [ ] T006 [US4] Extend `packages/component-classifier/src/index.ts` — export `ContentComponentType`, content input/dataset/result types, and placeholder `classifyContentComponents` signature (FR-003)

**Checkpoint**: Package builds with content types; `dataDisplay` stub replaced in types; no content classifier implementation yet

---

## Phase 2: Foundational — Input Validation, Adapter & Orchestrator Skeleton (Priority: P1) 🎯

**Goal**: `toContentClassificationInput()` adapter (including `media` dataset), input validation, and `classifyContentComponents()` skeleton with structured errors — no throw at package boundary

**Independent Test**: Missing hierarchy and `rootNodeId` mismatch return structured errors; adapter maps `extractDesign()` success shape including `MediaDataset` correctly (US-004, US-007)

**Requirements**: FR-022, FR-028, FR-029, GR-004, GR-012, GR-022

**Plan reference**: Phase 2 — User Story 4 — Input Validation & Adapter

**⚠️ CRITICAL**: Blocks all content classifier work (Phases 3–7)

- [ ] T007 [P] [US4] Extend `packages/component-classifier/src/adapters/extraction.adapter.ts` — export `toContentClassificationInput(extraction)` mapping `fileId`, `rootNodeId`, `hierarchyRootNodeId`, `hierarchy`, `variablesComponents`, `media` (required for image/icon join), optional `layout` from `extractDesign()` success (FR-028, A-005)
- [ ] T008 [US4] Extend `packages/component-classifier/src/adapters/extraction.adapter.ts` — update `toComponentClassificationInput(extraction)` to compose `interactive`, `navigation`, and `content` input slices for completed composer (FR-024, FR-028)
- [ ] T009 [US4] Create `packages/component-classifier/src/content.classifier.ts` — export `classifyContentComponents(input)` skeleton with `validateInput(input): ClassificationError | null` reusing US-016 validation pattern: missing hierarchy/empty nodes → `CLASSIFICATION_HIERARCHY_MISSING`; `rootNodeId`/`hierarchyRootNodeId` mismatch → `CLASSIFICATION_ROOT_MISMATCH`; missing `variablesComponents` → `CLASSIFICATION_VARIABLES_MISSING` (FR-022, US-007 AC1–AC2)
- [ ] T010 [US7] Implement no-throw boundary in `content.classifier.ts` — all validation failures return `{ success: false, error }`; guarantee GR-022 compliance at package boundary (FR-022, US-007 AC3)
- [ ] T011 [P] [US7] Reuse `packages/component-classifier/test/fixtures/invalid-missing-hierarchy.json` from US-016 for content error-path tests (FR-032)
- [ ] T012 [P] [US7] Reuse `packages/component-classifier/test/fixtures/root-node-id-mismatch.json` from US-016 for content provenance mismatch tests (FR-032)
- [ ] T013 [US4] Create `packages/component-classifier/test/content.classifier.spec.ts` — validation tests: missing hierarchy, root mismatch, missing variables; assert no thrown exceptions (US-007; SC-012)
- [ ] T014 [US4] Add adapter test in `content.classifier.spec.ts` — `extractDesign(fixture)` → `toContentClassificationInput()` → verify provenance IDs, hierarchy reference, `media` dataset, and optional `layout` join match extraction output (FR-028, US-004 AC1)

**Checkpoint**: Validation and adapter tests green; orchestrator returns structured errors

---

## Phase 3: Resolvers — Instance Match, Naming, Layout, Media Join & Content Conflict (Priority: P1) 🎯

**Goal**: Deterministic resolvers map instance-definition pairs, node names, layout structure, and `MediaEntry` records to content/status type signals

**Independent Test**: Resolver unit tests pass for all eight content/status pattern families, media join boundary, and intra-slice conflict precedence

**Requirements**: FR-014–FR-017, FR-020–FR-021, A-001–A-004

**Plan reference**: Technical Approach §5–13 — Instance-definition match, media join, naming heuristic, layout structural heuristics, conflict resolution

- [ ] T015 [P] [US1] Extend `packages/component-classifier/src/resolvers/naming-pattern.resolver.ts` — add content/status regex families for `list`, `table`, `badge`, `chip`, `alert`, `avatar` per plan §5 token-bound patterns; return null on ambiguous dual-match within same family (FR-016, OQ-01, OQ-02)
- [ ] T016 [US1] Extend `packages/component-classifier/src/resolvers/instance-definition.resolver.ts` — add content/status pattern families delegating to definition `name`/`key` and instance `name` for list, table, badge, chip, alert, avatar (FR-016, US-004 AC2)
- [ ] T017 [P] [US1] Extend `packages/component-classifier/src/resolvers/layout-structure.resolver.ts` — add list/table structural signals: vertical auto-layout with ≥3 homogeneous children → `list` boost; column-header row + data rows or grid-like children → `table` boost; layout signals never override `instance_match` (FR-017, plan §8, OQ-02)
- [ ] T018 [P] [US3] Create `packages/component-classifier/src/resolvers/media-join.resolver.ts` — export `resolveMediaJoin(entry: MediaEntry)` mapping `mediaKind` (`image`, `image-fill` → `image`; `icon` → `icon`; skip `emoji`) using only `nodeId` and `mediaKind`; MUST NOT duplicate `imageRef`, `scaleMode`, dimensions, or other `MediaEntry` fields (FR-012, FR-013, FR-020, FR-021)
- [ ] T019 [US1] Create `packages/component-classifier/src/resolvers/content-conflict.resolver.ts` — export `resolveContentConflicts(instanceSignals, mediaSignals, heuristicSignals)` enforcing precedence: `instance_match` > `media_join` > `heuristic`; one `ContentComponentType` per `nodeId`; badge vs chip and list vs table disambiguation per plan §9–10; skip ambiguous nodes (FR-014, plan §13)
- [ ] T020 [P] [US1] Extend `packages/component-classifier/test/naming-pattern.resolver.spec.ts` — list (`List`, `list-item`), table (`Table`, `datagrid`), badge (`badge`, `count`), chip (`chip`, `tag`, `pill`), alert (`alert`, `banner`, `toast`), avatar (`avatar`, `profile`); ambiguous tokens return null (OQ-01, OQ-02)
- [ ] T021 [P] [US1] Extend `packages/component-classifier/test/instance-definition.resolver.spec.ts` — design-system List instance → `list`; Table instance → `table`; Badge/Chip/Alert/Avatar instances → matching types (US-004 AC2)
- [ ] T022 [P] [US1] Extend `packages/component-classifier/test/layout-structure.resolver.spec.ts` — vertical repetition → list signal; column-header grid → table signal; verify layout secondary to instance match (FR-017)
- [ ] T023 [P] [US3] Create `packages/component-classifier/test/media-join.resolver.spec.ts` — `image`/`image-fill` → `image`; `icon` → `icon`; `emoji` skipped; assert resolver uses only `nodeId` and `mediaKind` (FR-012, FR-013, PA-009)
- [ ] T024 [US1] Create `packages/component-classifier/test/content-conflict.resolver.spec.ts` — instance precedence over media_join and heuristic; avatar wins over image; badge vs chip disambiguation; list vs table disambiguation; single type per `nodeId`; ambiguous skip (FR-014, OQ-01, OQ-02)

**Checkpoint**: Resolver tests green; media join boundary verified

---

## Phase 4: User Story 1 — List & Table Classification (Priority: P1) 🎯

**Goal**: Elements matching list and table structural patterns classified as `list` and `table` with traceable metadata

**Independent Test**: Run `classifyContentComponents()` on list and table fixtures; each expected element labeled with correct type, `instanceNodeId`/`componentId` when instance-matched (US-001)

**Requirements**: FR-006, FR-007, SC-001, SC-002

**Plan reference**: Phase 3 — User Story 1 — List & Table Classification

- [ ] T025 [US1] Create `packages/component-classifier/src/classifiers/list.classifier.ts` — export `classifyLists(context)` aggregating instance-match, naming, and layout heuristic signals for `list`; set `classificationMethod` per signal source (FR-006, FR-015)
- [ ] T026 [US1] Create `packages/component-classifier/src/classifiers/table.classifier.ts` — export `classifyTables(context)` aggregating instance-match, naming, and layout heuristic signals for `table` (FR-007, FR-015)
- [ ] T027 [US1] Wire instance-match pass in `content.classifier.ts` — build lookups (`definitionByComponentId`, `nodeById`, `mediaByNodeId`, optional `layoutByNodeId`), run list and table classifiers over `variablesComponents.instances`, filter candidates to subtree via `subtree-scope.ts` (FR-016, FR-018)
- [ ] T028 [US1] Wire heuristic pass in `content.classifier.ts` — classify unmatched `FRAME`/`GROUP`/`INSTANCE` hierarchy nodes via naming-pattern and layout-structure resolvers for list and table (US-001 AC4–AC5)
- [ ] T029 [P] [US1] Create `packages/component-classifier/test/fixtures/list-instances.json` — design-system List `ComponentInstanceEntry` fixtures with matching definitions (FR-032)
- [ ] T030 [P] [US1] Create `packages/component-classifier/test/fixtures/heuristic-vertical-list.json` — FRAME nodes with vertical repeated-child structure without component instances (FR-032)
- [ ] T031 [P] [US1] Create `packages/component-classifier/test/fixtures/table-instances.json` — Table/DataGrid component instances (FR-032)
- [ ] T032 [P] [US1] Create `packages/component-classifier/test/fixtures/heuristic-grid-table.json` — grid/column-header layout without component instances (FR-032)
- [ ] T033 [P] [US1] Create `packages/component-classifier/test/fixtures/list-vs-table-conflict.json` — node with dual list/table signals; expect single resolved type (OQ-02)
- [ ] T034 [US1] Create `packages/component-classifier/test/list.classifier.spec.ts` — instance-match labels `list` with `componentId`; heuristic vertical list classified when pattern matches (US-001 AC1, AC3; SC-001)
- [ ] T035 [US1] Create `packages/component-classifier/test/table.classifier.spec.ts` — instance and heuristic table classification (US-001 AC2; SC-002)
- [ ] T036 [US1] Add list and table acceptance tests in `content.classifier.spec.ts` — end-to-end `classifyContentComponents()` on list/table fixtures; classified `nodeId`s ⊆ `hierarchy.nodes` (US-001 AC5; FR-018)

**Checkpoint**: List and table classification tests green

---

## Phase 5: User Story 2 — Status Component Classification (Priority: P1) 🎯

**Goal**: Badge, chip, alert, and avatar patterns classified; intra-slice conflict resolution yields exactly one `componentType` per `nodeId`

**Independent Test**: Status fixtures classified as `badge`, `chip`, `alert`, or `avatar`; conflict fixtures yield single type per node (US-002)

**Requirements**: FR-008, FR-009, FR-010, FR-011, FR-014, SC-003, SC-004, SC-005, SC-006

**Plan reference**: Phase 4 — User Story 2 — Status Component Classification

- [ ] T037 [US2] Create `packages/component-classifier/src/classifiers/badge.classifier.ts` — export `classifyBadges(context)` with instance-match and heuristic passes per plan §9 (FR-008)
- [ ] T038 [US2] Create `packages/component-classifier/src/classifiers/chip.classifier.ts` — export `classifyChips(context)` with instance-match and heuristic passes; `tag` maps to `chip` unless badge-specific signals present (FR-009, OQ-01)
- [ ] T039 [US2] Create `packages/component-classifier/src/classifiers/alert.classifier.ts` — export `classifyAlerts(context)` matching banners, callouts, toasts, snackbars, and inline validation message frames per plan §11 (FR-010, OQ-04)
- [ ] T040 [US2] Create `packages/component-classifier/src/classifiers/avatar.classifier.ts` — export `classifyAvatars(context)` with instance-match and heuristic passes (FR-011)
- [ ] T041 [US2] Wire status classifiers and `content-conflict.resolver.ts` in `content.classifier.ts` — merge list/table + status signals through conflict resolver; content entries omit `formGroupId` (FR-014, FR-023)
- [ ] T042 [P] [US2] Create `packages/component-classifier/test/fixtures/badge-instances.json` — Badge/NotificationBadge component instances (FR-032)
- [ ] T043 [P] [US2] Create `packages/component-classifier/test/fixtures/chip-instances.json` — Chip/Tag component instances (FR-032)
- [ ] T044 [P] [US2] Create `packages/component-classifier/test/fixtures/badge-vs-chip-conflict.json` — node with dual badge/chip signals; expect single resolved type or skip (OQ-01)
- [ ] T045 [P] [US2] Create `packages/component-classifier/test/fixtures/alert-banner-instances.json` — Alert/Banner/Callout component instances (FR-032)
- [ ] T046 [P] [US2] Create `packages/component-classifier/test/fixtures/alert-toast-instances.json` — Toast/Snackbar component instances (OQ-04)
- [ ] T047 [P] [US2] Create `packages/component-classifier/test/fixtures/avatar-instances.json` — Avatar/ProfilePic component instances (FR-032)
- [ ] T048 [US2] Create `packages/component-classifier/test/badge.classifier.spec.ts` — badge instance and heuristic classification (US-002 AC1; SC-003)
- [ ] T049 [US2] Create `packages/component-classifier/test/chip.classifier.spec.ts` — chip instance and heuristic classification (US-002 AC2; SC-004)
- [ ] T050 [US2] Create `packages/component-classifier/test/alert.classifier.spec.ts` — banner and toast alert classification (US-002 AC3; SC-005)
- [ ] T051 [US2] Create `packages/component-classifier/test/avatar.classifier.spec.ts` — avatar instance and heuristic classification (US-002 AC4; SC-006)
- [ ] T052 [US2] Add status conflict integration tests in `content.classifier.spec.ts` — `badge-vs-chip-conflict.json` produces at most one `ClassifiedComponent` per conflicting `nodeId` (US-002 AC6; FR-014)

**Checkpoint**: Status classification and conflict resolution tests green

---

## Phase 6: User Story 3 — Image & Icon Media Join (Priority: P1) 🎯

**Goal**: Image and icon nodes classified via `MediaEntry` join by `nodeId` — no re-extraction; avatar instance precedence over generic `image`

**Independent Test**: Run classification on fixtures with US-014 `MediaDataset`; each qualifying `MediaEntry` produces `image` or `icon` with `classificationMethod: 'media_join'`; no `MediaEntry` fields duplicated on output (US-003)

**Requirements**: FR-012, FR-013, FR-020, FR-021, SC-007, SC-008

**Plan reference**: Phase 5 — User Story 3 — Image & Icon Media Join

- [ ] T053 [US3] Create `packages/component-classifier/src/classifiers/image.classifier.ts` — export `classifyImages(context)` delegating to `media-join.resolver.ts` for nodes not already classified in instance pass (FR-012)
- [ ] T054 [US3] Create `packages/component-classifier/src/classifiers/icon.classifier.ts` — export `classifyIcons(context)` delegating to `media-join.resolver.ts` for nodes not already classified in instance pass (FR-013)
- [ ] T055 [US3] Wire media join pass in `content.classifier.ts` — run after instance pass, before heuristic pass; skip `nodeId` already classified (avatar instance wins over generic `image` — US-003 AC3, plan §12)
- [ ] T056 [US3] Integrate media join signals into `content-conflict.resolver.ts` — enforce `instance_match` > `media_join` > `heuristic` precedence (FR-014, A-004)
- [ ] T057 [P] [US3] Create `packages/component-classifier/test/fixtures/image-media-entries.json` — `MediaDataset` from US-014 extraction output with `mediaKind: 'image'` and `'image-fill'` entries (FR-032)
- [ ] T058 [P] [US3] Create `packages/component-classifier/test/fixtures/icon-media-entries.json` — `MediaDataset` with `mediaKind: 'icon'` entries (FR-032)
- [ ] T059 [P] [US3] Create `packages/component-classifier/test/fixtures/avatar-vs-image-conflict.json` — avatar instance node with image `MediaEntry`; expect `avatar` on instance node, no duplicate `image` on same `nodeId` (US-003 AC3)
- [ ] T060 [US3] Create `packages/component-classifier/test/image.classifier.spec.ts` — image classification via `media_join`; assert no `imageRef`, `mediaKind`, `width`, or `height` on `ClassifiedComponent` (US-003 AC1, AC5; SC-007, FR-021)
- [ ] T061 [US3] Create `packages/component-classifier/test/icon.classifier.spec.ts` — icon classification via `media_join` (US-003 AC2; SC-008)
- [ ] T062 [US3] Add media boundary test in `content.classifier.spec.ts` — verify classifier does not import `extractMedia` or `figma-media.mapper` from `@ux-validator/design-extractor`; only `MediaEntry` types consumed (FR-020, US-003 AC3)

**Checkpoint**: Image and icon media join tests green; US-014 boundary verified

---

## Phase 7: User Story 5 — Empty Success, Empty Media & Determinism (Priority: P1) 🎯

**Goal**: Valid subtrees with no content/status patterns succeed with empty `classifiedComponents`; empty `MediaDataset` yields zero image/icon without error; repeated runs produce identical output

**Independent Test**: Typography/colors-only fixture returns `{ success: true, classifiedComponents: [] }`; empty `media.entries` succeeds with zero media-join classifications (US-005, US-003 AC4)

**Requirements**: FR-019, NFR-003, NFR-004, SC-009

**Plan reference**: Phase 6 — User Story 5 — Empty Success

- [ ] T063 [US5] Implement empty dataset success path in `content.classifier.ts` — zero matches after all passes returns success with provenance metadata (`fileId`, `rootNodeId`, `hierarchyRootNodeId`, `classifiedAt` ISO timestamp) and empty `classifiedComponents` (FR-019, NFR-003)
- [ ] T064 [US5] Implement empty `MediaDataset` path in `content.classifier.ts` — `media.entries: []` produces zero `image`/`icon` classifications; other content types unaffected; overall success (US-003 AC4)
- [ ] T065 [P] [US5] Create `packages/component-classifier/test/fixtures/no-content-patterns.json` — typography/colors-only subtree with no list/table/status/media patterns (FR-032)
- [ ] T066 [US5] Add empty dataset tests in `content.classifier.spec.ts` — success with empty array, no error, no throw (US-005 AC1; SC-009)
- [ ] T067 [US5] Add determinism test in `content.classifier.spec.ts` — identical input produces identical `classifiedComponents` on repeated calls (NFR-004)

**Checkpoint**: Empty success, empty media, and determinism tests green

---

## Phase 8: User Story 6 — Composer Completion (Priority: P1) 🎯

**Goal**: `classifyComponents()` chains interactive, navigation, and content slices; fail-fast on any error; `dataDisplay` stub removed — EPIC-04 taxonomy complete (17 types)

**Independent Test**: Run `classifyComponents()` on mixed fixture; result includes populated `interactive`, `navigation`, and `content` slices; no `dataDisplay` stub remains (US-006)

**Requirements**: FR-024, FR-025, FR-026, SC-013, SC-014

**Plan reference**: Phase 7 — User Story 6 — Composer Completion

- [ ] T068 [US6] Modify `packages/component-classifier/src/classifiers/component.classifier.ts` — invoke `classifyInteractiveComponents()`, then `classifyNavigationComponents()`, then `classifyContentComponents()`; return namespaced `ComponentClassificationDataset` with `interactive`, `navigation`, and `content` slices; remove `dataDisplay` stub entirely (FR-024, FR-025, US-006 AC1, AC4)
- [ ] T069 [US6] Implement fail-fast semantics in `component.classifier.ts` — content error after interactive+navigation success returns structured error without partial success (FR-026, US-006 AC2)
- [ ] T070 [P] [US6] Create `packages/component-classifier/test/fixtures/mixed-all-slices.json` — fixture with interactive (button), navigation (nav_bar/card), and content (list/badge/image) patterns (FR-032)
- [ ] T071 [US6] Modify `packages/component-classifier/test/component.classifier.spec.ts` — composer merge: all three slices populated; no `dataDisplay` stub; cross-slice duplicate `nodeId` allowed across slices when types belong to different domains (OQ-06, US-006 AC1)
- [ ] T072 [US6] Add composer fail-fast test in `component.classifier.spec.ts` — content validation error after interactive+navigation success returns `{ success: false, error }` (US-006 AC2)
- [ ] T073 [US6] Add composer all-empty test in `component.classifier.spec.ts` — all three slices succeed with empty arrays → overall success (US-006 AC3)
- [ ] T074 [US6] Finalize `packages/component-classifier/src/index.ts` — export `classifyContentComponents`, `toContentClassificationInput`, updated `toComponentClassificationInput`, content classifiers/resolvers as needed; verify one-way import from `@ux-validator/design-extractor` only (FR-003, SC-012)

**Checkpoint**: Composer tests green; EPIC-04 classification complete

---

## Phase 9: Unit Tests, Pipeline Smoke & Coverage (Priority: P1) 🎯

**Goal**: Full content unit test suite; pipeline smoke tests; line coverage ≥80% on content module

**Independent Test**: `npm run test -w @ux-validator/component-classifier` passes with content coverage threshold met

**Requirements**: FR-031, FR-032, SC-011

**Plan reference**: Testing Strategy — Unit Tests; Integration Tests — Pipeline smoke

- [ ] T075 [US4] Complete `content.classifier.spec.ts` — subtree scope assertion: all classified `nodeId`s exist in `hierarchy.nodes`; no nodes outside frame subtree classified (FR-018, US-004 AC1)
- [ ] T076 [US1] Verify content-slice `ClassifiedComponent` shape in classifier tests — includes `nodeId`, `componentType`, `name`, `parentNodeId`, `classificationMethod` (`instance_match` | `media_join` | `heuristic`); optional `componentId`; MUST NOT require `formGroupId` (FR-023)
- [ ] T077 [US4] Add content pipeline smoke test in `packages/component-classifier/test/pipeline.integration.spec.ts` — `extractDesign(fixture)` → `toContentClassificationInput()` → `classifyContentComponents()`; verify end-to-end including `MediaDataset` join without live Figma API (FR-028)
- [ ] T078 [US6] Add completed composer pipeline smoke test in `packages/component-classifier/test/pipeline.integration.spec.ts` — `extractDesign(fixture)` → `toComponentClassificationInput()` → `classifyComponents()`; verify all three slices and 17-type taxonomy (FR-024, SC-014)
- [ ] T079 [US3] Verify instance precedence integration test in `content.classifier.spec.ts` — avatar instance + image `MediaEntry` on same node → `avatar` with `classificationMethod: 'instance_match'` (A-004, US-003 AC3)
- [ ] T080 [US4] Verify unit test line coverage ≥80% on content module paths per `jest.config.js` `collectCoverageFrom` (GR-040; SC-011)

**Checkpoint**: All content unit tests green; coverage threshold met

---

## Phase 10: Integration Docs, Recall Gate & Acceptance Matrix (Priority: P1) 🎯

**Goal**: `component-classification-integration.md` extended with US-018 flow, media join semantics, and completed composer; macro recall ≥80% on all eight content/status categories

**Independent Test**: Recall spec passes; integration doc describes completed three-slice composer and US-019–US-030 handoff

**Requirements**: FR-027, FR-030, FR-033, SC-010

**Plan reference**: Phase 8 — Docs, Recall Gate & Pipeline Smoke

- [ ] T081 [US4] Extend `docs/architecture/component-classification-integration.md` — add US-018 stage flow (`classifyContentComponents()` as third slice), `ContentClassificationInput`/`ContentClassificationDataset` contract, required `MediaDataset` join for image/icon, optional `LayoutDataset` join for list/table heuristics, empty-dataset behavior, completed composer merge semantics with `content` slice replacing `dataDisplay`, US-019–US-030 downstream handoff filtering by `list` | `table` | `badge` | `chip` | `alert` | `avatar` | `image` | `icon` (FR-027, FR-030)
- [ ] T082 [US4] Add US-035 `component_classification` stage sequence update to `docs/architecture/component-classification-integration.md` — document completed `classifyComponents()` chaining interactive + navigation + content; document breaking change from `dataDisplay` stub to `content` slice (plan §16)
- [ ] T083 [US4] Add media join boundary section to `docs/architecture/component-classification-integration.md` — classify `image`/`icon` from `MediaEntry` by `nodeId`; no `MediaEntry` field duplication on `ClassifiedComponent`; consumers join `MediaDataset` when media properties needed (FR-020, FR-021)
- [ ] T084 [P] [US1] Create `packages/component-classifier/test/fixtures/labeled/README.md` — document ground-truth labeling conventions for eight content/status categories; categories with zero labeled nodes excluded from macro mean (OQ-03, plan §17)
- [ ] T085 [US1] Create `packages/component-classifier/test/fixtures/labeled/content-recall.manifest.json` — ground-truth labels per fixture file with expected `list`, `table`, `badge`, `chip`, `alert`, `avatar`, `image`, `icon` node IDs; minimum ≥2 labeled positives per category where pattern exists (OQ-03, plan §17)
- [ ] T086 [US1] Create `packages/component-classifier/test/content-recall.spec.ts` — aggregate manifest across labeled fixtures; compute macro-averaged per-category recall across all eight categories; fail when `macro_recall < 0.80` (FR-033, SC-010)
- [ ] T087 [US4] Add US-018 acceptance matrix section to `docs/architecture/component-classification-integration.md` — map SC-001–SC-014 verification criteria to fixture specs (GR-073)
- [ ] T088 [US4] Run full monorepo build — `npm run build` includes `@ux-validator/component-classifier` with content exports; no circular imports with `@ux-validator/design-extractor` (GR-004; SC-012)
- [ ] T089 [US4] Verify scope boundary — no classification logic for US-016 interactive types or US-017 navigation types in content classifiers (FR-034, FR-035)
- [ ] T090 [US4] Verify out-of-scope boundaries — no changes to `apps/api`, `apps/web`, no HTTP endpoints, no worker, no storage, no media extraction logic (FR-036–FR-040)

**Checkpoint**: Integration doc extended; recall gate passes; monorepo build green

---

## Phase 11: Polish & Cross-Cutting Concerns

**Goal**: Regression safety, security verification, deployment readiness for library package completion

**Independent Test**: Full test suite green; constitution gates satisfied

**Requirements**: NFR-001, NFR-002, GR-022, GR-032, GR-040, GR-043, GR-094

**Plan reference**: Risks, Security Considerations, Performance Considerations

- [ ] T091 [P] [US5] Add regression note to `packages/component-classifier/test/fixtures/labeled/README.md` — update manifest entries when heuristics change; recall spec guards macro recall (plan — Regression Tests)
- [ ] T092 [US7] Verify no secrets or tokens in content classification output types or test fixtures — node IDs and component names only; no `imageRef` URLs duplicated from media (NFR-002, GR-032)
- [ ] T093 [US4] Document performance assumption in `docs/architecture/component-classification-integration.md` — O(n) content pipeline, &lt;2s target per frame subtree, not CI-gated (NFR-001)
- [ ] T094 [US4] Run `npm run test -w @ux-validator/component-classifier` as CI-ready verification command; document in integration doc (deployment readiness)
- [ ] T095 [US4] Create `specs/component-classification-content/validation-report.md` — record SC-001–SC-014 evidence, macro recall score per category, coverage percentage, constitution check outcomes (GR-094)

**Checkpoint**: US-018 ready for code review and merge

---

## Dependencies & Execution Order

```text
US-010..US-015 (exports) ──► US-016 (interactive) ──► US-017 (navigation) ──► Phase 1 (T001–T006)
        │
        ├──► Phase 2 Foundational (T007–T014) — BLOCKS Phases 3–7
        ├──► Phase 3 Resolvers (T015–T024)
        ├──► Phase 4 US1 List/Table (T025–T036) — depends Phase 3
        ├──► Phase 5 US2 Status (T037–T052) — depends Phase 3–4 orchestrator wiring
        ├──► Phase 6 US3 Media Join (T053–T062) — depends Phase 3, Phase 5 instance pass order
        ├──► Phase 7 US5 Empty (T063–T067) — depends orchestrator complete (Phases 4–6)
        ├──► Phase 8 US6 Composer (T068–T074) — depends Phases 4–7
        ├──► Phase 9 (T075–T080) — depends Phases 4–8
        ├──► Phase 10 (T081–T090) — depends Phase 9
        └──► Phase 11 (T091–T095) — depends Phase 10
```

**Cross-story sequencing**: US-018 requires US-016 and US-017 merged — **REQUIRED** (spec Dependencies; plan PA-002). US-010–US-015 already complete (CF-001).

**Within-story order**: Resolvers (Phase 3) before list/table classifiers (Phase 4); status classifiers (Phase 5) after list/table wiring; media join pass (Phase 6) after instance pass established; conflict resolver integrated before status/media tests; orchestrator complete before empty/composer/recall tests.

**Parallel opportunities**: T002–T005, T007, T011–T012, T015–T024, T029–T033, T042–T047, T057–T059, T065, T070, T084–T085, T091–T092.

---

## Implementation Strategy

1. **Confirm US-016 and US-017 merged** — `packages/component-classifier` builds with interactive and navigation slices and composer stub (T001).
2. **Phase 1–2** — content types, validation, adapter (including `media`), orchestrator skeleton.
3. **Phase 3** — shared resolvers (naming extension, instance-definition extension, layout-structure extension, media-join, content-conflict).
4. **Phase 4** — list and table classifiers (US1 MVP slice).
5. **Phase 5** — badge, chip, alert, avatar classifiers with conflict resolution (US2).
6. **Phase 6** — image and icon classifiers via media join (US3).
7. **Phase 7–8** — empty success, composer completion (US5, US6).
8. **Phase 9–11** — full test suite, pipeline smoke, recall gate, integration doc, validation report.

**MVP-first path**: Phases 1–4 deliver list and table classification only; stop and validate SC-001–SC-002 before proceeding to status and media types.

**Incremental delivery**: Each user-story phase adds independently testable capability without breaking US-016 interactive or US-017 navigation slices.

**Parallel team strategy**: After Phase 3, one developer can own list/table classifiers (Phase 4) while another owns status classifiers (Phase 5); media join (Phase 6) can proceed once instance pass interface is agreed.

---

## Definition of Done

- [ ] US-018 AC1–AC2 satisfied via unit tests (SC-001–SC-008)
- [ ] FR-001–FR-040 addressed (out-of-scope items verified absent)
- [ ] `classifyContentComponents` and content types exported from `@ux-validator/component-classifier`
- [ ] `classifyComponents()` chains interactive + navigation + content slices; `dataDisplay` stub removed (FR-024, FR-025, SC-014)
- [ ] Image/icon classification joins `MediaEntry` by `nodeId` without re-extraction or field duplication (FR-012, FR-013, FR-020, FR-021)
- [ ] No duplicate hierarchy, media, or extraction models in classifier package (FR-029, GR-004)
- [ ] Unit tests pass with ≥80% line coverage on content module (GR-040, SC-011)
- [ ] Macro-averaged per-category recall ≥80% on labeled content/status fixture set across all eight categories (SC-010, FR-033)
- [ ] `docs/architecture/component-classification-integration.md` extended with US-018 flow and completed composer (FR-027)
- [ ] No changes to `apps/api` or `apps/web` (FR-040)
- [ ] Package boundary never throws unhandled exceptions (GR-022, FR-022)
- [ ] US-016 and US-017 dependencies satisfied; US-010–US-015 exports consumed only

---

## Evidence Reviewed

- `specs/component-classification-content/spec.md`
- `specs/component-classification-content/plan.md`
- `specs/component-classification-interactive/spec.md`
- `specs/component-classification-interactive/plan.md`
- `specs/component-classification-interactive/tasks.md` (structure reference)
- `specs/component-classification-navigation/spec.md`
- `specs/component-classification-navigation/plan.md`
- `specs/component-classification-navigation/tasks.md` (structure reference)
- `.specify/memory/constitution.md`
- `docs/architecture/implementation-guidelines.md`
- `docs/architecture/design-extraction-integration.md`
- `docs/product/validation-entry-workflow.md`
- `docs/backlog/user-stories.md` (US-018)
- `packages/design-extractor/src/types/media.types.ts`
- `packages/design-extractor/src/mappers/figma-media.mapper.ts`
- `packages/design-extractor/src/types/variables-components.types.ts`
- `packages/design-extractor/src/types/layout.types.ts`
- `packages/design-extractor/src/extractors/design.extractor.ts`

---

## Open Questions / Discovery Tasks

| ID | Task | Owner | Status |
|----|------|-------|--------|
| OQ-01 | T015, T019, T044 — badge vs chip heuristic tuning | Implementer | Resolved in plan §9; tune via T085–T086 |
| OQ-02 | T017, T019, T033 — list vs table disambiguation | Implementer | Resolved in plan §10; tune via T085–T086 |
| OQ-03 | T084–T086 — fixture labeling and recall manifest | Implementer | Resolved in plan §17 |
| OQ-04 | T039, T046 — alert includes banners and toasts | Implementer | Resolved in plan §11 |
| OQ-05 | T004, T068 — `content` slice replaces `dataDisplay` stub | Implementer | Resolved in plan §15, PA-007 |
| OQ-06 | T071 — cross-slice `nodeId` overlap policy | Implementer | Resolved in plan §13 — allowed |
| OQ-07 | T023, T018 — `emoji` MediaKind excluded from MVP | Implementer | Resolved in plan §6, PA-009 — skip |

---

## Task Traceability Matrix

| Task / Phase | Source Requirement | Plan Reference | Evidence |
|--------------|-------------------|----------------|----------|
| Phase 1 T001–T006 | FR-001, FR-003–FR-005 | Phase 1 | plan.md Project Structure |
| Phase 2 T007–T014 | FR-022, FR-028–FR-029, US-004, US-007 | Phase 2 | plan.md Technical Approach §1–2 |
| Phase 3 T015–T024 | FR-014–FR-017, FR-020–FR-021, A-001–A-004 | Technical Approach §5–13 | spec.md edge cases |
| Phase 4 T025–T036 | FR-006–FR-007, SC-001–SC-002 | Phase 3 | spec.md US-001 |
| Phase 5 T037–T052 | FR-008–FR-011, FR-014, SC-003–SC-006 | Phase 4 | spec.md US-002 |
| Phase 6 T053–T062 | FR-012–FR-013, FR-020–FR-021, SC-007–SC-008 | Phase 5 | spec.md US-003 |
| Phase 7 T063–T067 | FR-019, NFR-003–NFR-004, SC-009 | Phase 6 | spec.md US-005 |
| Phase 8 T068–T074 | FR-024–FR-026, SC-013–SC-014 | Phase 7 | spec.md US-006 |
| Phase 9 T075–T080 | FR-031–FR-032, SC-011 | Testing Strategy | GR-040 |
| Phase 10 T081–T090 | FR-027, FR-030, FR-033, SC-010, SC-012 | Phase 8 | plan.md Integration doc decision |
| Phase 11 T091–T095 | NFR-001–NFR-002, GR-032, GR-043, GR-094 | Risks, Security | constitution.md |

## Cross-Story Task Dependencies

| US-018 Task | Requires |
|-------------|----------|
| T001 | US-016 and US-017 merged; `packages/component-classifier` buildable |
| T007–T008, T014, T077–T078 | `extractDesign()` composer and extraction types including `MediaDataset` (US-014, US-015) |
| T016, T021 | `ComponentInstanceEntry`, `ComponentDefinitionEntry` types (US-015) |
| T017, T022 | `LayoutEntry.autoLayout` from US-013 `layout.types.ts` |
| T018, T023 | `MediaEntry`, `MediaKind` from US-014 `media.types.ts` |
| T027–T028 | `subtree-scope.ts`, `definition-lookup.ts`, `hierarchy-lookup.ts` from US-016 |
| T068–T074 | Phases 4–7 orchestrator complete; US-016 `classifyInteractiveComponents()` and US-017 `classifyNavigationComponents()` |
| T081–T087 | Phase 9 tests green for acceptance matrix evidence |
| T085–T086 | Phases 4–6 fixtures with ground-truth labels |

---

## High-Risk Implementation Areas

| Area | Risk | Mitigating Tasks |
|------|------|------------------|
| US-016/017 not merged before US-018 | HIGH | T001 |
| Media join misclassifies decorative vectors as icons | MEDIUM | T018, T023, T085–T086 |
| Avatar vs image overlap on same node | MEDIUM | T055, T059, T079 |
| Badge vs chip naming ambiguity | MEDIUM | T019, T044, T085–T086 |
| List vs table structural similarity | MEDIUM | T017, T033, T085–T086 |
| `dataDisplay` → `content` rename breaks US-017 consumers | LOW | T004, T082 (breaking change documented) |
| Empty MediaDataset yields zero image/icon without error | LOW | T064, T083 |
| Recall gate skewed by sparse categories | LOW | T084, T086 |
| Cross-slice `nodeId` overlap confuses downstream rules | LOW | T071, T081 (OQ-06 documentation) |

---

## Summary

| Metric | Value |
|--------|-------|
| **Feature** | Classify Content and Status Components (US-018) |
| **Tasks file** | `specs/component-classification-content/tasks.md` |
| **Total tasks** | 95 |
| **Phases** | 11 |
| **Discovery tasks** | 0 (7 OQs resolved in plan; tuning via T085–T086) |
| **Constitution applied** | Yes (GR-004, GR-012, GR-022, GR-040, GR-073, GR-093, GR-094) |
| **Ready for implementation** | Yes (pending US-016 and US-017 merge) |
