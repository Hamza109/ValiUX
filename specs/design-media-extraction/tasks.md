# Tasks: Extract Images, Icons, and Constraints

**Input**: Design documents from `/specs/design-media-extraction/`

**Prerequisites**: `plan.md`, `spec.md`, **US-010–US-012 COMPLETE**, **US-013 `LayoutEntry` exported** (T012)

**Tests**: Unit tests (GR-040). Library-only.

---

## Phase 1: Media Types & Mapper (Priority: P1)

**Requirements**: FR-003, FR-006, FR-008, FR-013

- [x] T001 [P] [US4] Create `packages/design-extractor/src/types/media.types.ts` — `MediaEntry`, `MediaDataset` (no `constraints` field — FR-008)
- [x] T002 [P] [US4] Create `packages/design-extractor/src/types/media-extraction.types.ts` — `MediaExtractionInput` with optional `layout?: LayoutDataset` (FR-001, FR-010)
- [x] T003 [US1] **Media spike**: Inspect Figma JSON for IMAGE paints, `imageRef`, VECTOR nodes (A-001)
- [x] T004 [P] [US1] Extend `figma-node.types.ts` — `imageRef`, `scaleMode`, `exportSettings` on paints/nodes (FR-002)
- [x] T005 [US1] Create `packages/design-extractor/src/mappers/figma-media.mapper.ts` — `mapFigmaMediaNode(node): MediaEntry | null` (FR-003)
- [x] T006 [P] [US1] Create `packages/design-extractor/test/figma-media.mapper.spec.ts` (FR-017)

**Checkpoint**: Mapper tests green

---

## Phase 2: Media Extractor Core (Priority: P1)

**Requirements**: FR-001, FR-005, FR-007, FR-009–FR-012

- [x] T007 [US1] Create `packages/design-extractor/src/extractors/media.extractor.ts` — `extractMedia(input)` (FR-007)
- [x] T008 [US1] DFS traversal — collect image/icon nodes and IMAGE fills (FR-002)
- [x] T009 [US2] Implement `deriveHasConstraints(nodeId, layout?)` join helper — no constraint duplication (FR-008, FR-009)
- [x] T010 [US3] Empty dataset success path (FR-005)
- [x] T011 [US5] Input validation — null subtree, root mismatch (FR-011, FR-012)
- [x] T012 [US1] Export from `index.ts` (FR-006)

**Checkpoint**: Extractor returns media dataset

---

## Phase 3: Unit Tests & Fixtures (Priority: P1)

**Requirements**: FR-017, SC-001–SC-004

- [x] T013 [P] [US1] Fixture `image-and-icon-nodes.json` (FR-018)
- [x] T014 [P] [US1] Fixture `image-fill-rectangle.json`
- [x] T015 [P] [US3] Fixture `no-media-nodes.json`
- [x] T016 [P] [US2] Fixture `constrained-image-with-layout.json` — used with layout extractor output
- [x] T017 [US1] `media.extractor.spec.ts` — image/icon capture (US-014 AC1; SC-001)
- [x] T018 [US2] Layout join test — `hasConstraints` true when US-013 layout provided (SC-002)
- [x] T019 [US3] Empty dataset test (SC-003)
- [x] T020 [US4] Cross-story: hierarchy → layout → media pipeline test
- [x] T021 [US1] Verify ≥80% coverage on media module (SC-004)

**Checkpoint**: All media tests green

---

## Phase 4: Composer & Boundary (Priority: P1)

**Requirements**: FR-015, FR-019–FR-022, SC-005–SC-006

- [x] T022 [US4] Extend `design.extractor.ts` — chain `extractMedia()` after layout with layout dataset passed (FR-015)
- [x] T023 [P] [US2] JSDoc on `MediaEntry` — constraints via US-013 `LayoutEntry` join (FR-009, SC-006)
- [x] T024 [P] [US5] Document out-of-scope: layout (US-013), variables (US-015), classification (US-016–US-018)
- [x] T025 [US4] Build/test — no circular imports
- [x] T026 [US1] Verify exports alongside layout types (SC-005)

**Checkpoint**: Build green

---

## Cross-Story Task Dependencies (EPIC-03 US-013–US-015)

| US-014 Task | Requires |
|-------------|----------|
| T001–T002 | US-013 `LayoutDataset` type (import only) |
| T009, T016, T018 | US-013 `extractLayout()` implemented |
| T022 | US-013 in `extractDesign()` composer |
| Blocks US-015 | Media types for instance child icons (optional) |

**Sequencing**: US-013 Phase 2 complete before US-014 Phase 1.

---

## Definition of Done

- [x] US-014 AC1 satisfied; AC2 via layout join documented
- [x] FR-001–FR-022 addressed
- [x] No duplicate constraint model (FR-008)
- [x] ≥80% coverage
- [x] `extractDesign()` includes media
- [x] No apps/api or apps/web changes

**Task count**: 26 (T001–T026)
