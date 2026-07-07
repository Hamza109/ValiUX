# Implementation Plan: View Figma Connection Status

**Branch**: `006-figma-connection-status` | **Date**: July 5, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/figma-connection-status/spec.md`

## Summary

Deliver persistent, read-only Figma connection status UX across dashboard, settings, and validations entry points (US-006). Users see active connection with `lastVerifiedAt`, disconnected empty-state guidance per GR-013, and never see token values (GR-033).

**US-005 vs US-006 boundary:** US-005 is **COMPLETE** — owns APIs, vault, connect form. US-006 is **frontend-only** — enhances existing surfaces, extracts shared status component, adds validations status — **no backend API or token storage changes**.

**Technical approach:**

- **Backend:** No changes — consume existing `GET /v1/figma/connection` (CONFIRMED US-005).
- **Frontend (Next.js):** Extract `FigmaConnectionStatus` presentational component; refactor `FigmaStatusCard` to use it; add `FigmaConnectionStatusPanel` for Settings; add status block to `ValidationsContent`; centralize copy in `apps/web/lib/figma-status-messages.ts`; extend `useFigmaConnection` only if error/retry helpers needed.
- **Tests:** Component unit tests (connected/disconnected/loading/error, no token in DOM); Playwright E2E for dashboard + validations guidance journeys with `FIGMA_CONNECTOR_MOCK=true`.
- **Docs:** `acceptance-matrix.md` mapping US-006 AC to tests; scope boundary note cross-referencing US-005.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 22 LTS (backend unchanged), React 19 / Next.js 15+ (frontend) — **CONFIRMED**

**Primary Dependencies**: TanStack Query v5, Axios, existing `useFigmaConnection` hook — **CONFIRMED**; no new packages

**Storage**: None — read-only client consumption of US-005 API — **CONFIRMED**

**Testing**: Vitest/Jest (frontend unit — match project web test setup), Playwright E2E — **CONFIRMED** US-005 pattern

**Target Platform**: Web application — responsive dashboard, settings, validations — **CONFIRMED** (GR-010)

**Project Type**: Monorepo (`apps/web` primary touch; `apps/api` read-only dependency) — **CONFIRMED**

**Performance Goals**: Status from TanStack Query cache; no additional API calls beyond existing `useFigmaConnection` query — **CONFIRMED**

**Constraints**: Do not modify Figma module, token vault, or connector; mock Figma in CI (`FIGMA_CONNECTOR_MOCK=true`); disconnect action stays in `FigmaConnectionForm` only

**Scale/Scope**: ~4–6 component files touched/created, 1 copy module, ~25–35 tasks, zero migrations

---

## Constitution Check

*GATE: Evaluated before design. Re-checked after design sections below.*

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic not in UI | GR-001 | **Pass** (planned) | Data via `useFigmaConnection`; presentational `FigmaConnectionStatus` | No fetch logic in status component |
| Reuse before creation | GR-003 | **Pass** (planned) | Extend `FigmaStatusCard`, `useFigmaConnection`, `figma-connection.service` | Extract shared status UI |
| Feature-based organization | GR-005 | **Pass** (planned) | `components/figma/`, `components/dashboard/`, `lib/` | Match existing web structure |
| Responsive design | GR-010 | **Pass** (planned) | Tailwind responsive classes on all surfaces | FR-015 |
| Loading states | GR-011 | **Pass** (planned) | Skeleton/spinner in status component | FR-008; existing `FigmaStatusCard` pattern |
| Error states | GR-012 | **Pass** (planned) | Error variant with retry via `refetch()` | FR-009 |
| Empty states | GR-013 | **Pass** (planned) | Disconnected guidance + Settings CTA | FR-005 — **US-006 owns this** |
| Accessibility | GR-014 | **Pass** (planned) | `role="status"`, `aria-live`, link text | FR-014 |
| Secure logging / no token in UI | GR-033 | **Pass** (planned) | Status renders metadata only; unit test asserts no token | FR-006 |
| Unit tests | GR-040 | **Pass** (planned) | Status component unit tests | FR-016 |
| E2E critical journey | GR-042 | **Pass** (planned) | Connected + disconnected E2E | FR-017 |
| Acceptance verified | GR-043 | **Pass** (planned) | Acceptance matrix | FR-018 |
| Anti-hallucination | GR-093 | **Pass** | CONFIRMED vs PROPOSED labeled | — |
| Evidence traceability | GR-094 | **Pass** | Requirement Coverage Matrix below | — |

**Post-design re-check:** No constitution violations. GR-013 fulfilled by US-006 (deferred from US-005). No backend changes — lowest risk MVP increment.

---

## Project Structure

### Documentation (this feature)

```text
specs/figma-connection-status/
├── spec.md              # Feature specification (input)
├── plan.md              # This file
├── tasks.md             # Task generator output
├── validation-report.md # Test validation output
└── acceptance-matrix.md # GR-043 mapping (polish)
```

### Source Code (repository root)

**Status:** US-005 **IMPLEMENTED**; US-006 gaps are frontend status surfaces (July 5, 2026 codebase inspection).

```text
ux-validator/
├── apps/
│   ├── api/
│   │   └── src/modules/figma/          # NO CHANGES — US-005 complete
│   └── web/
│       ├── components/
│       │   ├── figma/
│       │   │   └── FigmaConnectionStatus.tsx      # PROPOSED — shared presentational status
│       │   ├── dashboard/
│       │   │   └── FigmaStatusCard.tsx            # EXTEND — wrap FigmaConnectionStatus
│       │   ├── settings/
│       │   │   ├── FigmaConnectionForm.tsx        # UNCHANGED connect/disconnect (US-005)
│       │   │   └── FigmaConnectionStatusPanel.tsx # PROPOSED — persistent settings status
│       │   ├── validations/
│       │   │   └── ValidationsContent.tsx         # EXTEND — status banner / empty state
│       │   └── settings/
│       │       └── SettingsContent.tsx            # EXTEND — compose status panel + form
│       ├── hooks/
│       │   └── useFigmaConnection.ts              # CONFIRMED — reuse; optional error helper
│       ├── lib/
│       │   └── figma-status-messages.ts           # PROPOSED — GR-013 copy constants
│       ├── services/
│       │   └── figma-connection.service.ts        # CONFIRMED — getConnection only
│       └── tests/
│           ├── unit/figma-connection-status.test.tsx  # PROPOSED
│           └── e2e/figma-connection-status.spec.ts    # PROPOSED
└── packages/
    └── figma-connector/                             # NO CHANGES
```

**Structure Decision:** Frontend-only feature in `apps/web`. New `components/figma/` folder for cross-route reusable status UI per GR-005 feature organization.

---

## Complexity Tracking

No constitution violations. No new packages or API surface. Alternative (duplicate status markup in three pages) rejected — violates GR-003 and risks inconsistent states.

---

## Technical Approach

### Confirmed architecture

| Layer | Responsibility | US-006 change |
|-------|----------------|---------------|
| API `GET /figma/connection` | Return metadata | **None** — US-005 |
| `figma-connection.service.ts` | HTTP client | **None** — reuse `getConnection` |
| `useFigmaConnection` | TanStack Query + mutations | **Minimal** — expose `isError`, `error`, `refetch` if not already consumed |
| `FigmaConnectionStatus` | Presentational status UI | **New** — variants: `card`, `panel`, `banner` |
| Entry points | Compose status + page content | **Extend** dashboard, settings, validations |

### US-005 vs US-006 boundary (implementation)

| Capability | US-005 (complete) | US-006 (this plan) |
|------------|-------------------|---------------------|
| `PUT`/`DELETE` /figma/connection | Yes | **No** |
| Token vault / connector | Yes | **No** |
| Settings PAT form + disconnect button | Yes | **No** — form unchanged |
| Connect-form success banner | Yes (minimal) | Complemented by persistent status panel |
| Dashboard status card | Partial (`FigmaStatusCard`) | **Enhance** via shared component |
| Validations status / GR-013 guidance | No | **Yes** |
| Token in status UI | Never | Never (test enforced) |

### Component design

**`FigmaConnectionStatus`** (presentational)

- Props: `connection`, `isLoading`, `isError`, `onRetry?`, `variant: 'card' | 'panel' | 'banner'`, `showConnectLink?: boolean`
- Connected: green/emerald visual, "Connected" / "Active", formatted `lastVerifiedAt`
- Disconnected: amber/neutral, GR-013 copy, `Link` to `/settings`
- Loading: `aria-live="polite"` skeleton text
- Error: message + retry button calling `onRetry`
- **Never** accepts or renders `personalAccessToken`

**`FigmaStatusCard`**: Thin wrapper — `useFigmaConnection()` + `FigmaConnectionStatus variant="card"`

**`FigmaConnectionStatusPanel`**: Settings-specific wrapper — `variant="panel"`, placed in `SettingsContent` above form

**`ValidationsContent`**: Replace or augment `ProtectedPlaceholder` with connection-aware empty state — show `variant="banner"` when disconnected; compact connected indicator when active

### Data flow

```text
Settings connect/disconnect (US-005 FigmaConnectionForm)
        │
        ▼
useFigmaConnection mutations → setQueryData(['figma','connection'])
        │
        ▼
Dashboard / Settings panel / Validations (US-006)
        │
        └── useFigmaConnection query → FigmaConnectionStatus
```

### API contract (unchanged)

`GET /v1/figma/connection` response per `api-contract.md`:

```json
{
  "success": true,
  "data": {
    "connected": true,
    "status": "active",
    "lastVerifiedAt": "2026-07-03T09:00:00Z"
  }
}
```

Disconnected:

```json
{
  "success": true,
  "data": {
    "connected": false,
    "status": null,
    "lastVerifiedAt": null
  }
}
```

### Copy strategy (GR-013)

Centralize in `figma-status-messages.ts`:

| Key | Purpose |
|-----|---------|
| `STATUS_ACTIVE_TITLE` | "Connected to Figma" |
| `STATUS_ACTIVE_SUBTITLE` | "Last verified: {timestamp}" |
| `STATUS_DISCONNECTED_TITLE` | "Figma not connected" |
| `STATUS_DISCONNECTED_BODY` | Guidance to connect before validating |
| `STATUS_DISCONNECTED_CTA` | "Connect in Settings" |
| `STATUS_LOADING` | "Checking Figma connection…" |
| `STATUS_ERROR` | Fetch failure message |
| `VALIDATIONS_DISCONNECTED_HEADING` | Validations-specific GR-013 heading |

### Testing strategy

| Level | Scope | Tool |
|-------|-------|------|
| Unit | `FigmaConnectionStatus` render states; DOM has no token-like strings | Vitest + Testing Library (match `apps/web/tests/` convention) |
| E2E | Login → dashboard shows connected/disconnected; validations shows guidance; navigate Settings link | Playwright; seed user; mock API or `FIGMA_CONNECTOR_MOCK` |
| Manual | Visual regression on mobile breakpoint | GR-010 spot check |

**E2E scenarios:**

1. User with no connection → dashboard amber state + validations GR-013 block + Settings link works
2. User connects in Settings (US-005 flow) → dashboard updates to connected with timestamp
3. Inspect page source / DOM — no `figd_` or PAT in status regions

### Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Scope creep into US-005 connect API | Low | High | Plan explicitly no API tasks; code review guardrail |
| Duplicated status markup vs shared component | Medium | Medium | FR-010; single `FigmaConnectionStatus` |
| `FigmaStatusCard` partial impl masks gaps | Medium | Low | Gap analysis task; align all AC in acceptance matrix |
| Stale cache after disconnect in another tab | Low | Low | Query `staleTime` / refetch on window focus [optional] |
| E2E flakiness without mock | Medium | Medium | `FIGMA_CONNECTOR_MOCK=true`; test seed users |

---

## Implementation Phases

### Phase 1 — Foundation (copy + shared component)

- Create `figma-status-messages.ts`
- Create `FigmaConnectionStatus.tsx` with all visual states
- Unit tests for component

### Phase 2 — User Story 1: Active status (P1)

- Refactor `FigmaStatusCard` to use shared component
- Add Settings `FigmaConnectionStatusPanel`
- Wire `SettingsContent` composition
- Verify `lastVerifiedAt` formatting

### Phase 3 — User Story 2: Disconnected guidance (P1)

- GR-013 copy on dashboard card (enhance if needed)
- Validations page status / empty-state block
- Settings disconnected panel state

### Phase 4 — User Story 3: Token security (P1)

- Unit test: no token in rendered output
- E2E assertion on status DOM
- Code review checklist for GR-033

### Phase 5 — User Story 4: Consistency & errors (P2)

- Error state + `refetch` in status component
- Cross-page consistency test (connect in Settings → dashboard updates)
- Responsive pass on all three entry points

### Phase 6 — Polish

- `acceptance-matrix.md`
- E2E full journey spec
- Update handoff / scope boundary doc cross-ref to US-005

---

## Requirement Coverage Matrix

| Requirement | Phase | Component / Test |
|-------------|-------|------------------|
| FR-001 | 2 | `FigmaStatusCard` |
| FR-002 | 2 | `FigmaConnectionStatusPanel` |
| FR-003 | 3 | `ValidationsContent` |
| FR-004 | 2 | `FigmaConnectionStatus` connected variant |
| FR-005 | 3 | Disconnected variant + copy |
| FR-006 | 4 | Unit + E2E no-token tests |
| FR-007 | — | No API work |
| FR-008 | 1 | Loading variant |
| FR-009 | 5 | Error variant |
| FR-010 | 1 | Shared component |
| FR-011 | 1 | Hook + presentational split |
| FR-012 | 3 | Read-only disconnect display |
| FR-013 | 5 | E2E cache consistency |
| FR-014 | 1,5 | a11y attributes |
| FR-015 | 5 | Responsive classes |
| FR-016 | 1,4 | Unit tests |
| FR-017 | 4,6 | E2E tests |
| FR-018 | 6 | acceptance-matrix.md |
| FR-019 | — | Explicit exclusion |
| FR-020 | — | No URL submit UI |

---

## Planning Assumptions

| ID | Assumption | Classification |
|----|------------|----------------|
| PA-001 | US-005 GET endpoint stable and deployed in dev/test | **CONFIRMED** |
| PA-002 | `FigmaStatusCard` refactor is lower risk than parallel duplicate components | **CONFIRMED** — GR-003 |
| PA-003 | Validations status is a banner above existing placeholder — not replacing entire page | **CONFIRMED** — US-008 future |
| PA-004 | No sidebar global status indicator required for MVP AC | **CONFIRMED** — backlog AC silent |
| PA-005 | `FIGMA_CONNECTOR_MOCK=true` sufficient for E2E connect state setup | **CONFIRMED** — US-005 PA-010 |

---

## Dependencies

| Dependency | Status | Notes |
|------------|--------|-------|
| US-005 | **COMPLETE** | API + hook + form |
| US-003 | **IMPLEMENTED** | Protected routes |
| US-004 | **IMPLEMENTED** | User-scoped connection |

---

## Out of Scope (plan enforcement)

- Any file under `apps/api/src/modules/figma/` except documentation references
- `packages/figma-connector` changes
- `FigmaConnectionForm` connect/disconnect logic changes (unless import status panel only)
- URL input enablement on dashboard (US-008)
- US-007 disconnect UX enhancements

---

## Success Criteria Mapping

| Success Criterion | Verification |
|-------------------|--------------|
| SC-001 | acceptance-matrix + CI tests |
| SC-002 | E2E connected dashboard |
| SC-003 | E2E disconnected validations + dashboard |
| SC-004 | Unit + E2E no-token assertions |
| SC-005 | E2E connect → dashboard refresh |
| SC-006 | acceptance-matrix US-005 boundary section |
| SC-007 | No OQ-04 tasks in tasks.md |

---

## Open Questions (planning)

| ID | Question | Impact | Status |
|----|----------|--------|--------|
| OQ-06a | Distinct copy for `expired`/`revoked` status | Low | **Deferred** — treat as disconnected for MVP |

---

## Readiness

| Check | Status |
|-------|--------|
| Spec approved | **Yes** |
| Backend dependency complete | **Yes** (US-005) |
| Constitution gates evaluated | **Yes** |
| Testing strategy defined | **Yes** |
| US-005 boundary documented | **Yes** |
| Ready for task generator | **Yes** |
