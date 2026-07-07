# Tasks: Monitor Validation Job Progress

**Input**: Design documents from `/specs/validation-job-progress/`

**Prerequisites**: `plan.md`, `spec.md`, **US-035 COMPLETE** (poll API), **US-008 COMPLETE** (job creation)

**Tests**: Unit tests (GR-040); E2E submit-to-progress journey (GR-042)

**Organization**: Tasks grouped by user story from `spec.md`. Branch `036-validation-job-progress`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup — Shared Utilities (Priority: P1)

**Goal**: Stage labels and optional error hints

**Requirements**: FR-008, FR-012

- [ ] T001 [P] Create `apps/web/lib/validation-stage-labels.ts` — export `getStageLabel(stage: string): string` for all eight `PIPELINE_STAGE_NAMES` (FR-008; plan stage table)
- [ ] T002 [P] Create `apps/web/lib/validation-job-messages.ts` — export `getJobErrorHint(code: string): string | undefined` for worker error codes (`FIGMA_AUTH_FAILED`, `FIGMA_FILE_NOT_FOUND`, etc.) with fallback undefined (FR-012; US-044 coordination)
- [ ] T003 [P] Unit test `apps/web/tests/unit/validation-stage-labels.test.ts` — all stages return non-empty labels (GR-040)

**Checkpoint**: Label and hint utilities ready

---

## Phase 2: Foundational — Service & Hook (Priority: P1) BLOCKING

**Goal**: Typed API client and polling hook

**Requirements**: FR-001, FR-004, FR-005, FR-006

**⚠️ CRITICAL**: Blocks all UI work

- [ ] T004 Modify `apps/web/services/validation.service.ts` — `getValidationJob(jobId)` returns `Promise<ValidationJobDetail>` via `unwrap(api.get(...))` (FR-001)
- [ ] T005 Unit test `apps/web/tests/unit/validation.service.job.test.ts` — mock axios; assert typed response shape (GR-040)
- [ ] T006 Modify `apps/web/hooks/useValidationJob.ts` — import `ValidationJobDetail`; add `refetchInterval` callback stopping on `completed`/`failed`; export `data`, `isFetching` (FR-004, FR-005, FR-006)
- [ ] T007 Unit test `apps/web/tests/unit/useValidationJob.test.tsx` — mock service; assert refetchInterval active for `running`, false for `completed` (GR-040)

**Checkpoint**: Hook returns live job detail with polling

---

## Phase 3: User Story 1 — Live Pipeline Progress (Priority: P1) 🎯

**Goal**: Progress UI for queued and running states

**Independent Test**: Render job page with mocked `running` job; see stage label and percent bar

**Requirements**: FR-007, FR-008, FR-009, FR-010, FR-015, FR-016, FR-017

- [ ] T008 [P] [US1] Create `apps/web/components/validations/ValidationJobStatusBadge.tsx` — badge variants for four statuses (FR-010)
- [ ] T009 [P] [US1] Create `apps/web/components/validations/ValidationStageStepper.tsx` — eight-step stepper highlighting `progress.stage`; responsive layout (FR-008, FR-017)
- [ ] T010 [US1] Create `apps/web/components/validations/ValidationJobProgress.tsx` — composes badge, stepper, `role="progressbar"` bar using `percentComplete`, `aria-live="polite"` for stage changes (FR-009, FR-015, FR-016)
- [ ] T011 [US1] Unit test `apps/web/tests/unit/validation-job-progress.test.tsx` — queued, running, loading states (GR-040)
- [ ] T012 [US1] Modify `apps/web/app/(protected)/validations/[jobId]/page.tsx` — render `ValidationJobProgress` when data loaded; keep 403/loading paths (FR-007)

**Checkpoint**: Job page shows live progress for running jobs

---

## Phase 4: User Story 2 — Report Link on Success (Priority: P1) 🎯

**Goal**: Completed state with report navigation

**Independent Test**: Mock completed job with `reportId`; verify link href `/reports/{reportId}`

**Requirements**: FR-011

- [ ] T013 [US2] Extend `ValidationJobProgress.tsx` — completed panel with `next/link` to `/reports/{reportId}` and completion timestamp (FR-011)
- [ ] T014 [US2] Unit test completed state in `validation-job-progress.test.tsx` — link present when `reportId` set (GR-040)

**Checkpoint**: Completed jobs link to report route

---

## Phase 5: User Story 3 — Failure State (Priority: P1) 🎯

**Goal**: Failed job error display

**Independent Test**: Mock failed job with `FIGMA_AUTH_FAILED`; see message and optional hint

**Requirements**: FR-012

- [ ] T015 [US3] Extend `ValidationJobProgress.tsx` — failed alert showing `error.message`; optional `getJobErrorHint(error.code)` (FR-012)
- [ ] T016 [US3] Unit test failed state — renders API message; hint when code known (GR-040)

**Checkpoint**: Failed jobs show meaningful errors

---

## Phase 6: User Story 4 — Dashboard Navigation (Priority: P1) 🎯

**Goal**: Post-submit navigation to job page

**Independent Test**: Submit on dashboard → URL is `/validations/{jobId}`

**Requirements**: FR-013, FR-014

- [ ] T017 [US4] Modify `apps/web/components/dashboard/DashboardHome.tsx` — `useRouter().push(`/validations/${result.jobId}`)` on successful create; preserve error paths (FR-013, FR-014)
- [ ] T018 [US4] Update `apps/web/tests/unit/figma-url-submit.test.tsx` — assert navigation called with jobId (GR-040)
- [ ] T019 [US4] E2E `apps/web/tests/e2e/validation-job-progress.spec.ts` — submit frame URL → land on job page → see progress or queued state (GR-042)
- [ ] T020 [US4] Extend `apps/web/tests/e2e/figma-url-submit.spec.ts` — verify redirect to job page after submit (GR-042)

**Checkpoint**: Full submit-to-progress journey works

---

## Phase 7: Polish & Cross-Cutting

**Requirements**: SC-005, GR-073

- [ ] T021 [P] Add `prefers-reduced-motion` guard on progress bar animation in `ValidationJobProgress.tsx` (GR-014)
- [ ] T022 [P] Verify mobile layout at 375px width in unit or E2E screenshot assertion (GR-010)
- [ ] T023 Run `npm run test -w @ux-validator/web` and `npm run lint -w @ux-validator/web` (GR-070, GR-071)

**Checkpoint**: Feature ready for PR

---

## Dependencies & Execution Order

```text
Phase 1 (T001–T003) ──► Phase 2 (T004–T007) BLOCKING
                              │
         ┌────────────────────┼────────────────────┐
         ▼                    ▼                    ▼
   Phase 3 US1          Phase 4 US2          Phase 5 US3
   (T008–T012)          (T013–T014)          (T015–T016)
         └────────────────────┼────────────────────┘
                              ▼
                        Phase 6 US4 (T017–T020)
                              ▼
                        Phase 7 Polish (T021–T023)
```

### Parallel Opportunities

- T001, T002, T003 in parallel
- T008, T009 in parallel
- US2 and US3 can proceed after US1 component exists

---

## Implementation Strategy

### MVP Delivery

1. Complete Phase 2 (service + hook) — unblocks all UI
2. Complete Phase 3 (running progress) — core AC1
3. Add Phases 4–6 for AC2, AC3, navigation
4. Polish and E2E

### Task Summary

| Phase | Tasks | Story |
|-------|-------|-------|
| 1 Setup | T001–T003 | — |
| 2 Foundation | T004–T007 | — |
| 3 US1 Progress | T008–T012 | US1 |
| 4 US2 Completed | T013–T014 | US2 |
| 5 US3 Failed | T015–T016 | US3 |
| 6 US4 Navigation | T017–T020 | US4 |
| 7 Polish | T021–T023 | — |

**Total**: 23 tasks (T001–T023)
