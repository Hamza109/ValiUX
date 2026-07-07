# Implementation Plan: Disconnect Figma Connection

**Branch**: `007-figma-disconnect` | **Date**: July 5, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/figma-disconnect/spec.md`

## Summary

Extend US-005/US-006 disconnect baseline with **confirmation dialog, success feedback, and AC2 validation-submit guardrails**. AC1 core revoke + status display is **SATISFIED** by prior work — US-007 verifies via acceptance matrix and E2E, then adds UX polish only.

**US-005 vs US-006 vs US-007 vs US-008 boundary:**

| Story | Scope | US-007 action |
|-------|-------|---------------|
| US-005 | DELETE API, Settings disconnect button, vault | **Verify only** — no re-build |
| US-006 | Read-only status surfaces, cache propagation | **Verify + extend copy** for OQ-06a |
| US-007 | Disconnect UX polish, AC2 submit guards | **Net-new work** |
| US-008 | Full URL submit + job pipeline | **Out of scope** — guard reused later |

**Technical approach:**

- **Backend (minimal):** Add `FIGMA_NOT_CONNECTED` to `packages/shared-types`; inject `FigmaConnectionService.getStatus()` check at start of `POST /validations` before `throwNotImplemented`; integration test.
- **Frontend:** Add `DisconnectConfirmDialog` (accessible modal); wire into `FigmaConnectionForm`; add inline success message; extend `figma-status-messages.ts` and `figma-messages.ts` for `FIGMA_NOT_CONNECTED` and OQ-06a copy; enable guarded dashboard URL submit in `DashboardHome` using `useFigmaConnection`; client guard shows error without API call when disconnected.
- **Tests:** Unit (dialog, messages, dashboard guard); integration (`POST /validations` 400); E2E (confirm disconnect, cross-surface state, submit guard); `acceptance-matrix.md`.
- **Docs:** Acceptance matrix mapping AC1 satisfied vs net-new; secure-logging spot-check for disconnect path.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 22 LTS (API), React 19 / Next.js 15+ (web) — **CONFIRMED**

**Primary Dependencies**: TanStack Query v5, Axios, existing `useFigmaConnection` — **CONFIRMED**; no new packages for dialog (native `<dialog>` or existing modal pattern)

**Storage**: No schema changes — disconnect continues hard-delete via US-005 repository — **CONFIRMED**

**Testing**: Vitest (web unit), Jest (API unit/integration), Playwright E2E with `FIGMA_CONNECTOR_MOCK=true` — **CONFIRMED** US-005 pattern

**Target Platform**: Web — Settings disconnect + dashboard URL guard — **CONFIRMED** (GR-010)

**Project Type**: Monorepo — `apps/web` (primary), `apps/api` (minimal POST guard), `packages/shared-types` — **CONFIRMED**

**Performance Goals**: Client guard uses cached connection state; API guard is single DB lookup — **CONFIRMED**

**Constraints**: Do not modify `figma-connector` or token vault encryption; mock Figma in CI; disconnect action stays in Settings form only

**Scale/Scope**: ~8–10 files touched, ~24 tasks, zero migrations

---

## Constitution Check

*GATE: Evaluated before design. Re-checked after design sections below.*

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic not in UI | GR-001 | **Pass** (planned) | Connection check in service; client guard delegates to hook | Extract `canSubmitValidation(connection)` helper in `lib/` |
| Reuse before creation | GR-003 | **Pass** (planned) | Extend `FigmaConnectionForm`, `DashboardHome`, `figma-messages` | No duplicate DELETE client |
| Feature-based organization | GR-005 | **Pass** (planned) | `components/settings/`, `components/figma/`, `lib/` | Match US-006 structure |
| Loading states | GR-011 | **Pass** (planned) | `isDisconnecting` on confirm button | FR-006 |
| Error states | GR-012 | **Pass** (planned) | `disconnectError`, `FIGMA_NOT_CONNECTED` message | FR-005, FR-007 |
| Accessibility | GR-014 | **Pass** (planned) | `<dialog>` with focus management | FR-013 |
| Secure logging / no token | GR-033 | **Pass** (planned) | Verify disconnect audit; no PAT in responses | FR-012 |
| Consistent API errors | GR-021 | **Pass** (planned) | `FIGMA_NOT_CONNECTED` in shared-types | FR-009 |
| Unit tests | GR-040 | **Pass** (planned) | Dialog, messages, guard helper | FR-014 |
| Integration tests | GR-041 | **Pass** (planned) | POST guard integration spec | FR-015 |
| E2E critical journey | GR-042 | **Pass** (planned) | Disconnect confirm + submit guard | FR-016, FR-017 |
| Acceptance verified | GR-043 | **Pass** (planned) | Acceptance matrix | FR-018 |
| Anti-hallucination | GR-093 | **Pass** | SATISFIED vs net-new labeled | spec AC1 table |
| Evidence traceability | GR-094 | **Pass** | Requirement Coverage Matrix | — |

**Post-design re-check:** No constitution violations. Minimal API surface change aligned with `api-contract.md`.

---

## Project Structure

### Documentation (this feature)

```text
specs/figma-disconnect/
├── spec.md
├── plan.md              # This file
├── tasks.md
├── validation-report.md
└── acceptance-matrix.md # Created during implementation
```

### Source Code (repository root)

```text
apps/api/src/
├── modules/
│   ├── figma/
│   │   └── figma-connection.service.ts    # UNCHANGED — consumed by validation guard
│   └── validation/
│       ├── validation.controller.ts       # MODIFY — connection pre-check
│       └── validation.service.ts          # MODIFY — add guard method or inject figma service
packages/shared-types/src/
└── api-errors.ts                          # MODIFY — add FIGMA_NOT_CONNECTED

apps/web/
├── components/
│   ├── settings/
│   │   ├── FigmaConnectionForm.tsx        # MODIFY — confirmation + success
│   │   └── DisconnectConfirmDialog.tsx    # NEW
│   ├── figma/
│   │   └── FigmaConnectionStatus.tsx      # MODIFY — OQ-06a copy variants
│   └── dashboard/
│       └── DashboardHome.tsx              # MODIFY — guarded URL submit
├── lib/
│   ├── figma-messages.ts                  # MODIFY — FIGMA_NOT_CONNECTED
│   └── figma-status-messages.ts           # MODIFY — expired/revoked copy
├── hooks/
│   └── useFigmaConnection.ts              # UNCHANGED (verify cache behavior)
└── services/
    └── validation.service.ts              # NEW or MODIFY — optional client POST for future US-008

apps/api/test/integration/
└── validation-figma-guard.spec.ts         # NEW

apps/web/tests/
├── unit/figma-disconnect.test.tsx         # NEW
└── e2e/figma-disconnect.spec.ts           # NEW (or extend figma-connection.spec.ts)
```

---

## Architecture & Data Flow

### Disconnect Flow (UX polish on existing API)

```text
User clicks Disconnect (FigmaConnectionForm)
  → DisconnectConfirmDialog opens
  → User confirms
  → useFigmaConnection.disconnect() → DELETE /v1/figma/connection
  → onSuccess: cache { connected: false }; inline success message
  → FigmaConnectionStatus surfaces (US-006) auto-update via cache
```

### Validation Submit Guard (AC2)

```text
Dashboard: User enters URL + clicks Validate
  → canSubmitValidation(connection) === false
  → Show FIGMA_NOT_CONNECTED inline error (no API call)

API path (for US-008 readiness):
  POST /v1/validations { figmaUrl }
  → ValidationController checks FigmaConnectionService.getStatus(userId)
  → connected === false → 400 FIGMA_NOT_CONNECTED
  → connected === true → existing 501 Not Implemented (US-008)
```

---

## Components & Changes

| Component | Change | FR |
|-----------|--------|-----|
| `DisconnectConfirmDialog` | New accessible confirmation modal | FR-003, FR-013 |
| `FigmaConnectionForm` | Wire dialog; success feedback; preserve error handling | FR-004, FR-005, FR-006 |
| `DashboardHome` | Enable URL input/submit; client guard when disconnected | FR-007 |
| `figma-messages.ts` | Add `FIGMA_NOT_CONNECTED` message | FR-009 |
| `figma-status-messages.ts` | Add `expired`/`revoked` titles/bodies | FR-011 |
| `FigmaConnectionStatus` | Branch on `status` for OQ-06a copy | FR-011 |
| `validation.controller.ts` | Inject figma status check before stub | FR-008 |
| `api-errors.ts` | Add error code constant | FR-009 |

---

## API Changes

| Endpoint | Change | Notes |
|----------|--------|-------|
| `DELETE /figma/connection` | **None** | US-005 COMPLETE |
| `GET /figma/connection` | **None** | US-005 COMPLETE |
| `POST /validations` | **Add** connection pre-check | Returns 400 `FIGMA_NOT_CONNECTED` when disconnected; 501 unchanged when connected |

**Error envelope (new case):**

```json
{
  "success": false,
  "error": {
    "code": "FIGMA_NOT_CONNECTED",
    "message": "Connect your Figma account in Settings before submitting a validation."
  }
}
```

---

## Security Considerations

- Disconnect continues hard-delete — no soft-revoke that leaves encrypted blob (GR-032) — **CONFIRMED US-005**.
- `POST /validations` guard uses authenticated `user.sub` only — no cross-user connection lookup (GR-031).
- Confirm dialog copy must not echo PAT from input field (GR-033).
- Spot-check: disconnect path does not log request body containing token (GR-033) — reference `specs/figma-connection/secure-logging-audit.md` pattern.

---

## Testing Strategy

| Layer | Scope | Tooling |
|-------|-------|---------|
| Unit | Dialog render/cancel/confirm; `getFigmaErrorMessage('FIGMA_NOT_CONNECTED')`; `canSubmitValidation` helper; OQ-06a status copy | Vitest |
| Integration | `POST /validations` → 400 when no connection; 501 when connected | Jest + supertest |
| E2E | Disconnect with confirmation → dashboard + validations show disconnected; dashboard submit shows error when disconnected | Playwright, `FIGMA_CONNECTOR_MOCK=true` |
| Verification | AC1 satisfied evidence in acceptance matrix | Manual checklist |

**Critical journeys:**

1. Connect → Disconnect (confirm) → success → all surfaces disconnected
2. Disconnected → enter URL on dashboard → submit → `FIGMA_NOT_CONNECTED` message
3. Connected → submit URL → 501 or client message that validation coming soon (US-008 boundary)

---

## Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Duplicate work with US-005 DELETE | Low | Medium | FR-019; tasks mark verify-only |
| US-008 changes POST contract | Medium | Low | Guard is first check; US-008 extends same controller |
| No dialog library | Low | Low | Native `<dialog>` element with polyfill styling |
| OQ-06a statuses not returned by API yet | Medium | Low | Copy ready; tests use mocked GET responses |
| Dashboard enable confuses users before US-008 | Low | Medium | Clear messaging when connected but 501/not-implemented |

---

## Requirement Coverage Matrix

| FR | Plan Section | Phase |
|----|--------------|-------|
| FR-001, FR-002 | AC1 SATISFIED — acceptance matrix + E2E verify | Phase 5 |
| FR-003–FR-006 | DisconnectConfirmDialog + Form | Phase 1 |
| FR-007, FR-009 | DashboardHome guard + messages | Phase 2 |
| FR-008, FR-009 | validation.controller + shared-types | Phase 3 |
| FR-010 | Out of scope — no URL parsing | — |
| FR-011 | figma-status-messages + FigmaConnectionStatus | Phase 4 |
| FR-012 | Security spot-check task | Phase 5 |
| FR-013 | Dialog a11y | Phase 1 |
| FR-014–FR-017 | Test tasks per phase | Phases 1–4 |
| FR-018 | acceptance-matrix.md | Phase 5 |
| FR-019, FR-020 | Guardrails in tasks | All phases |

---

## Implementation Phases

| Phase | Focus | User Story |
|-------|-------|------------|
| 1 | Disconnect confirmation + success/error UX | US1 |
| 2 | Dashboard client submit guard (AC2) | US2 |
| 3 | API `POST /validations` connection guard | US2 |
| 4 | OQ-06a expired/revoked copy | US3 |
| 5 | Verification, acceptance matrix, security spot-check | US1, US4 |

---

## Planning Assumptions

- **PA-001**: `ValidationModule` can import `FigmaModule` or `FigmaConnectionService` without circular dependency — **CONFIRMED** separate modules in NestJS monolith.
- **PA-002**: Native `<dialog>` is acceptable for confirmation — no shadcn/Radix dependency required.
- **PA-003**: E2E tests extend or parallel `figma-connection.spec.ts` serial pattern.

---

## Out of Scope (Plan Enforcement)

- Re-implementing DELETE API, connect flows, token vault (US-005)
- Re-building `FigmaConnectionStatus` variants (US-006)
- Figma URL parsing, job queue, 202 Accepted response (US-008/US-035)
- Disconnect buttons on dashboard/validations status surfaces
- OAuth token model (OQ-04)

---

## Open Questions (Inherited)

| ID | Status | Plan handling |
|----|--------|---------------|
| OQ-04 | Resolved | Inherited PAT model |
| OQ-06a | Resolved in spec | Phase 4 copy |
| OQ-07d | Non-blocking | Dashboard primary AC2 surface |
