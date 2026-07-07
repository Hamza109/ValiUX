# Tasks: Extract Design Variables and Component Instances

**Input**: Design documents from `/specs/design-variables-components-extraction/`

**Prerequisites**: US-010–US-012 COMPLETE; US-013 and US-014 implemented (composer chain)

**Tests**: Unit tests (GR-040). Library-only.

---

## Phase 1: Types & Mappers (Priority: P1)

**Requirements**: FR-001–FR-006, FR-007

- [x] T001 [P] [US4] Create `packages/design-extractor/src/types/variables-components.types.ts` — binding, instance, definition, dataset types (FR-006)
- [x] T002 [P] [US4] Create `packages/design-extractor/src/types/variables-components-extraction.types.ts` — input/result (FR-007)
- [x] T003 [US1] **Variables spike**: Inspect Figma node JSON for `boundVariables` shape; document OQ-01 file-level API need (FR-011, FR-012)
- [x] T004 [P] [US1] Extend `figma-node.types.ts` — `boundVariables`, `componentId`, `componentProperties`, COMPONENT types (FR-001, FR-004)
- [x] T005 [US1] Create `packages/design-extractor/src/mappers/figma-bound-variables.mapper.ts` (FR-001, FR-002)
- [x] T006 [US2] Create `packages/design-extractor/src/mappers/figma-component.mapper.ts` — instance + definition mapping (FR-004, FR-005)
- [x] T007 [P] [US1] Create `figma-bound-variables.mapper.spec.ts` (FR-015)
- [x] T008 [P] [US2] Create `figma-component.mapper.spec.ts` (FR-015)

**Checkpoint**: Mapper tests green

---

## Phase 2: Extractor Core (Priority: P1)

**Requirements**: FR-003, FR-008, FR-013, FR-014

- [x] T009 [US1] Create `packages/design-extractor/src/extractors/variables-components.extractor.ts` — `extractVariablesAndComponents()` (FR-008)
- [x] T010 [US1] Collect variable bindings via DFS + bound-variables mapper (FR-001)
- [x] T011 [US2] Collect INSTANCE entries with overrides (FR-004)
- [x] T012 [US3] Collect COMPONENT / COMPONENT_SET definitions (FR-005, OQ-03)
- [x] T013 [US1] Empty dataset success — all three arrays empty (FR-003)
- [x] T014 [US5] Input validation — null subtree, root mismatch (FR-013, FR-014)
- [x] T015 [US4] Export from `index.ts` (FR-008)

**Checkpoint**: Extractor returns dataset

---

## Phase 3: Unit Tests & Fixtures (Priority: P1)

**Requirements**: FR-015, FR-016, SC-001–SC-005

- [x] T016 [P] [US1] Fixture `bound-variables-nodes.json`
- [x] T017 [P] [US2] Fixture `component-instance-overrides.json`
- [x] T018 [P] [US3] Fixture `component-master-and-instance.json`
- [x] T019 [P] [US1] Fixture `no-variables-or-components.json`
- [x] T020 [US1] `variables-components.extractor.spec.ts` — bindings (US-015 AC1; SC-001)
- [x] T021 [US2] Instance overrides test (US-015 AC2; SC-002)
- [x] T022 [US3] Master definition test (US-015 AC3; SC-003)
- [x] T023 [US1] Empty dataset test (SC-004)
- [x] T024 [US4] Full pipeline test — `extractDesign()` returns all six datasets (SC-007)
- [x] T025 [US1] Verify ≥80% coverage (SC-005)

**Checkpoint**: All tests green

---

## Phase 4: Composer Finalization (Priority: P1)

**Requirements**: FR-009, FR-017–FR-022

- [x] T026 [US5] Extend `design.extractor.ts` — chain variables/components after media; extend `DesignExtractionResult` (FR-009)
- [x] T027 [P] [US5] Document OQ-01 optional variables API enrichment comment for US-035 — no implementation required for MVP (FR-011)
- [x] T028 [P] [US5] Document out-of-scope boundaries in types JSDoc (FR-017–FR-022)
- [x] T029 [US4] Build/test full monorepo — no circular imports

**Checkpoint**: `extractDesign()` complete for US-010–US-015

---

## Phase 5: Integration Contract — Full Pipeline (Priority: P1)

**Requirements**: FR-010, SC-006

- [x] T030 [US4] Update `docs/architecture/design-extraction-integration.md` — full stage flow hierarchy → typography → colors → layout → media → variables/components (FR-010)
- [x] T031 [P] [US4] Add empty-dataset success table for layout, media, variables/components extractors
- [x] T032 [P] [US4] Add US-013 vs US-014 constraint boundary table and US-015 handoff to US-029/US-016–US-018
- [x] T033 [P] [US4] Add acceptance verification matrices for US-013, US-014, US-015
- [x] T034 [US4] Update workspace consumption import example with all extractors and dataset types
- [x] T035 [P] [US4] Document PROPOSED US-035 optional `variables/local` API enrichment (OQ-01, OQ-02)

**Checkpoint**: Integration doc reflects US-010–US-015 pipeline

---

## Cross-Story Task Dependencies (EPIC-03 US-013–US-015)

| Story | Tasks | Requires |
|-------|-------|----------|
| US-013 | T001–T027 (layout) | US-010–US-012 |
| US-014 | T001–T026 (media) | US-013 T012 |
| US-015 | T001–T035 (this file) | US-014 T012, T022 |
| US-035 | Future | US-015 T030 integration doc |

**Recommended implementation order**: US-013 → US-014 → US-015 (story-by-story merges).

---

## Definition of Done

- [x] US-015 AC1–AC3 satisfied via unit tests
- [x] FR-001–FR-022 addressed
- [x] `extractDesign()` returns six datasets
- [x] Integration doc updated (FR-010, SC-006)
- [x] ≥80% coverage
- [x] No apps/api or apps/web changes

**Task count**: 35 (T001–T035)
