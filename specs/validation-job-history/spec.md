# Feature Specification: View Past Validation Jobs

**Feature Branch**: `037-validation-job-history`

**Created**: July 6, 2026

**Status**: Draft

**Input**: US-037 — As a Product Manager, I want to view my past validation jobs, so that I can return to previous reports without re-running validation.

**Stakeholder Decisions** (July 6, 2026):

- **US-035 boundary**: `GET /v1/validations` list endpoint is **CONFIRMED COMPLETE** in API — US-037 delivers web history UI and minor API enrichment only.
- **US-038 coordination**: Completed jobs navigate to `/reports/{reportId}` — report UI may be stub until US-038 ships; navigation intent satisfies AC2.
- **List gap**: `ValidationJobSummary` lacks `reportId` — US-037 MUST extend list response for completed jobs (PROPOSED minimal API change).

## User Scenarios & Testing _(mandatory)_

### User Story 1 — View Validation History List (Priority: P1)

An authenticated user opens a validation history page and sees their past jobs ordered by most recent first, with status, Figma URL, and creation date.

**Why this priority**: Core US-037 AC1; supports repeatable design review workflow (BRD §6).

**Independent Test**: Seed user with 3 jobs (completed, failed, running); open `/validations` or history route; assert list rows show status, figmaUrl, createdAt.

**Acceptance Scenarios**:

1. **Given** I have completed prior validations, **When** I view validation history, **Then** I see jobs with status, Figma URL, and creation date (US-037 AC1).
2. **Given** multiple jobs exist, **When** history loads, **Then** jobs are ordered newest first (PROPOSED — matches `findByUserId` `createdAt DESC`).
3. **Given** history page loads, **When** data is fetching, **Then** I see accessible loading state (GR-011, GR-014).

---

### User Story 2 — Open Report from Completed Job (Priority: P1)

From history, selecting a completed job navigates the user to the associated validation report.

**Why this priority**: US-037 AC2; avoids re-running validation.

**Independent Test**: Completed job with `reportId` in list response; click row or "View report" action; assert navigation to `/reports/{reportId}`.

**Acceptance Scenarios**:

1. **Given** I select a completed job, **When** I open it, **Then** I navigate to the associated report (US-037 AC2; BRD §6 step 10).
2. **Given** a failed job, **When** I select it, **Then** I navigate to `/validations/{jobId}` to see failure details (PROPOSED — not in backlog AC but improves history UX).
3. **Given** a running or queued job, **When** I select it, **Then** I navigate to `/validations/{jobId}` progress page (PROPOSED).

---

### User Story 3 — Empty History State (Priority: P1)

A user with no validation jobs sees helpful empty state guidance.

**Why this priority**: US-037 AC3; GR-013.

**Independent Test**: New user with zero jobs; open history; assert empty state with CTA to dashboard validate flow.

**Acceptance Scenarios**:

1. **Given** no prior validations, **When** I view history, **Then** I see empty state with guidance to start a validation (US-037 AC3; GR-013).
2. **Given** empty state, **When** I click primary CTA, **Then** I am directed to dashboard submit flow (PROPOSED).

---

### Edge Cases

- **Pagination**: User has >20 jobs — paginate using existing `page`/`limit` query params (CONFIRMED API contract).
- **Long Figma URLs**: Truncate display with tooltip for full URL (PROPOSED).
- **403 on list**: User not authenticated — existing session guard redirects (CONFIRMED).
- **Responsive layout**: History table/cards adapt mobile → desktop (GR-010).

## Requirements _(mandatory)_

### Functional Requirements

**API consumption / extension**

- **FR-001**: Web MUST implement `listValidationJobs(query?)` in `apps/web/services/validation.service.ts` returning typed `ValidationJobListResponse` (CONFIRMED gap — service may not exist).
- **FR-002**: API list response MUST include `reportId` for `completed` jobs when report exists (PROPOSED — extend `ValidationJobSummary` + `ValidationService.listForUser` JOIN on report).
- **FR-003**: System MUST enforce ownership — users see only their jobs (GR-031; CONFIRMED `findByUserId`).

**History UI**

- **FR-004**: App MUST provide validation history route at `apps/web/app/(protected)/validations/page.tsx` or dedicated `/history` route linked from nav (PROPOSED path: `/validations` index).
- **FR-005**: History list MUST display status badge, Figma URL (truncated), and formatted `createdAt` per row (US-037 AC1).
- **FR-006**: Completed rows MUST offer primary action linking to `/reports/{reportId}` when `reportId` present (US-037 AC2).
- **FR-007**: Empty list MUST render `EmptyState` pattern with GR-013 guidance and link to dashboard (US-037 AC3).

**Data fetching**

- **FR-008**: `useValidationJobs` hook MUST use TanStack Query with key `['validation', 'list', page, limit]` (GR-001).
- **FR-009**: Pagination controls MUST call list API with `page` and `limit` (CONFIRMED contract).

**Accessibility & responsive**

- **FR-010**: History table/list MUST be keyboard navigable and screen-reader friendly (GR-014).
- **FR-011**: Layout MUST be responsive across breakpoints (GR-010).

### Non-Functional Requirements

- **NFR-001**: History list first paint SHOULD complete within 3s on typical connection (GR-050).
- **NFR-002**: Business logic in hooks/services — not page components (GR-001).

### Key Entities

- **ValidationJobSummary** (CONFIRMED — `packages/shared-types/src/validation.ts`): extend with optional `reportId?: string` (PROPOSED).
- **ValidationJobListResponse** (CONFIRMED): `items`, `total`, `page`, `limit`.

## Success Criteria _(mandatory)_

- **SC-001**: 100% of users with jobs see status, figmaUrl, createdAt in history (FR-005).
- **SC-002**: 100% of completed jobs with report offer navigation to report (FR-006).
- **SC-003**: Users with zero jobs see GR-013 empty state (FR-007).
- **SC-004**: History page passes axe WCAG AA on list and empty states (GR-014).

## Codebase Fit Analysis

| Area                        | Status                 | Evidence                                      | US-037 Action              |
| --------------------------- | ---------------------- | --------------------------------------------- | -------------------------- |
| `GET /v1/validations`       | **CONFIRMED COMPLETE** | `validation.controller.ts`, integration tests | Consume; extend `reportId` |
| `listForUser`               | **CONFIRMED COMPLETE** | `validation.service.ts`                       | Add report JOIN            |
| `ValidationJobSummary` type | **CONFIRMED**          | `shared-types/validation.ts`                  | Add optional `reportId`    |
| Web list service/hook       | **NOT COMPLETE**       | No `listValidationJobs` / `useValidationJobs` | Implement                  |
| History page                | **NOT COMPLETE**       | No `/validations` index page                  | Create                     |
| Nav link to history         | **NOT COMPLETE**       | Protected layout nav                          | Add link (PROPOSED)        |

## Assumptions

- **A-037-01**: Default page size 20 matches API default (CONFIRMED).
- **A-037-02**: Failed/running job navigation to job detail is UX enhancement beyond strict AC2 (PROPOSED).

## Dependencies

| Dependency | Status          | Notes                          |
| ---------- | --------------- | ------------------------------ |
| US-035     | **COMPLETE**    | List API exists                |
| US-038     | **IN PROGRESS** | Report destination may be stub |

## Out of Scope

- Cross-user admin history views
- Search/filter by status or date (future)
- Deleting or re-running jobs from history
- WebSocket live status on history page

## Open Questions

| ID        | Question                                   | Default                                                    |
| --------- | ------------------------------------------ | ---------------------------------------------------------- |
| OQ-037-01 | Route: `/validations` index vs `/history`? | **PROPOSED**: `/validations` list; `[jobId]` detail        |
| OQ-037-02 | Table vs card layout on mobile?            | **PROPOSED**: responsive cards on mobile, table on desktop |

## Evidence & Traceability

| FR            | Source                                    |
| ------------- | ----------------------------------------- |
| FR-001–FR-003 | `api-contract.md` GET validations; US-037 |
| FR-004–FR-007 | US-037 AC1–AC3; GR-013                    |
| FR-008–FR-011 | GR-001, GR-010, GR-014                    |
