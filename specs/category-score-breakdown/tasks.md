# Tasks: View Category Score Breakdown in Report

**Input**: `/specs/category-score-breakdown/` | **Branch**: `045-category-score-breakdown` | **Date**: July 6, 2026

**Prerequisites**: US-038 report page **REQUIRED** (Phase 4 complete)

## Phase 1: Mapping Utility (Priority: P1) BLOCKING

- [ ] T001 Create `apps/web/lib/score-category-mapping.ts` — `mapScoreTypeToFindingCategories` (FR-006)
- [ ] T002 Unit test `apps/web/tests/unit/score-category-mapping.test.ts` — all six types (GR-040, NFR-002)

## Phase 2: Filter Hook (Priority: P1)

- [ ] T003 Create `apps/web/hooks/useReportCategoryFilter.ts` — active filter state, clear (FR-007)
- [ ] T004 Unit test filter hook (GR-040)

## Phase 3: Breakdown UI (Priority: P1) 🎯

- [ ] T005 [US1] Create `apps/web/components/reports/ReportScoreBreakdown.tsx` — six scores, visual bars (FR-001–FR-004)
- [ ] T006 [US1] Add sr-only data table for chart values (FR-012)
- [ ] T007 [US2] Wire category click → `setFilter` + scroll to findings (FR-005, FR-008)
- [ ] T008 [US2] Modify `ReportFindingsSection.tsx` — accept `categoryFilter?: string[]` (FR-005)
- [ ] T009 [US2] Empty filtered state message (GR-013 PROPOSED)
- [ ] T010 Integrate breakdown into `ReportPage.tsx` above findings (FR-009)
- [ ] T011 Unit test `apps/web/tests/unit/report-score-breakdown.test.tsx` (GR-040)

## Phase 4: Accessibility (Priority: P1)

- [ ] T012 Keyboard activation on score chips — `aria-pressed` (FR-011)
- [ ] T013 axe pass on breakdown + filtered view (GR-014)

**Checkpoint**: US-045 AC1–AC2 satisfied
