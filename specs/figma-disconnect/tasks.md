# Tasks: Disconnect Figma Connection

**Input**: Design documents from `/specs/figma-disconnect/`

**Prerequisites**: `plan.md`, `spec.md`, US-005 **COMPLETE**, US-006 **COMPLETE**

**Tests**: Unit (GR-040), integration (GR-041), and E2E (GR-042) per constitution. AC1 baseline verified — not re-built.

**Organization**: Tasks grouped by implementation phase. **SATISFIED** items are verification-only.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story label (`[US1]`–`[US4]` per spec.md)

---

## Phase 1: Disconnect Confirmation & Feedback (Priority: P1) 🎯

**Goal**: Explicit confirmation, success feedback, and error handling on Settings disconnect

**Independent Test**: Connect → click Disconnect → confirm → see success → status disconnected

**Requirements**: FR-003, FR-004, FR-005, FR-006, FR-013

**Plan reference**: Phase 1 — Disconnect UX polish

- [x] T001 [P] [US1] Create `apps/web/components/settings/DisconnectConfirmDialog.tsx` using native `<dialog>` with accessible title, description, Cancel and Confirm buttons, focus management, and `onConfirm`/`onCancel` props (FR-003, FR-013)
- [x] T002 [US1] Update `apps/web/components/settings/FigmaConnectionForm.tsx` to open `DisconnectConfirmDialog` on Disconnect click; call `disconnect()` only on confirm; show inline success message after successful disconnect (FR-003, FR-004, FR-006)
- [x] T003 [P] [US1] Add disconnect success copy constants to `apps/web/lib/figma-status-messages.ts` (e.g. `DISCONNECT_SUCCESS_MESSAGE`) (FR-004)
- [x] T004 [P] [US1] Unit test `DisconnectConfirmDialog` cancel does not call `onConfirm` in `apps/web/tests/unit/figma-disconnect.test.tsx` (GR-040, FR-003)
- [x] T005 [P] [US1] Unit test `FigmaConnectionForm` shows success message after mocked disconnect resolves in `apps/web/tests/unit/figma-disconnect.test.tsx` (GR-040, FR-004)
- [x] T006 [P] [US1] Unit test disconnect error preserves connected state and shows `disconnectError` in `apps/web/tests/unit/figma-disconnect.test.tsx` (GR-040, FR-005)

**Checkpoint**: Disconnect requires confirmation; success and error paths unit-tested

---

## Phase 2: Dashboard Client Submit Guard — AC2 (Priority: P1) 🎯

**Goal**: Disconnected user attempting validation submit sees `FIGMA_NOT_CONNECTED` message

**Independent Test**: Disconnect → enter URL on dashboard → click Validate → see error; no job created

**Requirements**: FR-007, FR-009, FR-010

**Plan reference**: Phase 2 — Client guard

- [x] T007 [P] [US2] Add `FIGMA_NOT_CONNECTED` to `packages/shared-types/src/api-errors.ts` and rebuild shared-types package (FR-009)
- [x] T008 [P] [US2] Add `FIGMA_NOT_CONNECTED` user message to `apps/web/lib/figma-messages.ts` and export constant (FR-009)
- [x] T009 [US2] Create `canSubmitValidation(connection: FigmaConnectionResponse | undefined): boolean` helper in `apps/web/lib/figma-validation-guard.ts` (FR-007, GR-001)
- [x] T010 [US2] Update `apps/web/components/dashboard/DashboardHome.tsx` to use `useFigmaConnection()`; enable URL input and Validate button; on submit when not connected show inline `FIGMA_NOT_CONNECTED` error; when connected show not-implemented/coming-soon message without calling job API (FR-007, FR-010)
- [x] T011 [P] [US2] Unit test `canSubmitValidation` returns false when `connected: false` in `apps/web/tests/unit/figma-disconnect.test.tsx` (GR-040, FR-007)
- [x] T012 [P] [US2] Unit test `getFigmaErrorMessage('FIGMA_NOT_CONNECTED')` returns expected copy in `apps/web/tests/unit/figma-disconnect.test.tsx` (GR-040, FR-009)

**Checkpoint**: AC2 client path testable on dashboard

---

## Phase 3: API POST /validations Connection Guard — AC2 (Priority: P1) 🎯

**Goal**: API returns 400 `FIGMA_NOT_CONNECTED` when user has no active connection

**Independent Test**: DELETE connection → POST /validations with body → 400 + code; connect → POST → 501

**Requirements**: FR-008, FR-009, FR-010

**Plan reference**: Phase 3 — API guard

- [x] T013 [US2] Inject `FigmaConnectionService` into `ValidationController` or `ValidationService`; at start of `create()`, call `getStatus(user.sub)` and throw `BadRequestException` with `FIGMA_NOT_CONNECTED` when `connected !== true` (FR-008)
- [x] T014 [US2] Register `FigmaModule` import in `ValidationModule` if required for DI (FR-008)
- [x] T015 [P] [US2] Create `apps/api/test/integration/validation-figma-guard.spec.ts` — disconnected user POST returns 400 `FIGMA_NOT_CONNECTED`; connected user POST returns 501 (FR-008, FR-015, GR-041)
- [x] T016 [P] [US2] Update Swagger/OpenAPI decorators on `ValidationController.create` to document 400 `FIGMA_NOT_CONNECTED` response (GR-023, FR-008)

**Checkpoint**: AC2 API path integration-tested

---

## Phase 4: OQ-06a Non-Active Status Copy (Priority: P2)

**Goal**: Distinct guidance for `expired` and `revoked` connection status values

**Independent Test**: Mock GET with `status: 'expired'` → status component shows expired copy

**Requirements**: FR-011

**Plan reference**: Phase 4 — Status copy

- [x] T017 [P] [US3] Add `STATUS_EXPIRED_*` and `STATUS_REVOKED_*` copy constants to `apps/web/lib/figma-status-messages.ts` (FR-011, OQ-06a)
- [x] T018 [US3] Update `apps/web/components/figma/FigmaConnectionStatus.tsx` to select copy based on `connection.status` when `connected === false` and status is `expired` or `revoked` (FR-011)
- [x] T019 [P] [US3] Unit test expired and revoked variants render distinct copy in `apps/web/tests/unit/figma-disconnect.test.tsx` (GR-040, FR-011)

**Checkpoint**: OQ-06a copy testable

---

## Phase 5: E2E, Verification & Documentation (Priority: P1)

**Goal**: AC1 verification, cross-surface E2E, acceptance matrix, security spot-check

**Independent Test**: Full US-007 acceptance matrix passes

**Requirements**: FR-001, FR-002, FR-012, FR-016, FR-017, FR-018

**Plan reference**: Phase 5 — Verification

- [x] T020 [US1] E2E test disconnect with confirmation shows success and disconnected status on Settings panel in `apps/web/tests/e2e/figma-disconnect.spec.ts` (GR-042, FR-016)
- [x] T021 [US1] E2E test after disconnect dashboard `FigmaStatusCard` and `/validations` banner show disconnected without reload in `apps/web/tests/e2e/figma-disconnect.spec.ts` (GR-042, FR-002 verify)
- [x] T022 [US2] E2E test disconnected user enters URL on dashboard and sees `FIGMA_NOT_CONNECTED` on submit in `apps/web/tests/e2e/figma-disconnect.spec.ts` (GR-042, FR-017)
- [x] T023 [P] [US4] Spot-check disconnect API path and client error handling for PAT absence in logs/responses — document in `specs/figma-disconnect/secure-logging-audit.md` referencing US-005 audit pattern (FR-012, GR-033)
- [x] T024 [P] Create `specs/figma-disconnect/acceptance-matrix.md` mapping US-007 AC1/AC2 to tests; document US-005/US-006 SATISFIED vs US-007 net-new (FR-018, FR-001, FR-002)
- [x] T025 Verify `DELETE /figma/connection` and `useFigmaConnection` disconnect cache behavior unchanged — no duplicate client service methods (FR-019 guardrail)
- [x] T026 Verify `FigmaConnectionStatus` disconnect actions remain absent on status-only surfaces (FR-020, US-006 FR-012 guardrail)

**Checkpoint**: US-007 ready for PR — acceptance matrix complete

---

## Dependencies & Execution Order

```text
Phase 1 (T001–T006) ──┬── Phase 2 (T007–T012) ──┬── Phase 3 (T013–T016)
                      │                         │
                      └── Phase 4 (T017–T019) ──┴── Phase 5 (T020–T026)
```

- **T007** should complete before **T013** (shared error code)
- **Phase 1** and **Phase 2** can start in parallel after T007
- **Phase 5** depends on Phases 1–3 minimum; Phase 4 optional for MVP but included per spec

---

## MVP Path (Recommended)

1. Phase 1 — disconnect UX (AC1 polish)
2. Phase 2 + 3 — AC2 guards (client + API)
3. Phase 5 — E2E + acceptance matrix
4. Phase 4 — OQ-06a copy (can ship with P2 if time-constrained)

---

## Guardrails

- **Do not re-implement** `DELETE /figma/connection`, `connectFigma`, token vault, or `figma-connector` (FR-019)
- **Do not add disconnect buttons** to `FigmaConnectionStatus` card/panel/banner variants (FR-020, US-006)
- **Do not implement** Figma URL parsing, job creation, or 202 Accepted (FR-010, US-008)
- **Do not remove** existing E2E `connect then disconnect shows disconnected state` — extend or complement in `figma-disconnect.spec.ts`
- E2E runs with `FIGMA_CONNECTOR_MOCK=true` per US-005/US-006 pattern

---

## Task Summary

| Metric | Count |
|--------|-------|
| Total tasks | **26** (T001–T026) |
| Verification-only | **3** (T024–T026) |
| Net-new implementation | **23** |
| Phases | **5** |

---

## Acceptance Criteria Mapping

| AC | Tasks | Type |
|----|-------|------|
| AC1 — revoke + disconnected status | T020, T021, T024, T025 | Verify US-005/US-006 + polish T001–T002 |
| AC2 — meaningful error on submit | T010–T013, T015, T022 | Net-new guards |
