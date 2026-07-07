# Tasks: Extract Typography Attributes

**Input**: Design documents from `/specs/design-typography-extraction/`

**Prerequisites**: `plan.md`, `spec.md`, **US-010 COMPLETE** (minimum: `packages/design-extractor` with hierarchy types and `extractHierarchy()` exported — US-010 T015)

**Tests**: Unit tests (GR-040). No E2E — no UI/API surface.

**Organization**: Tasks sequenced **after US-010**. Typography extends the same package.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel
- **[Story]**: User story label (`[US1]`–`[US4]` per spec.md)

---

## Phase 1: Typography Types & Style Mapper (Priority: P1) 🎯

**Goal**: Typography types defined; Figma TEXT style mapping unit-tested

**Independent Test**: Mapper unit tests pass for fixture TEXT node JSON

**Requirements**: FR-003, FR-004, FR-007, FR-012

**Plan reference**: Phase 1 — Typography Types & Style Mapper

**Blocking prerequisite**: US-010 T004, T015 complete (`DesignHierarchy` types exported)

- [x] T001 [P] [US3] Create `packages/design-extractor/src/types/typography.types.ts` — define `TypographyEntry` (nodeId, name, parentNodeId, fontFamily, fontSize, fontWeight, lineHeight, letterSpacing, textAlignHorizontal, textAlignVertical, textDecoration, textCase, characters?) and `TypographyDataset` (fileId, rootNodeId, hierarchyRootNodeId, entries, extractedAt) (FR-003, FR-004, FR-007)
- [x] T002 [P] [US3] Create `packages/design-extractor/src/types/typography-extraction.types.ts` — define `TypographyExtractionInput` (includes `hierarchy: DesignHierarchy` from US-010), `TypographyExtractionResult` discriminated union (FR-001, FR-012)
- [x] T003 [US1] **Style spike**: Inspect Figma TEXT node JSON shape in connector fixtures or Figma API docs; document field mapping in mapper file comment (OQ-03, OQ-04)
- [x] T004 [US1] Create `packages/design-extractor/src/mappers/figma-text-style.mapper.ts` with `mapFigmaTextNodeToEntry(node, parentNodeId): TypographyEntry | ExtractionError` — map fontFamily, fontSize, fontWeight, lineHeight (normalize px vs percent), letterSpacing, alignment, decoration, case; optional characters (FR-003)
- [x] T005 [US1] Implement line height normalization in mapper — handle `lineHeightPx` and `lineHeightPercentFontSize` (PROPOSED)
- [x] T006 [P] [US1] Create `packages/design-extractor/test/figma-text-style.mapper.spec.ts` — test full style mapping, partial style (OQ-03 policy: fail if fontFamily AND fontSize absent), line height variants (FR-015)

**Checkpoint**: Mapper tests green

---

## Phase 2: Typography Extractor Core (Priority: P1) 🎯

**Goal**: `extractTypography()` returns dataset or structured error

**Independent Test**: Call extractor with multi-text fixture → correct entry count and fields

**Requirements**: FR-001, FR-002, FR-005, FR-006, FR-008, FR-009, FR-011

**Plan reference**: Phase 2 — Typography Extractor

- [x] T007 [US1] Create `packages/design-extractor/src/extractors/typography.extractor.ts` with exported `extractTypography(input: TypographyExtractionInput): TypographyExtractionResult` (FR-008)
- [x] T008 [US1] Implement subtree traversal in `typography.extractor.ts` — collect all nodes where `type === 'TEXT'` (FR-002)
- [x] T009 [US1] Wire mapper for each TEXT node; attach parentNodeId from Figma tree (FR-005)
- [x] T010 [US2] Implement empty dataset success path — zero TEXT nodes → `{ success: true, dataset: { entries: [] } }` (US-011 AC2; FR-006)
- [x] T011 [US4] Implement input validation — null subtree → structured error; reuse error code pattern from US-010 (FR-009, FR-011)
- [x] T012 [US4] Implement malformed TEXT node handling per OQ-03 — fail entry mapping if both fontFamily and fontSize absent (FR-010)
- [x] T013 [US3] Validate `input.hierarchy.rootNodeId` matches `input.rootNodeId` — warn or fail on mismatch (PROPOSED integrity check) (FR-012)
- [x] T014 [US1] Update `packages/design-extractor/src/index.ts` — export `extractTypography`, typography types, mapper (FR-007, FR-008)

**Checkpoint**: Extractor returns typography dataset for manual fixture run

---

## Phase 3: Unit Tests & Fixtures (Priority: P1) 🎯

**Goal**: Full unit test coverage for typography extraction

**Independent Test**: `npm run test -w @ux-validator/design-extractor` passes including typography specs; ≥80% coverage on typography module

**Requirements**: FR-015, FR-016, SC-001, SC-002, SC-003

**Plan reference**: Phase 3 — Unit Tests & Fixtures

- [x] T015 [P] [US1] Create `packages/design-extractor/test/fixtures/multi-text-styles.json` — frame with 3+ TEXT nodes, varied fonts/sizes/weights (FR-016)
- [x] T016 [P] [US2] Create `packages/design-extractor/test/fixtures/no-text-nodes.json` — frame with shapes only, zero TEXT (FR-016)
- [x] T017 [P] [US4] Create `packages/design-extractor/test/fixtures/text-missing-style.json` — TEXT node missing fontFamily and fontSize (FR-016)
- [x] T018 [US1] Create `packages/design-extractor/test/typography.extractor.spec.ts` — multi-text fixture: verify all AC1 fields captured (US-011 AC1; SC-001)
- [x] T019 [US2] Add empty dataset test in `typography.extractor.spec.ts` — success with entries.length === 0 (US-011 AC2; SC-002)
- [x] T020 [US4] Add error path tests — null input, malformed text node (FR-009, FR-010)
- [x] T021 [US3] Add cross-story test — run `extractHierarchy()` then `extractTypography()` on same fixture; verify hierarchy rootNodeId in dataset metadata (FR-012, SC-005)
- [x] T022 [US1] Verify unit test line coverage ≥80% on `src/extractors/typography.extractor.ts` and `src/mappers/` (GR-040)

**Checkpoint**: All typography unit tests green

---

## Phase 4: Integration Contract & Optional Composer (Priority: P1) 🎯

**Goal**: US-035 contract extended; optional combined extractor for pipeline convenience

**Independent Test**: Integration doc describes hierarchy → typography sequence; exports verified

**Requirements**: FR-013, FR-017–FR-020, SC-004

**Plan reference**: Phase 4 — Integration & Exports

- [x] T023 [US3] Update `docs/architecture/design-extraction-integration.md` — add typography extraction step after hierarchy; document `TypographyDataset` handoff to US-019 (FR-013)
- [x] T024 [P] [US3] Add downstream boundary table to integration doc — US-019 consumer, US-035 orchestrator, US-042 storage (FR-013, FR-014)
- [x] T025 [P] [US4] Document explicit out-of-scope: hierarchy (US-010), rules (US-019), worker (US-035) in integration doc (FR-017–FR-020)
- [x] T026 [P] [US3] **Optional**: Create `packages/design-extractor/src/extractors/design.extractor.ts` with `extractDesign(input)` composing `extractHierarchy` + `extractTypography` — convenience for US-035 (PROPOSED)
- [x] T027 [US3] Run full monorepo build and test including typography module — no circular imports with US-010 types (GR-004)
- [x] T028 [US1] Add US-011 acceptance matrix note to integration doc or spec cross-reference — SC-001, SC-002 verification criteria (SC-004)

**Checkpoint**: Integration doc updated; build green

---

## Dependencies & Execution Order

```text
US-010 (T015 exports) ──BLOCKS──► Phase 1 (T001–T006) ──► Phase 2 (T007–T014) ──► Phase 3 (T015–T022) ──► Phase 4 (T023–T028)
```

**Cross-story sequencing**: US-011 implementation MUST NOT begin until US-010 Phase 2 complete (hierarchy types + exports).

**Parallel opportunities**: T001–T002, T015–T017, T023–T025.

---

## Implementation Strategy

1. **Complete US-010 first** — hierarchy package foundation.
2. **US-011 Phase 1–2** — typography module in same package.
3. **US-011 Phase 3–4** — tests and integration doc extension.

Optional: implement US-010 and US-011 in single PR if lead-developer prefers atomic `design-extractor` delivery — tasks still track separately.

---

## Definition of Done

- [x] US-011 AC1–AC2 satisfied via unit tests
- [x] FR-001–FR-020 addressed
- [x] Typography types exported alongside hierarchy types from `@ux-validator/design-extractor`
- [x] No duplicate hierarchy model in typography module (FR-012)
- [x] Unit tests pass ≥80% coverage on typography module (GR-040)
- [x] Integration contract extended for US-035
- [x] US-010 dependency satisfied

---

## Evidence Reviewed

- `specs/design-typography-extraction/spec.md`
- `specs/design-typography-extraction/plan.md`
- `specs/design-hierarchy-extraction/spec.md` (US-010 dependency)
- `.specify/memory/constitution.md`
- `docs/architecture/implementation-guidelines.md`

---

## Open Questions / Discovery Tasks

| ID | Task | Owner |
|----|------|-------|
| OQ-03 | T004, T006, T012 — partial style policy | Implementer |
| OQ-04 | T004 — optional characters field | Implementer |

---

## Task Traceability Matrix

| Task / Phase | Source Requirement | Plan Reference |
|--------------|-------------------|----------------|
| Phase 1 T001–T006 | FR-003, FR-004, FR-012 | Phase 1 |
| Phase 2 T007–T014 | FR-001, FR-002, FR-005–FR-011 | Phase 2 |
| Phase 3 T015–T022 | FR-015, FR-016, SC-001–SC-003 | Phase 3 |
| Phase 4 T023–T028 | FR-013, FR-017–FR-020 | Phase 4 |

## Cross-Story Task Dependencies

| US-011 Task | Requires US-010 Task |
|-------------|---------------------|
| T001–T002 | T004 (hierarchy.types.ts) |
| T007–T014 | T015 (index exports) |
| T021 | T011, T020 (hierarchy extractor tests as reference) |
| T023 | T025 (integration doc created by US-010) |
