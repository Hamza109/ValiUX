# Feature Specification: Monitor Validation Job Progress

**Feature Branch**: `036-validation-job-progress`

**Created**: July 6, 2026

**Status**: Approved

**Input**: US-036 — As a UX Designer, I want to see validation progress while my job is running, so that I know the system is working and when results will be ready.

**Stakeholder Decisions** (July 6, 2026):

- **US-035 boundary**: Poll API (`GET /validations/{jobId}`) is **LARGELY COMPLETE** — US-036 delivers web UI, polling UX, and post-submit navigation only; no new pipeline stages.
- **US-044 coordination**: Failed-job UI consumes `error.code` + `error.message` from poll response; US-044 may add richer catalog and logging — US-036 MUST NOT block on US-044 but MUST render API error fields as-is (GR-012).
- **Report link**: Completed jobs link to `/reports/{reportId}` even though US-038 report UI is stub — satisfies BRD §6 step 10 navigation intent.
- **Polling model**: TanStack Query `refetchInterval` while `queued` or `running` (A-03); **PROPOSED** 2s interval, stop on terminal states.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — View Live Pipeline Progress (Priority: P1)

An authenticated UX Designer navigates to a validation job page while the job is `queued` or `running`. The page shows the current pipeline stage, a progress indication, and loading state so the user knows validation is active.

**Why this priority**: Core US-036 AC1; satisfies GR-011 loading states during the ~30s validation window (BRD §6 steps 5–9; A-03).

**Independent Test**: Submit a validation, land on `/validations/{jobId}`, observe stage label and percent progress updating until `running` completes (mock or integration).

**Acceptance Scenarios**:

1. **Given** a validation job is `queued` or `running`, **When** I view `/validations/{jobId}`, **Then** I see the current pipeline stage and progress indication (US-036 AC1; GR-011).
2. **Given** the job is `running`, **When** the poll API returns `progress.stage` and `percentComplete`, **Then** the UI reflects both values from `ValidationService.mapJobToDetail` (CONFIRMED — `apps/api/src/modules/validation/validation.service.ts`).
3. **Given** I am on the job page, **When** the job is non-terminal, **Then** the client polls `GET /validations/{jobId}` automatically without manual refresh (A-03; ADR-001).
4. **Given** the job page is loading the first poll, **When** data is not yet available, **Then** I see an accessible loading state (GR-011, GR-014).

---

### User Story 2 — Navigate to Report on Success (Priority: P1)

When a validation job completes successfully, the job page shows completed status and a clear link to the validation report.

**Why this priority**: US-036 AC2; BRD §6 step 10 — user proceeds to report after validation.

**Independent Test**: Complete a job (mock poll returning `status: completed` + `reportId`), verify completed banner and link to `/reports/{reportId}`.

**Acceptance Scenarios**:

1. **Given** a validation job completes successfully, **When** I view the job status, **Then** I see completed status with a link to the report (US-036 AC2; BRD §6 step 10).
2. **Given** poll returns `reportId`, **When** I click the report link, **Then** I navigate to `/reports/{reportId}` (CONFIRMED route exists — stub page acceptable until US-038).
3. **Given** the job reaches `completed`, **When** polling detects terminal state, **Then** automatic polling stops (performance; GR-050).

---

### User Story 3 — View Meaningful Failure State (Priority: P1)

When a validation job fails, the job page shows failed status with a human-readable error message from the API.

**Why this priority**: US-036 AC3; GR-012 error states; BRD §7.2, §8 Reliability.

**Independent Test**: Fail a job at `figma_fetch` (mock `FIGMA_AUTH_FAILED`), verify failed UI shows message from poll `error.message`.

**Acceptance Scenarios**:

1. **Given** a validation job fails, **When** I view the job status, **Then** I see failed status with a meaningful error message (US-036 AC3; GR-012).
2. **Given** poll returns `error: { code, message }`, **When** the job page renders, **Then** it displays `message` and optionally maps `code` to recovery guidance when a catalog entry exists (US-044 coordination — fallback to API message).
3. **Given** the job reaches `failed`, **When** polling detects terminal state, **Then** automatic polling stops.

---

### User Story 4 — Navigate from Dashboard After Submit (Priority: P1)

After submitting a validation from the dashboard, the user is guided to the job progress page instead of only seeing an inline success toast.

**Why this priority**: Closes gap where dashboard shows queued message but does not navigate (CONFIRMED — `DashboardHome.tsx` success without navigation).

**Independent Test**: Submit frame URL on dashboard; verify redirect or prominent link to `/validations/{jobId}`.

**Acceptance Scenarios**:

1. **Given** I submit a valid frame URL on the dashboard, **When** job creation succeeds, **Then** I am navigated to `/validations/{jobId}` or offered an immediate primary action to view progress (US-036 journey completion).
2. **Given** job creation succeeds, **When** navigation occurs, **Then** the job page begins polling automatically (US1).

---

### Edge Cases

- **Unknown or missing jobId**: Invalid UUID or non-owned job → 403/404 handling via existing `isForbiddenError` and not-found patterns (GR-031).
- **Stale `running` job**: Job stuck in `running` with no updates — UI continues polling; recovery is OQ-035-02 (US-035 out of scope); show last known stage.
- **Network poll failure**: Transient API errors show retry-friendly message; TanStack Query retry policy for poll errors (GR-012).
- **Tab backgrounded**: Polling continues while page mounted; acceptable for MVP.
- **Completed without `reportId`**: Show completed state with warning to contact support — should not occur if worker persists report (CONFIRMED US-035).
- **Responsive layouts**: Progress UI readable on mobile, tablet, desktop (GR-010).
- **Reduced motion**: Progress animation respects `prefers-reduced-motion` (GR-014).

## Requirements *(mandatory)*

### Functional Requirements

**API consumption (CONFIRMED — minimal changes)**

- **FR-001**: System MUST implement `getValidationJob(jobId)` in `apps/web/services/validation.service.ts` returning typed `ValidationJobDetail` via `unwrap` — replacing current `Promise<void>` stub (CONFIRMED gap).
- **FR-002**: System MUST NOT modify poll response shape — consume existing `GET /validations/{jobId}` contract (`api-contract.md`; US-035 FR-021–FR-022).
- **FR-003**: System MUST enforce job ownership via existing API guards — unauthorized users see access denied (GR-031; CONFIRMED).

**Polling hook**

- **FR-004**: `useValidationJob` MUST poll while `status` is `queued` or `running` using TanStack Query `refetchInterval` (A-03; GR-001).
- **FR-005**: `useValidationJob` MUST stop polling when `status` is `completed` or `failed` (`refetchInterval: false`).
- **FR-006**: `useValidationJob` MUST use query key `['validation', 'job', jobId]` and disable query when `jobId` is empty (CONFIRMED pattern).

**Progress UI**

- **FR-007**: Job page MUST replace `ProtectedPlaceholder` "Coming soon" with progress UI at `apps/web/app/(protected)/validations/[jobId]/page.tsx` (CONFIRMED stub).
- **FR-008**: Progress UI MUST display human-readable stage label mapped from `progress.stage` pipeline constants (`PIPELINE_STAGE_NAMES` — eight stages per `validation-pipeline-integration.md`).
- **FR-009**: Progress UI MUST display `progress.percentComplete` as visual progress (bar or step indicator) while `running` (GR-011).
- **FR-010**: Progress UI MUST show distinct visual states for `queued`, `running`, `completed`, and `failed` (GR-011, GR-012).
- **FR-011**: Completed state MUST render link to `/reports/{reportId}` when `reportId` present (US-036 AC2).
- **FR-012**: Failed state MUST render `error.message` from poll response; MAY supplement with code-based guidance from shared catalog when available (GR-012; US-044 coordination).

**Dashboard navigation**

- **FR-013**: Dashboard submit success flow MUST navigate user to `/validations/{jobId}` after successful `createValidation` (CONFIRMED gap in `DashboardHome.tsx`).
- **FR-014**: Dashboard MUST retain existing error handling on submit — navigation only on success (GR-012).

**Accessibility & responsive**

- **FR-015**: Progress bar MUST expose `role="progressbar"`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax` (GR-014).
- **FR-016**: Stage list or current stage MUST be announced to screen readers on change (`aria-live="polite"`) (GR-014).
- **FR-017**: Layout MUST be responsive across breakpoints (GR-010).

### Non-Functional Requirements

- **NFR-001**: First meaningful progress UI SHOULD appear within 5s of navigation (GR-050).
- **NFR-002**: Poll interval PROPOSED 2000ms — balance freshness vs API load (GR-051).
- **NFR-003**: Business logic MUST reside in hooks/services — not inline in page component beyond presentation (GR-001).

### Key Entities

- **ValidationJobDetail** (CONFIRMED — `packages/shared-types/src/validation.ts`): `jobId`, `status`, optional `progress`, `reportId`, `error`, timestamps.
- **ValidationJobProgress** (CONFIRMED): `stage`, `percentComplete`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of authenticated users who submit a validation can reach a live progress page within one click (FR-013).
- **SC-002**: While job is `running`, UI reflects API `progress.stage` within one poll interval (≤ 2s PROPOSED) of server update (FR-004, FR-009).
- **SC-003**: 100% of completed jobs display a report link when `reportId` is returned (FR-011).
- **SC-004**: 100% of failed jobs display non-empty `error.message` from API (FR-012; GR-012).
- **SC-005**: Progress page passes axe WCAG AA scan on primary states (queued, running, completed, failed) (GR-014).

## Codebase Fit Analysis

| Area | Status | Evidence | US-036 Action |
|------|--------|----------|---------------|
| Poll API `GET /validations/{jobId}` | **CONFIRMED COMPLETE** | `validation.service.ts` `mapJobToDetail`, integration tests | Consume only |
| `stage-progress.util.ts` | **CONFIRMED COMPLETE** | `apps/api/.../stage-progress.util.ts` | Display `percentComplete` |
| Eight pipeline stages | **CONFIRMED COMPLETE** | `pipeline-stage.constants.ts`, worker orchestrator | Map to labels |
| `ValidationJobDetail` types | **CONFIRMED COMPLETE** | `packages/shared-types/src/validation.ts` | Use in web service |
| Job page UI | **NOT COMPLETE** | `validations/[jobId]/page.tsx` — "Coming soon" | Replace |
| `getValidationJob` web service | **NOT COMPLETE** | Returns `Promise<void>` | Implement |
| `useValidationJob` polling | **NOT COMPLETE** | No `refetchInterval` | Add |
| Dashboard post-submit nav | **NOT COMPLETE** | Success message only | Navigate to job |
| Report page | **STUB** | `reports/[reportId]/page.tsx` — US-038 | Link only |

## Assumptions

- **A-036-01**: US-035 worker and poll API remain stable; no API contract changes required (CONFIRMED — async-validation-job validation-report).
- **A-036-02**: 2s poll interval is acceptable for MVP load (PROPOSED).
- **A-036-03**: Human-readable stage labels are client-side mapping — API continues returning machine stage names (PROPOSED).
- **A-036-04**: US-038 report UI stub is acceptable destination for report link (CONFIRMED — navigation intent only).

## Dependencies

| Dependency | Status | Notes |
|------------|--------|-------|
| US-035 | **LARGELY COMPLETE** | Worker pipeline, poll API |
| US-008 | **COMPLETE** | Job creation, `pollUrl` |
| US-044 | **Optional enhancement** | Richer error catalog; US-036 uses API messages |

## Out of Scope

- API or worker pipeline changes (US-035)
- Validation history list enhancements (US-037)
- Interactive report content (US-038)
- WebSocket / SSE real-time push (ADR-001 alternative)
- Stale `running` job recovery (OQ-035-02)
- Ephemeral design storage (US-042)

## Open Questions

| ID | Question | Default if unresolved |
|----|----------|----------------------|
| OQ-036-01 | Auto-redirect vs primary CTA link after dashboard submit? | **PROPOSED**: auto-redirect to job page |
| OQ-036-02 | Show all eight stages as stepper vs current-stage-only? | **PROPOSED**: stepper with current highlight |

## Evidence & Traceability

| FR | Source |
|----|--------|
| FR-001–FR-003 | `api-contract.md` GET validations; US-035 spec |
| FR-004–FR-006 | A-03; ADR-001 |
| FR-007–FR-012 | US-036 AC1–AC3; GR-011, GR-012 |
| FR-013–FR-014 | Dashboard gap analysis; BRD §6 |
| FR-015–FR-017 | GR-010, GR-014 |
| SC-001–SC-005 | US-036 acceptance criteria |
