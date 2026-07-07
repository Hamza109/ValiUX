# Tasks: View Interactive UX Validation Report

**Input**: `/specs/interactive-ux-validation-report/` | **Branch**: `038-interactive-ux-validation-report` | **Date**: July 6, 2026

**Prerequisites**: US-033, US-034 API **COMPLETE**

## Phase 1: Service & Types (Priority: P1) BLOCKING

- [ ] T001 Modify `apps/web/services/report.service.ts` — `getReport` returns `Promise<ReportDetail>` via `unwrap` (FR-001)
- [ ] T002 Modify `apps/web/hooks/useReport.ts` — typed `data: ReportDetail | undefined` (FR-002)
- [ ] T003 Create `apps/web/tests/fixtures/report-detail.fixture.ts` (GR-040)
- [ ] T004 Unit test `apps/web/tests/unit/report.service.test.ts` (GR-040)

## Phase 2: Shared Components (Priority: P1)

- [ ] T005 [P] Create `apps/web/lib/report-labels.ts` — score type + severity labels (FR-006)
- [ ] T006 [P] Create `apps/web/components/reports/SeverityBadge.tsx` (FR-007)
- [ ] T007 [P] Create `apps/web/components/reports/ReportSection.tsx` — titled section wrapper (FR-012)

## Phase 3: Report Sections (Priority: P1) 🎯

- [ ] T008 [P] [US1] Create `ReportExecutiveSummary.tsx` (FR-004)
- [ ] T009 [P] [US1] Create `ReportScoresSection.tsx` — overall + five categories (FR-005, FR-006)
- [ ] T010 [US1] Create `ReportFindingsSection.tsx` — severity-ordered list (FR-007)
- [ ] T011 [P] [US1] Create `ReportStrengthsSection.tsx` + `ReportImprovementAreas.tsx` (FR-008)
- [ ] T012 [P] [US1] Create `ReportRecommendationsSection.tsx` (FR-008)
- [ ] T013 [P] [US1] Create `ReportComponentAnalysis.tsx` (FR-009)
- [ ] T014 [US1] Create `ReportValidationSummary.tsx` (FR-010)

## Phase 4: Page Integration (Priority: P1) 🎯

- [ ] T015 Create `apps/web/components/reports/ReportPage.tsx` — compose all sections (FR-012)
- [ ] T016 Modify `apps/web/app/(protected)/reports/[reportId]/page.tsx` — replace stub (FR-011)
- [ ] T017 Add loading skeleton and error states (FR-016)
- [ ] T018 Add back link to `/validations/{validationJobId}` (FR-013)
- [ ] T019 Unit test `apps/web/tests/unit/report-page.test.tsx` — all sections render (GR-040)

## Phase 5: Responsive & A11y (Priority: P1)

- [ ] T020 [US3] Responsive layout breakpoints in `ReportPage` (FR-015)
- [ ] T021 [US4] Heading hierarchy + landmark regions (FR-014)
- [ ] T022 [US4] axe scan fix pass (GR-014)

## Phase 6: E2E (Priority: P2)

- [ ] T023 Playwright `apps/web/tests/e2e/report-view.spec.ts` — navigate from completed job (GR-042)

**Checkpoint**: US-038 AC1–AC4 satisfied
