# Acceptance Matrix — US-006 View Figma Connection Status

**Feature:** View Figma Connection Status  
**Branch:** `006-figma-connection-status`  
**Date:** July 5, 2026

## US-006 Acceptance Criteria

| AC | Description | Test Evidence | Status |
|----|-------------|---------------|--------|
| AC1 | Active connection shows status + `lastVerifiedAt` on dashboard and Settings | `figma-connection-status.test.tsx` unit; `figma-connection-status.spec.ts` dashboard + settings E2E | Pass |
| AC2 | Disconnected state shows GR-013 guidance on dashboard, Settings, and validations | Unit disconnected/banner tests; E2E dashboard + validations guidance | Pass |
| AC3 | Token never shown in status UI | Unit PAT exclusion tests; E2E no `figd_` in `[role="status"]` regions | Pass |

## User Stories

| Story | Priority | Independent Test | Task IDs | Status |
|-------|----------|------------------|----------|--------|
| US1 — Active connection status | P1 | Connected mock → dashboard + Settings timestamp | T008–T012 | Complete |
| US2 — Disconnected guidance | P1 | No connection → GR-013 on three surfaces | T013–T017 | Complete |
| US3 — Token never in status UI | P1 | DOM inspection — no PAT substring | T018–T020 | Complete |
| US4 — Consistency, errors, responsive | P2 | Cross-page cache; retry; responsive classes | T021–T025 | Complete |

## Functional Requirements (FR-001–FR-020)

| FR | Description | Evidence | Status |
|----|-------------|----------|--------|
| FR-001 | Dashboard status display | `FigmaStatusCard` + unit/E2E | Pass |
| FR-002 | Settings persistent status panel | `FigmaConnectionStatusPanel` + E2E | Pass |
| FR-003 | Validations entry status guidance | `ValidationsFigmaStatus` + unit/E2E | Pass |
| FR-004 | Active state + `lastVerifiedAt` | `formatFigmaVerifiedAt` + connected variant | Pass |
| FR-005 | Disconnected GR-013 + Settings CTA | `figma-status-messages.ts` + disconnected variants | Pass |
| FR-006 | No PAT in status UI | T018–T019, T028 | Pass |
| FR-007 | Consume existing GET only | No API changes (T033) | Pass |
| FR-008 | Loading states | Unit T006; `aria-live` polite | Pass |
| FR-009 | Error + retry | Unit T007; `refetch` wiring T021 | Pass |
| FR-010 | Shared `FigmaConnectionStatus` | `components/figma/FigmaConnectionStatus.tsx` | Pass |
| FR-011 | Hook + presentational split | Wrappers use `useFigmaConnection` | Pass |
| FR-012 | Read-only disconnect display | No disconnect in status surfaces | Pass |
| FR-013 | Query cache consistency | E2E T024; `refetchOnWindowFocus` | Pass |
| FR-014 | Accessibility | `role="status"`, `aria-live`, link text | Pass |
| FR-015 | Responsive layouts | Tailwind `sm:` stack classes T022 | Pass |
| FR-016 | Unit tests | `figma-connection-status.test.tsx` | Pass |
| FR-017 | E2E journeys | `figma-connection-status.spec.ts` | Pass |
| FR-018 | Acceptance matrix | This document | Pass |
| FR-019 | No US-005 re-implementation | T033–T034 scope guard | Pass |
| FR-020 | No URL submit UI | Validations placeholder unchanged | Pass |

## Success Criteria (SC)

| SC | Description | Evidence | Status |
|----|-------------|----------|--------|
| SC-001 | AC1–AC3 automated | This matrix + test suites | Pass |
| SC-002 | Active status + timestamp on dashboard | T026 E2E | Pass |
| SC-003 | Disconnected guidance dashboard + validations | T027 E2E | Pass |
| SC-004 | Zero token exposure in status UI | T028 E2E + unit | Pass |
| SC-005 | Consistent state across entry points | T024 E2E | Pass |
| SC-006 | US-005 vs US-006 boundary documented | See below | Documented |
| SC-007 | OQ-04 remains resolved (PAT MVP) | No OAuth tasks | Documented |

## US-005 vs US-006 Scope Boundary (SC-006 / SC-007)

Cross-reference: [`specs/figma-connection/acceptance-matrix.md`](../figma-connection/acceptance-matrix.md)

| US-005 (complete) | US-006 (this feature) |
|-------------------|----------------------|
| `PUT`/`DELETE` /figma/connection APIs | **No** API changes |
| Token vault, `figma-connector`, migrations | **No** changes |
| `FigmaConnectionForm` connect/disconnect | **Unchanged** — composition order only in Settings |
| Minimal connect-form success banner | Complemented by persistent `FigmaConnectionStatusPanel` |
| Partial `FigmaStatusCard` | Refactored to shared `FigmaConnectionStatus` |
| — | Validations GR-013 banner / connected indicator |
| — | Centralized `figma-status-messages.ts` copy |
| — | Unit + E2E status-only test coverage |

**Out of scope for US-006:** US-007 disconnect UX polish on status surfaces; US-008 URL submission enablement.

## Code Review Checklist — Token Security (T020)

- [x] `FigmaConnectionStatus` props accept only `FigmaConnectionData` metadata (`connected`, `status`, `lastVerifiedAt`)
- [x] No `personalAccessToken` prop or render path in status components
- [x] Unit tests assert DOM excludes sample PAT `figd_test_token`
- [x] E2E asserts no `figd_` pattern in `[role="status"]` regions after connect

## Manual Responsive Spot-Check (T032)

| Viewport | Surface | Check | Status |
|----------|---------|-------|--------|
| Mobile (&lt;640px) | Dashboard card | CTA stacks below copy; readable text | Manual |
| Tablet (640–1024px) | Settings panel | Panel + form stack cleanly | Manual |
| Desktop (&gt;1024px) | Validations banner | Banner full width above placeholder | Manual |

## E2E Configuration (T029)

- Playwright `webServer` spawns API with `FIGMA_CONNECTOR_MOCK=true` (`apps/web/playwright.config.ts`)
- Mock tokens: `figd_valid_*` succeed; `figd_invalid_*` fail
- Test user: `designer@test.com` / `password123`

## Regression Coverage

| Area | Test | Status |
|------|------|--------|
| US-005 connect form | `figma-connection.spec.ts` | Unchanged |
| US-006 status display | `figma-connection-status.spec.ts` | New |
| Unit status component | `figma-connection-status.test.tsx` | New |
