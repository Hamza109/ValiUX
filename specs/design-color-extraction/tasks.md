# Tasks: Extract Color Information

**Input**: Design documents from `/specs/design-color-extraction/`

**Prerequisites**: `plan.md`, `spec.md`, **US-010 COMPLETE**, **US-011 COMPLETE** (`packages/design-extractor` with hierarchy + typography exports)

**Tests**: Unit tests (GR-040). No E2E — no UI/API surface. No `apps/api` or `apps/web` tasks.

**Organization**: Tasks extend the same `packages/design-extractor` package. Library-only scope.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel
- **[Story]**: User story label (`[US1]`–`[US5]` per spec.md)

---

## Phase 1: Color Types & Paint Mapper (Priority: P1) 🎯

**Goal**: Color types defined; Figma SOLID paint mapping and normalization unit-tested

**Independent Test**: Mapper unit tests pass for fixture paint JSON

**Requirements**: FR-003, FR-004, FR-007, FR-012

**Plan reference**: Phase 1 — Color Types & Paint Mapper

**Blocking prerequisite**: US-010/US-011 exports available (`DesignHierarchy`, error codes)

- [x] T001 [P] [US4] Create `packages/design-extractor/src/types/color.types.ts` — define `ColorValue` (hex, rgba, opacity), `ColorEntry` (nodeId, name, parentNodeId, usage, color, paintIndex?, paintType), `ContrastPair` (pairId, textNodeId, foregroundNodeId, backgroundNodeId, foregroundColor, backgroundColor, pairType), `ColorDataset` (fileId, rootNodeId, hierarchyRootNodeId, entries, contrastPairs, extractedAt) (FR-003, FR-004, FR-007)
- [x] T002 [P] [US4] Create `packages/design-extractor/src/types/color-extraction.types.ts` — define `ColorExtractionInput` (includes `hierarchy: DesignHierarchy`), `ColorExtractionResult` discriminated union (FR-001, FR-012)
- [x] T003 [US1] **Paint spike**: Inspect Figma node JSON for `fills`, `strokes`, `backgroundColor` shapes in connector responses or Figma API docs; document field mapping in mapper file comment (OQ-05, OQ-08)
- [x] T004 [P] [US1] Extend `packages/design-extractor/src/types/figma-node.types.ts` — add `FigmaColor` (`r`, `g`, `b`, `a`), `FigmaPaint` (`type`, `color?`, `visible?`, `opacity?`), optional `fills`, `strokes`, `backgroundColor` on `FigmaNodeDocument` (FR-002)
- [x] T005 [US1] Create `packages/design-extractor/src/mappers/figma-paint.mapper.ts` with `normalizeFigmaColor(color): ColorValue` — map 0–1 channels to hex `#RRGGBB` / `#RRGGBBAA` and rgba (A-004)
- [x] T006 [US1] Implement `mapFigmaSolidPaint(node, paint, usage, paintIndex): ColorEntry | ExtractionError` in `figma-paint.mapper.ts` — skip zero-alpha paints (OQ-07); fail if SOLID paint present but `color` entirely missing (OQ-08) (FR-003, FR-010)
- [x] T007 [P] [US1] Create `packages/design-extractor/test/figma-paint.mapper.spec.ts` — test full SOLID mapping, rgba→hex edge cases, zero-alpha skip, missing color error (FR-016)

**Checkpoint**: Mapper tests green

---

## Phase 2: Contrast Pair Resolver (Priority: P1) 🎯

**Goal**: TEXT-on-ancestor-background pairs resolvable from entries + subtree

**Independent Test**: Resolver unit tests produce expected ContrastPair for text-on-background fixture

**Requirements**: FR-005

**Plan reference**: Phase 2 — Contrast Pair Resolver

- [x] T008 [US2] Create `packages/design-extractor/src/resolvers/contrast-pair.resolver.ts` with `resolveContrastPairs(entries, rootDocument): ContrastPair[]` — walk ancestors for solid background; skip gradient/image (OQ-05, A-003) (FR-005)
- [x] T009 [US2] Implement pair ID generation and `pairType: 'text-on-background'` on each pair (FR-005)
- [x] T010 [P] [US2] Create `packages/design-extractor/test/contrast-pair.resolver.spec.ts` — text on FRAME background, no background ancestor, gradient background skip (FR-016)

**Checkpoint**: Resolver tests green

---

## Phase 3: Color Extractor Core (Priority: P1) 🎯

**Goal**: `extractColors()` returns dataset or structured error

**Independent Test**: Call extractor with multi-color fixture → correct entry count, usage types, and contrast pairs

**Requirements**: FR-001, FR-002, FR-006, FR-008, FR-009, FR-011

**Plan reference**: Phase 3 — Color Extractor Core

- [x] T011 [US1] Create `packages/design-extractor/src/extractors/color.extractor.ts` with exported `extractColors(input: ColorExtractionInput): ColorExtractionResult` (FR-008)
- [x] T012 [US1] Implement subtree traversal in `color.extractor.ts` — collect fills (usage `fill` or `text` for TEXT nodes), strokes (`stroke`), FRAME `backgroundColor` (`background`) (FR-002)
- [x] T013 [US1] Wire mapper for each SOLID paint; attach parentNodeId from Figma tree (FR-003)
- [x] T014 [US2] Invoke `resolveContrastPairs()` after entry collection; attach to dataset (FR-005)
- [x] T015 [US3] Implement empty dataset success path — zero extractable solid colors → `{ success: true, dataset: { entries: [], contrastPairs: [] } }` (FR-006)
- [x] T016 [US5] Implement input validation — null subtree → structured error; reuse error code pattern from US-010/US-011 (FR-009, FR-011)
- [x] T017 [US5] Validate `input.hierarchy.rootNodeId` matches `input.rootNodeId` — fail on mismatch with `EXTRACTION_ROOT_NOT_FOUND` (FR-012)
- [x] T018 [US1] Update `packages/design-extractor/src/index.ts` — export `extractColors`, color types, mapper, resolver helpers (FR-007, FR-008)

**Checkpoint**: Extractor returns color dataset for manual fixture run

---

## Phase 4: Unit Tests & Fixtures (Priority: P1) 🎯

**Goal**: Full unit test coverage for color extraction

**Independent Test**: `npm run test -w @ux-validator/design-extractor` passes including color specs; ≥80% coverage on color module

**Requirements**: FR-016, FR-017, SC-001, SC-002, SC-003, SC-004

**Plan reference**: Phase 4 — Unit Tests & Fixtures (partial; integration in Phase 5)

- [x] T019 [P] [US1] Create `packages/design-extractor/test/fixtures/multi-color-elements.json` — FRAME with backgroundColor, RECTANGLE with fill+stroke, TEXT with fill color (FR-017)
- [x] T020 [P] [US2] Create `packages/design-extractor/test/fixtures/text-on-background.json` — TEXT on colored FRAME for contrast pair (FR-017)
- [x] T021 [P] [US3] Create `packages/design-extractor/test/fixtures/no-solid-colors.json` — wireframe with no extractable colors (FR-017)
- [x] T022 [P] [US5] Create `packages/design-extractor/test/fixtures/solid-paint-missing-color.json` — SOLID paint without color object (FR-017)
- [x] T023 [US1] Create `packages/design-extractor/test/color.extractor.spec.ts` — multi-color fixture: verify fill, stroke, text, background entries (US-012 AC1; SC-001)
- [x] T024 [US2] Add contrast pair test in `color.extractor.spec.ts` — text-on-background fixture produces pair with foreground/background colors (US-012 AC2; SC-002)
- [x] T025 [US3] Add empty dataset test — success with empty entries and contrastPairs (SC-003)
- [x] T026 [US5] Add error path tests — null input, malformed paint, hierarchy root mismatch (FR-009, FR-010)
- [x] T027 [US4] Add cross-story test — run `extractHierarchy()` then `extractColors()` on same fixture; verify hierarchy rootNodeId in dataset metadata (FR-012, SC-006)
- [x] T028 [US1] Verify unit test line coverage ≥80% on `src/extractors/color.extractor.ts`, `src/mappers/figma-paint.mapper.ts`, and `src/resolvers/contrast-pair.resolver.ts` (GR-040; SC-004)

**Checkpoint**: All color unit tests green

---

## Phase 5: Integration Contract & Composer (Priority: P1) 🎯

**Goal**: US-035 contract extended; `extractDesign()` includes colors

**Independent Test**: Integration doc describes hierarchy → typography → color sequence; exports verified

**Requirements**: FR-013, FR-015, FR-018–FR-022, SC-005

**Plan reference**: Phase 4 — Integration & Composer

- [x] T029 [US4] Update `docs/architecture/design-extraction-integration.md` — add color extraction step after typography; document `ColorDataset` and `ContrastPair` handoff to US-020/US-023 (FR-013)
- [x] T030 [P] [US4] Add downstream boundary table to integration doc — US-020 color rules, US-023 accessibility, US-035 orchestrator, US-042 storage (FR-013)
- [x] T031 [P] [US5] Document explicit out-of-scope: hierarchy (US-010), typography (US-011), rules (US-020/US-023), worker (US-035), apps/api, apps/web (FR-018–FR-022)
- [x] T032 [US4] Extend `packages/design-extractor/src/extractors/design.extractor.ts` — chain `extractColors()` after typography in `extractDesign()`; extend `DesignExtractionResult` with `colors: ColorDataset` (FR-015)
- [x] T033 [US4] Run full monorepo build and test including color module — no circular imports (GR-004)
- [x] T034 [US1] Add US-012 acceptance matrix note to integration doc — SC-001, SC-002, SC-003 verification criteria (SC-005)

**Checkpoint**: Integration doc updated; build green

---

## Dependencies & Execution Order

```text
US-010 + US-011 (exports) ──► Phase 1 (T001–T007) ──► Phase 2 (T008–T010) ──► Phase 3 (T011–T018) ──► Phase 4 (T019–T028) ──► Phase 5 (T029–T034)
```

**Cross-story sequencing**: US-012 implementation requires US-010 and US-011 complete — **CONFIRMED**.

**Parallel opportunities**: T001–T002, T004–T005, T019–T022, T029–T031.

---

## Implementation Strategy

1. **Confirm US-010/US-011 green** — package foundation (already complete).
2. **US-012 Phase 1–2** — types, mapper, contrast resolver.
3. **US-012 Phase 3–4** — extractor core and unit tests.
4. **US-012 Phase 5** — integration doc and `extractDesign()` extension.

---

## Definition of Done

- [x] US-012 AC1–AC2 satisfied via unit tests
- [x] FR-001–FR-022 addressed
- [x] Color types exported alongside hierarchy and typography types from `@ux-validator/design-extractor`
- [x] No duplicate hierarchy model in color module (FR-012)
- [x] Unit tests pass ≥80% coverage on color module (GR-040)
- [x] Integration contract extended for US-035
- [x] No changes to `apps/api` or `apps/web`
- [x] US-010/US-011 dependency satisfied

---

## Evidence Reviewed

- `specs/design-color-extraction/spec.md`
- `specs/design-color-extraction/plan.md`
- `specs/design-hierarchy-extraction/` (US-010)
- `specs/design-typography-extraction/` (US-011)
- `.specify/memory/constitution.md`
- `docs/architecture/design-extraction-integration.md`
- `packages/design-extractor/` (implemented baseline)

---

## Open Questions / Discovery Tasks

| ID | Task | Owner |
|----|------|-------|
| OQ-05 | T003, T008 — gradient handling | Implementer |
| OQ-06 | T008 — pair scope | Implementer |
| OQ-07 | T006 — zero-alpha skip | Implementer |
| OQ-08 | T006, T026 — malformed SOLID policy | Implementer |

---

## Task Traceability Matrix

| Task / Phase | Source Requirement | Plan Reference |
|--------------|-------------------|----------------|
| Phase 1 T001–T007 | FR-003, FR-004, FR-012 | Phase 1 |
| Phase 2 T008–T010 | FR-005 | Phase 2 |
| Phase 3 T011–T018 | FR-001, FR-002, FR-006–FR-011 | Phase 3 |
| Phase 4 T019–T028 | FR-016, FR-017, SC-001–SC-004 | Phase 4 |
| Phase 5 T029–T034 | FR-013, FR-015, FR-018–FR-022 | Phase 5 |

## Cross-Story Task Dependencies

| US-012 Task | Requires |
|-------------|----------|
| T001–T002 | US-010 hierarchy types exported |
| T011–T018 | US-011 index export pattern |
| T027 | US-010 hierarchy extractor tests as reference |
| T029 | US-011 integration doc extension (T023–T025) |
| T032 | US-011 `extractDesign()` composer (T026) |
