# Acceptance Matrix — US-007 Disconnect Figma Connection

**Feature:** Disconnect Figma Connection  
**Branch:** `007-figma-disconnect`  
**Date:** July 5, 2026

## US-007 Acceptance Criteria

| AC | Description | Test Evidence | Status |
|----|-------------|---------------|--------|
| AC1 | Disconnect with confirmation removes credentials; status surfaces show disconnected | E2E `figma-disconnect.spec.ts` T020–T021; US-005 DELETE integration (verified) | Pass |
| AC2 | Disconnected submit shows `FIGMA_NOT_CONNECTED` (client + API) | Unit `figma-disconnect.test.tsx`; integration `validation-figma-guard.spec.ts`; E2E T022 | Pass |

## Scope Boundary: SATISFIED vs Net-New

| Element | Owner | US-007 Action | Evidence |
|---------|-------|---------------|----------|
| `DELETE /figma/connection` | US-005 | **Verify only** — not re-built | `figma-connection.service.ts`; US-005 integration |
| Settings Disconnect button | US-005 | **Verify + extend** — confirmation dialog added | `FigmaConnectionForm.tsx` |
| `useFigmaConnection` cache on disconnect | US-005 | **Verify only** — unchanged | `useFigmaConnection.ts` T025 |
| `FigmaConnectionStatus` surfaces | US-006 | **Verify + extend** — OQ-06a copy only | `FigmaConnectionStatus.tsx`; no disconnect buttons (T026) |
| Disconnect confirmation dialog | US-007 | **Net-new** | `DisconnectConfirmDialog.tsx` |
| Disconnect success feedback | US-007 | **Net-new** | `DISCONNECT_SUCCESS_MESSAGE` in form |
| `FIGMA_NOT_CONNECTED` error code | US-007 | **Net-new** | `packages/shared-types/src/api-errors.ts` |
| Dashboard client submit guard | US-007 | **Net-new** | `DashboardHome.tsx`, `figma-validation-guard.ts` |
| `POST /validations` connection guard | US-007 | **Net-new** | `validation.service.ts` |
| Full URL validation / job creation | US-008 | **Out of scope** | 501 when connected; coming-soon on dashboard |

## User Stories

| Story | Priority | Independent Test | Task IDs | Status |
|-------|----------|------------------|----------|--------|
| US1 — Disconnect with confirmation | P1 | Confirm → success → disconnected status | T001–T006, T020–T021 | Complete |
| US2 — Block validation when disconnected | P1 | Dashboard + API `FIGMA_NOT_CONNECTED` | T007–T016, T022 | Complete |
| US3 — Non-active status copy (OQ-06a) | P2 | Expired/revoked distinct copy | T017–T019 | Complete |
| US4 — Secure disconnect | P1 | No PAT in responses/logs | T023 | Complete |

## Guardrails Verified (T025–T026)

| Guardrail | Status | Evidence |
|-----------|--------|----------|
| FR-019: No duplicate DELETE API or client service | **Pass** | Single `disconnectFigma` in `figma-connection.service.ts`; no new client disconnect method |
| FR-020: No disconnect on status-only surfaces | **Pass** | `FigmaConnectionStatus` card/panel/banner remain read-only; disconnect only in Settings form |

## Test Coverage Summary

| Layer | File | Scenarios |
|-------|------|-----------|
| Unit (web) | `figma-disconnect.test.tsx` | Dialog cancel, success, error, guard, messages, OQ-06a copy |
| Integration (api) | `validation-figma-guard.spec.ts` | 400 disconnected; 501 connected |
| E2E (web) | `figma-disconnect.spec.ts` | Confirm disconnect, cross-surface, submit guard |
| E2E regression | `figma-connection.spec.ts` | Updated for confirmation dialog |

## Success Criteria

| SC | Description | Status |
|----|-------------|--------|
| SC-001 | AC1 E2E + matrix | Pass |
| SC-002 | AC2 unit + integration + E2E | Pass |
| SC-003 | Zero PAT exposure | Pass (secure-logging-audit.md) |
| SC-004 | Explicit confirmation required | Pass |
| SC-005 | US-005/006/007/008 boundaries documented | Pass |
| SC-006 | OQ-04 unchanged (PAT model) | Pass |
