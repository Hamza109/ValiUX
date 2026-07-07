# Tasks: View Figma Connection Status

**Input**: Design documents from `/specs/figma-connection-status/`

**Prerequisites**: `plan.md`, `spec.md`, US-005 **COMPLETE** (`apps/api` Figma module, `useFigmaConnection`, `FigmaConnectionForm`)

**Tests**: Unit (GR-040) and E2E (GR-042) tasks included per constitution and plan. Acceptance verification per GR-043.

**Organization**: Tasks grouped by implementation phase and user story. **Frontend-only** — no API, vault, or connector tasks.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story label (`[US1]`–`[US4]` per spec.md)

---

## Phase 1: Foundation — Shared Status Component & Copy

**Purpose**: Reusable presentational status UI and centralized GR-013 copy

**Plan reference**: Phase 1 — Foundation

- [x] T001 [P] Create `apps/web/lib/figma-status-messages.ts` with connected, disconnected, loading, error, and validations-specific GR-013 copy constants (FR-005, FR-010, plan Copy strategy)
- [x] T002 [US1] Create presentational `FigmaConnectionStatus` in `apps/web/components/figma/FigmaConnectionStatus.tsx` supporting variants `card`, `panel`, `banner` with connected, disconnected, loading, and error states (FR-004, FR-005, FR-008, FR-009, FR-010, FR-011, FR-014)
- [x] T003 [P] [US1] Add `formatFigmaVerifiedAt(iso: string | null | undefined): string` helper in `apps/web/lib/figma-status-messages.ts` or `apps/web/lib/format-date.ts` matching `FigmaConnectionForm` locale behavior (FR-004, NA-006)
- [x] T004 [P] [US1] Unit test `FigmaConnectionStatus` connected state renders title and formatted timestamp in `apps/web/tests/unit/figma-connection-status.test.tsx` (GR-040, FR-016)
- [x] T005 [P] [US2] Unit test disconnected state renders GR-013 guidance and Settings link in `apps/web/tests/unit/figma-connection-status.test.tsx` (GR-040, FR-005)
- [x] T006 [P] [US1] Unit test loading state renders `aria-live` polite message in `apps/web/tests/unit/figma-connection-status.test.tsx` (GR-011, GR-014, FR-008)
- [x] T007 [P] [US4] Unit test error state renders retry control when `onRetry` provided in `apps/web/tests/unit/figma-connection-status.test.tsx` (GR-012, FR-009)

**Checkpoint**: Shared status component unit-tested for all visual states

---

## Phase 2: User Story 1 — Active Connection Status on Dashboard & Settings (Priority: P1) 🎯

**Goal**: Authenticated user with active connection sees active status and `lastVerifiedAt` on dashboard and Settings

**Independent Test**: Connect (or mock active GET) → dashboard card shows Connected + timestamp; Settings panel shows persistent active status

**Requirements**: FR-001, FR-002, FR-004, FR-013

**Plan reference**: Phase 2 — User Story 1

### Implementation for User Story 1

- [x] T008 [US1] Refactor `apps/web/components/dashboard/FigmaStatusCard.tsx` to compose `useFigmaConnection()` + `FigmaConnectionStatus variant="card"` — remove duplicated markup (FR-001, FR-010, GR-003)
- [x] T009 [US1] Create `apps/web/components/settings/FigmaConnectionStatusPanel.tsx` wrapping `useFigmaConnection()` + `FigmaConnectionStatus variant="panel"` for persistent Settings status (FR-002)
- [x] T010 [US1] Update `apps/web/components/settings/SettingsContent.tsx` to render `FigmaConnectionStatusPanel` above `FigmaConnectionForm` (FR-002)
- [x] T011 [P] [US1] Verify `apps/web/components/dashboard/DashboardHome.tsx` still renders `FigmaStatusCard` without layout regression (FR-001)
- [x] T012 [P] [US1] Extend `useFigmaConnection` in `apps/web/hooks/useFigmaConnection.ts` to expose `isError`, `error`, and `refetch` if not already returned — for error variant wiring (FR-009)

**Checkpoint**: US-006 AC1 testable on dashboard and Settings for connected user

---

## Phase 3: User Story 2 — Disconnected Empty State with GR-013 Guidance (Priority: P1) 🎯

**Goal**: User without connection sees guidance to connect before validating on dashboard, Settings, and validations

**Independent Test**: User with no connection → all three surfaces show disconnected guidance + Settings CTA

**Requirements**: FR-003, FR-005, FR-012

**Plan reference**: Phase 3 — User Story 2

### Implementation for User Story 2

- [x] T013 [US2] Enhance disconnected `card` variant in `FigmaConnectionStatus` with full GR-013 copy from `figma-status-messages.ts` and prominent Settings link (FR-005)
- [x] T014 [US2] Update `apps/web/components/validations/ValidationsContent.tsx` to show `FigmaConnectionStatus variant="banner"` (or dedicated validations empty-state block using shared component) when disconnected (FR-003, FR-005)
- [x] T015 [US2] When connected, show compact connected indicator on `ValidationsContent` above placeholder — "Figma connected" with optional timestamp (FR-003, FR-004)
- [x] T016 [US2] Ensure Settings `FigmaConnectionStatusPanel` shows disconnected guidance distinct from form description text (FR-002, FR-005)
- [x] T017 [P] [US2] Unit test validations banner disconnected copy in `apps/web/tests/unit/figma-connection-status.test.tsx` or `validations-content.test.tsx` (GR-040, FR-003)

**Checkpoint**: US-006 AC2 testable — GR-013 guidance on dashboard, settings, validations

---

## Phase 4: User Story 3 — Token Never Shown in Status UI (Priority: P1) 🎯

**Goal**: Status surfaces never render PAT or secret values

**Independent Test**: Connect with known PAT → inspect status component DOM — no token substring

**Requirements**: FR-006

**Plan reference**: Phase 4 — User Story 3

### Tests for User Story 3

- [x] T018 [P] [US3] Unit test `FigmaConnectionStatus` with mock connection data containing only metadata — assert `container.textContent` does not include a sample PAT string `figd_test_token` passed only via props that should be ignored (GR-033, FR-006)
- [x] T019 [P] [US3] Unit test connected render does not output `personalAccessToken` key in HTML in `apps/web/tests/unit/figma-connection-status.test.tsx` (GR-033, FR-006)
- [x] T020 [P] [US3] Code review checklist item in `specs/figma-connection-status/acceptance-matrix.md` — status components accept only `FigmaConnectionData` type without token field (GR-033)

**Checkpoint**: US-006 AC3 enforced by automated tests

---

## Phase 5: User Story 4 — Consistency, Errors & Responsive (Priority: P2)

**Goal**: Consistent state across entry points; error retry; responsive layouts

**Requirements**: FR-009, FR-013, FR-015

**Plan reference**: Phase 5 — User Story 4

### Implementation for User Story 4

- [x] T021 [US4] Wire error state in `FigmaStatusCard`, `FigmaConnectionStatusPanel`, and validations banner — call `refetch()` on retry (FR-009, GR-012)
- [x] T022 [P] [US4] Add responsive Tailwind classes to `FigmaConnectionStatus` variants — stack CTA on narrow viewports (FR-015, GR-010)
- [x] T023 [P] [US4] Optional: set `refetchOnWindowFocus: true` on status query in `useFigmaConnection` if cross-tab consistency needed (FR-013, plan Risks)

### E2E for User Story 4

- [x] T024 [US4] E2E test connect in Settings updates dashboard status without manual refresh in `apps/web/tests/e2e/figma-connection-status.spec.ts` (FR-013, SC-005)
- [x] T025 [P] [US4] E2E test disconnected user navigates Settings link from dashboard card in `apps/web/tests/e2e/figma-connection-status.spec.ts` (FR-005, GR-013)

**Checkpoint**: Cross-page consistency and error UX verified

---

## Phase 6: E2E Critical Journeys & Acceptance

**Purpose**: GR-042 E2E coverage and GR-043 acceptance matrix

**Plan reference**: Phase 6 — Polish

- [x] T026 [P] E2E test authenticated user with active connection (seed or mock PUT) sees connected status and timestamp on `/dashboard` in `apps/web/tests/e2e/figma-connection-status.spec.ts` (GR-042, SC-002, US-006 AC1)
- [x] T027 [P] E2E test authenticated user without connection sees GR-013 guidance on `/dashboard` and `/validations` in `apps/web/tests/e2e/figma-connection-status.spec.ts` (GR-042, SC-003, US-006 AC2)
- [x] T028 [P] E2E test status regions contain no `figd_` token pattern after connect flow in `apps/web/tests/e2e/figma-connection-status.spec.ts` (GR-033, SC-004, US-006 AC3)
- [x] T029 Configure E2E to use `FIGMA_CONNECTOR_MOCK=true` per US-005 pattern in Playwright config or test setup (plan PA-005)
- [x] T030 Create `specs/figma-connection-status/acceptance-matrix.md` mapping US-006 AC1–AC3 and FR-001–FR-020 to test tasks (FR-018, GR-043, SC-001)
- [x] T031 Document US-005 vs US-006 boundary section in `specs/figma-connection-status/acceptance-matrix.md` cross-referencing `specs/figma-connection/acceptance-matrix.md` (SC-006, SC-007)
- [x] T032 [P] Manual responsive spot-check checklist entry in acceptance matrix for mobile/tablet/desktop (GR-010, FR-015)

**Checkpoint**: All US-006 acceptance criteria mapped to tests

---

## Phase 7: Final Verification

**Purpose**: Scope guardrails and handoff readiness

- [x] T033 Verify no changes under `apps/api/src/modules/figma/` except incidental imports unrelated to US-006 (FR-019, FR-007)
- [x] T034 Verify `FigmaConnectionForm` disconnect/connect behavior unchanged — only composition order in Settings (FR-012, FR-019)
- [x] T035 Run `npm run lint` and `npm run test` in `apps/web` — all US-006 tests pass (GR-071, GR-072)
- [x] T036 Run E2E `figma-connection-status.spec.ts` in CI-compatible mode (GR-042)

---

## Dependencies & Execution Order

```text
Phase 1 (T001–T007)
    ↓
Phase 2 (T008–T012) — US1 active status
    ↓
Phase 3 (T013–T017) — US2 disconnected guidance
    ↓
Phase 4 (T018–T020) — US3 token security tests
    ↓
Phase 5 (T021–T025) — US4 consistency/errors
    ↓
Phase 6 (T026–T032) — E2E + acceptance matrix
    ↓
Phase 7 (T033–T036) — verification
```

**Parallel opportunities:** T004–T007 after T002; T018–T020 after T002; T026–T028 parallel E2E scenarios.

---

## Definition of Done

- [x] US-006 AC1: Active connection shows status + `lastVerifiedAt` on dashboard and Settings
- [x] US-006 AC2: Disconnected state shows GR-013 guidance on dashboard, Settings, and validations
- [x] US-006 AC3: Token never shown in status UI (unit + E2E)
- [x] Shared `FigmaConnectionStatus` component used across entry points (FR-010)
- [x] No backend API or US-005 credential flow changes (FR-019)
- [x] Unit and E2E tests pass
- [x] `acceptance-matrix.md` complete with US-005 boundary
- [x] Responsive and accessible status surfaces (GR-010, GR-014)

---

## Guardrails (from stakeholder scope)

- **Do not re-implement US-005** — no `PUT`/`DELETE` handlers, token vault, migrations, or `figma-connector` changes
- **Do not implement US-008** — no URL submit form enablement on dashboard or validations
- **Do not add disconnect actions** to status-only surfaces — disconnect stays in `FigmaConnectionForm` (US-007 deferred)
- **Mock Figma in CI/E2E** — `FIGMA_CONNECTOR_MOCK=true`
- **OQ-04 closed** — do not add OAuth tasks

---

## Task Summary

| Phase | Task IDs | Count |
|-------|----------|-------|
| 1 Foundation | T001–T007 | 7 |
| 2 US1 Active status | T008–T012 | 5 |
| 3 US2 Disconnected guidance | T013–T017 | 5 |
| 4 US3 Token security | T018–T020 | 3 |
| 5 US4 Consistency/errors | T021–T025 | 5 |
| 6 E2E & acceptance | T026–T032 | 7 |
| 7 Verification | T033–T036 | 4 |
| **Total** | **T001–T036** | **36** |
