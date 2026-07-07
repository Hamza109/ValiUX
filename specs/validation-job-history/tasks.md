# Tasks: View Past Validation Jobs

**Input**: `/specs/validation-job-history/` | **Branch**: `037-validation-job-history` | **Date**: July 6, 2026

## Phase 1: API Extension (Priority: P1) BLOCKING

- [ ] T001 [P] Add `reportId?: string` to `ValidationJobSummary` in `packages/shared-types/src/validation.ts` (FR-002)
- [ ] T002 Modify `ValidationJobRepository.findByUserId` — load `report` relation (FR-002)
- [ ] T003 Modify `ValidationService.listForUser` — map `reportId` when `status === 'completed'` (FR-002)
- [ ] T004 Integration test `apps/api/test/integration/validation-list-report-id.spec.ts` — completed job includes reportId (GR-040)

## Phase 2: Web Service & Hook (Priority: P1)

- [ ] T005 Implement `listValidationJobs` in `apps/web/services/validation.service.ts` (FR-001)
- [ ] T006 Create `apps/web/hooks/useValidationJobs.ts` with pagination (FR-008, FR-009)
- [ ] T007 Unit test `apps/web/tests/unit/useValidationJobs.test.tsx` (GR-040)

## Phase 3: History UI (Priority: P1) 🎯

- [ ] T008 [P] Create `apps/web/components/validations/ValidationJobList.tsx` — status badge, figmaUrl, createdAt (FR-005)
- [ ] T009 [P] Create `apps/web/components/validations/ValidationHistoryEmpty.tsx` — GR-013 empty state (FR-007)
- [ ] T010 Create `apps/web/app/(protected)/validations/page.tsx` — compose list, loading, empty (FR-004)
- [ ] T011 Wire row actions: completed → `/reports/{reportId}`; failed/running → `/validations/{id}` (FR-006)
- [ ] T012 Add pagination controls (FR-009)
- [ ] T013 Add nav link to history in protected layout (PROPOSED)
- [ ] T014 Unit test `apps/web/tests/unit/validation-job-list.test.tsx` (GR-040)

## Phase 4: Polish (Priority: P2)

- [ ] T015 Responsive table/card layout (FR-011)
- [ ] T016 axe accessibility pass on history page (FR-010)

**Checkpoint**: US-037 AC1–AC3 satisfied
