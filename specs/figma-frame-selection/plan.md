# Implementation Plan: Select Target Frame and Preview Figma Screenshot

**Branch**: `009-figma-frame-selection` | **Date**: July 5, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/figma-frame-selection/spec.md`

## Summary

Deliver **frame selection for file-only Figma URLs** with **Figma-rendered preview thumbnails** as display-only confirmation aids. When an authenticated user submits a file URL without `node-id`, the dashboard loads frames via a new **`GET /figma/files/{fileId}/frames`** endpoint, presents an inline picker (name, page, thumbnail), and on confirmation submits `POST /validations` with a resolved frame URL/node ID — creating a `queued` job identical to the US-008 frame-URL path. Preview failures are non-blocking. US-008 frame-URL direct submit remains unchanged.

**US-009 vs US-008 vs US-035 boundary:**

| Story | Scope | US-009 action |
|-------|-------|---------------|
| US-008 | Parse URL; frame URL → 202 queued job | **Reuse** parse, job create, guards; **extend** dashboard for file-only intercept |
| US-009 | Frame picker + previews for file-only URLs | **Net-new work** |
| US-035 | Async pipeline worker | **Out of scope** — job stays `queued` |
| US-036 | Job progress / poll UI | **Out of scope** — inline preview on success only |

**OQ-07 resolution (implemented in this plan):**

- Discovery: pages → direct `FRAME` children
- API: `GET /figma/files/{fileId}/frames`
- Previews: Figma Images API batched server-side
- UX: inline picker step in `DashboardHome` flow
- Errors: `FIGMA_NO_FRAMES` when empty; preview failure non-blocking

**Technical approach:**

- **Connector (`packages/figma-connector`):** Add `listTopLevelFrames(token, fileId)` returning `FigmaFrameSummary[]`; add `getFramePreviewUrls(token, fileId, nodeIds[])` returning `Map<nodeId, url | null>`; extend `fetchFigmaFile` or add `fetchFigmaFileDocument` returning parsed document JSON; implement in `FigmaConnectorImpl` + `MockFigmaConnector`; unit tests for traversal and normalization.
- **Shared types:** Add `FIGMA_NO_FRAMES`; add `FigmaFrameSummary`, `ListFigmaFramesResponse` in `packages/shared-types`.
- **API (`apps/api`):** New `FigmaFramesController` or extend `FigmaModule` with `GET /figma/files/:fileId/frames` — connection guard → vault PAT → connector list frames → optional preview URLs → response; map errors; integration tests.
- **Web (`apps/web`):** Add `figma-frames.service.ts` + `useFigmaFrames` query hook; new `FramePicker` component; update `DashboardHome.tsx` — detect file-only via `parseFigmaUrl`, show picker step, confirm → construct frame URL → `useCreateValidation`; preview on success state; E2E file-only flow.
- **Tests:** Connector unit; API integration; dashboard E2E; US-008 frame URL regression.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 22 LTS (API), React 19 / Next.js 15+ (web) — **CONFIRMED**

**Primary Dependencies**: NestJS (API), TanStack Query v5, Axios, `@ux-validator/figma-connector`, `@ux-validator/shared-types` — **CONFIRMED**

**Storage**: No new migrations — frame data transient; jobs use existing `validation_jobs` — **CONFIRMED**

**Testing**: Vitest/Jest (unit), Jest integration (API), Playwright E2E with `FIGMA_CONNECTOR_MOCK=true` — **CONFIRMED**

**Target Platform**: Web dashboard — inline frame picker on submit flow — **CONFIRMED** (GR-010)

**Project Type**: Monorepo — `packages/figma-connector`, `packages/shared-types`, `apps/api`, `apps/web` — **CONFIRMED**

**Performance Goals**: One file document fetch + one batched Images API call per picker load; loading states required — **CONFIRMED** (GR-011)

**Constraints**: Previews display-only (BRD §4); PAT server-side; mock Figma in CI; no pipeline worker

**Scale/Scope**: ~20–25 files touched, ~32 tasks, zero migrations

---

## Constitution Check

*GATE: Evaluated before design. Re-checked after design sections below.*

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic not in UI | GR-001 | **Pass** (planned) | Frame discovery in connector + API; dashboard uses service + hooks | No inline Figma API calls |
| Reuse before creation | GR-003 | **Pass** (planned) | Extend connector, validation flow, connection guards | Reuse `parseFigmaUrl`, `POST /validations` |
| Feature-based organization | GR-005 | **Pass** (planned) | `modules/figma/`, `components/dashboard/` | Match existing modules |
| Loading states | GR-011 | **Pass** (planned) | Frames query loading; submit pending | FR-019 |
| Error states | GR-012 | **Pass** (planned) | `FIGMA_NO_FRAMES`, mapped messages | FR-023 |
| Input validation | GR-020 | **Pass** (planned) | fileId param validation | FR-010 |
| Consistent API errors | GR-021 | **Pass** (planned) | shared-types codes | FR-012 |
| RBAC / ownership | GR-031 | **Pass** (planned) | Auth + user's PAT only | FR-003 |
| Secure logging / no token | GR-033 | **Pass** (planned) | PAT vault server-side | FR-033 |
| Unit tests | GR-040 | **Pass** (planned) | Frame traversal unit tests | FR-028 |
| Integration tests | GR-041 | **Pass** (planned) | GET frames integration | FR-029 |
| E2E critical journey | GR-042 | **Pass** (planned) | File-only → picker → job | FR-030 |
| Anti-hallucination | GR-093 | **Pass** | Boundaries explicit | FR-031, FR-032 |
| Evidence traceability | GR-094 | **Pass** | Requirement Coverage Matrix | — |

**Post-design re-check:** No constitution violations. Extends Figma module and connector per ADR-002.

---

## Project Structure

### Documentation (this feature)

```text
specs/figma-frame-selection/
├── spec.md
├── plan.md              # This file
├── tasks.md
└── validation-report.md
```

### Source Code (repository root)

```text
packages/figma-connector/src/
├── figma-connector.interface.ts    # MODIFY — FigmaFrameSummary, listTopLevelFrames, getFramePreviewUrls
├── figma-frame.discovery.ts        # NEW — document traversal, FRAME filter
├── figma-frame.discovery.spec.ts   # NEW
├── figma-api.client.ts             # MODIFY — fetchFileDocument, fetchFrameImages
├── figma-connector.impl.ts         # MODIFY — implement new methods
├── figma-connector.mock.ts         # MODIFY — fixture frames + previews
└── index.ts                        # MODIFY — exports

packages/shared-types/src/
├── api-errors.ts                   # MODIFY — FIGMA_NO_FRAMES
└── figma-frames.ts                 # NEW — FigmaFrameSummary, ListFigmaFramesResponse

apps/api/src/modules/figma/
├── figma-frames.controller.ts      # NEW — GET /figma/files/:fileId/frames
├── figma-frames.service.ts         # NEW — orchestration
└── figma.module.ts                 # MODIFY — register controller/service

apps/api/test/integration/
└── figma-frames.spec.ts            # NEW

apps/web/
├── services/figma-frames.service.ts    # NEW
├── hooks/useFigmaFrames.ts             # NEW
├── components/dashboard/FramePicker.tsx # NEW
├── components/dashboard/DashboardHome.tsx # MODIFY — picker flow
├── lib/figma-messages.ts               # MODIFY — FIGMA_NO_FRAMES message
└── lib/figma-url-utils.ts              # NEW (optional) — buildFrameUrl helper

apps/web/tests/e2e/
└── figma-frame-selection.spec.ts       # NEW
```

---

## Complexity Tracking

No constitution violations requiring justification. Frame discovery adds connector complexity but aligns with ADR-002 (Figma logic in connector package).

---

## Technical Approach

### Confirmed architecture

- Monorepo with NestJS API, Next.js web, shared `figma-connector` package (ADR-002).
- US-008 `parseFigmaUrl`, `POST /validations`, connection guards operational.
- PAT retrieved from token vault server-side (US-005).

### Proposed architecture

1. **Frame discovery algorithm** (`figma-frame.discovery.ts`):
   - Input: Figma file document JSON (`document.children` pages).
   - For each page (CANVAS): iterate `children`; collect nodes where `type === 'FRAME'`.
   - Output: `{ id: node.id, name: node.name, pageName: page.name }`.
   - Normalize IDs to colon form for API consistency.

2. **Preview fetch** (`figma-api.client.ts`):
   - Call `GET /v1/images/{file_key}?ids={comma-separated}&format=png&scale=1`.
   - Merge URLs into frame list; on failure log server-side (no PAT) and omit `previewUrl`.

3. **API endpoint**:
   - `GET /v1/figma/files/:fileId/frames`
   - Guards: JWT auth, Figma connected, valid fileId format.
   - Returns `{ frames: FigmaFrameSummary[] }` or 404 `FIGMA_NO_FRAMES`.

4. **Dashboard flow**:
   - On submit: `parseFigmaUrl(url)`.
   - If `nodeId !== null` → existing `useCreateValidation` (US-008).
   - If `nodeId === null` → set picker state with `fileId`, fetch frames, render `FramePicker`.
   - On confirm: build URL `${baseFileUrl}?node-id=${id.replace(':', '-')}` → `createValidation`.
   - Success: show queued message + selected preview thumbnail.

### Missing evidence

- Exact Figma document depth needed — **Not verified**; plan assumes full file GET returns page children (OQ-10).
- Figma Images API batch size limit — **Not verified**; plan batches in chunks of 50 if needed.

---

## Architecture Impact

| Area | Impact | Evidence |
|------|--------|----------|
| Frontend | New `FramePicker` component; `DashboardHome` multi-step submit | Spec FR-017–FR-024 |
| Backend | New frames endpoint + service | Spec FR-009 |
| Database | None | No new entities |
| Infrastructure | None | Uses existing Figma API |
| AI Components | None | Previews not analyzed (FR-032) |

---

## Components

| Component | Action | Responsibility |
|-----------|--------|----------------|
| `figma-frame.discovery.ts` | **Create** | Pure frame extraction from document JSON |
| `figma-api.client.ts` | **Modify** | File document fetch; Images API |
| `FigmaConnector` interface | **Modify** | `listTopLevelFrames`, `getFramePreviewUrls` |
| `FigmaFramesService` (API) | **Create** | Orchestrate list + previews |
| `FigmaFramesController` | **Create** | HTTP layer |
| `figma-frames.service.ts` (web) | **Create** | Axios GET frames |
| `useFigmaFrames` | **Create** | TanStack Query hook |
| `FramePicker` | **Create** | Selectable list UI with thumbnails |
| `DashboardHome` | **Modify** | File-only intercept + picker step |
| `shared-types` | **Modify** | Types + `FIGMA_NO_FRAMES` |

---

## Data Model Changes

**None.** Frame summaries are transient API responses. Validation jobs use existing schema with `figma_node_id` populated after selection.

---

## API Design

### `GET /figma/files/{fileId}/frames`

**Auth**: Bearer JWT + active Figma connection

**Path params**:

| Param | Validation |
|-------|------------|
| `fileId` | Non-empty string; alphanumeric Figma file key |

**Response 200**:

```json
{
  "frames": [
    {
      "id": "1:234",
      "name": "Login Screen",
      "pageName": "Mobile",
      "previewUrl": "https://figma-alpha-api.s3.us-west-2.amazonaws.com/..."
    }
  ]
}
```

**Errors**:

| Code | HTTP | When |
|------|------|------|
| `FIGMA_NOT_CONNECTED` | 400 | No active connection |
| `FIGMA_AUTH_FAILED` | 401 | PAT invalid |
| `FIGMA_FILE_NOT_FOUND` | 404 | File inaccessible |
| `FIGMA_NO_FRAMES` | 404 | Zero top-level frames |
| `FIGMA_API_ERROR` | 502 | Upstream failure |

**Validation**: Reuse US-008 Figma error mapping patterns.

### `POST /validations` (unchanged)

Frame picker submits constructed frame URL — no request body changes.

---

## UI / UX Changes

| Screen | Change |
|--------|--------|
| Dashboard submit | File-only URL opens inline frame picker below URL field |
| Frame picker | Scrollable grid/list: thumbnail (or placeholder), frame name, page name; Select + Cancel |
| Success state | Queued message + selected frame preview thumbnail |
| Errors | `FIGMA_NO_FRAMES`, connection, auth errors inline |

**Accessibility**: Keyboard-selectable frames; `alt={frame.name}` on thumbnails; `aria-live` for errors (GR-014).

**Responsive**: Single column on mobile; grid on tablet/desktop (GR-010).

---

## Security Considerations

- **Authentication**: JWT required on frames endpoint (GR-030).
- **Authorization**: User's PAT scopes file access — no cross-user fileId access (GR-031).
- **Input validation**: Sanitize fileId path param (GR-020).
- **Sensitive data**: PAT never in response or logs (GR-033).
- **Preview URLs**: Ephemeral Figma CDN URLs — no persistence as analysis artifacts (FR-032).

---

## Performance Considerations

- Batch Images API requests (single call when ≤50 frames).
- Show skeleton/loading during frames fetch (GR-011).
- Do not prefetch full file on dashboard until file-only URL detected.
- No caching layer in MVP — re-fetch on picker open acceptable.

---

## Testing Strategy

### Unit Tests

- Frame discovery: multiple pages, mixed node types, empty pages, ID normalization.
- Preview merge: success, partial failure, total failure.
- URL builder: file URL + node ID → frame URL.

### Integration Tests

- `GET /figma/files/:fileId/frames` — 200 with frames, 404 no frames, 400 not connected, 401 auth failed.
- Regression: `POST /validations` frame URL unchanged.

### End-to-End Tests

- File-only URL → picker → select → queued success with preview visible.
- Preview unavailable — text selection still works.
- Frame URL direct submit — no picker (US-008 regression).

### Acceptance Tests

- Map all US-009 acceptance criteria to test cases in acceptance matrix (implementation phase).

### Regression Tests

- US-008 frame URL submit, invalid URL, not connected paths.

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Large files return hundreds of frames | MEDIUM | Scrollable UI; optional future pagination (OQ-09) |
| Figma file GET payload size | MEDIUM | Request minimal depth if API supports; traverse only pages |
| Images API rate limits | MEDIUM | Batch requests; graceful preview omission |
| Top-level-only rule misses nested frames | LOW | Document in error copy; user can paste frame URL |
| Preview URL expiry during long sessions | LOW | Re-open picker refreshes URLs |

---

## Dependencies

**Internal**: US-008 (parse, submit), US-005 (connector, vault), US-007 (guards)

**External**: Figma REST API `GET /v1/files/{key}`, `GET /v1/images/{key}`

**Third-party**: None new

---

## Implementation Phases

### Phase 1 — Connector Frame Discovery & Previews (P1)

Extend figma-connector with discovery logic, document fetch, Images API, mock fixtures, unit tests.

### Phase 2 — API Frames Endpoint (P1)

Shared types, `FIGMA_NO_FRAMES`, controller, service, integration tests.

### Phase 3 — Dashboard Frame Picker (P1)

Web service, hook, `FramePicker`, `DashboardHome` flow, messages, E2E.

### Phase 4 — Polish & Regression (P1)

US-008 regression, accessibility pass, api-contract.md update, secure logging audit.

---

## Evidence Reviewed

| Artifact | Path |
|----------|------|
| Feature spec | `specs/figma-frame-selection/spec.md` |
| US-009 backlog | `docs/backlog/user-stories.md` |
| US-008 spec/plan | `specs/figma-url-submit/` |
| Constitution | `.specify/memory/constitution.md` |
| API contract | `docs/architecture/api-contract.md` |
| Codebase | `validation.service.ts`, `DashboardHome.tsx`, `figma-connector.interface.ts`, `figma-api.client.ts` |

---

## Planning Assumptions

- **PA-001**: Figma file GET returns page nodes with FRAME children without extra depth param [ASSUMPTION: verify in Phase 1 spike].
- **PA-002**: Images API accepts up to 50 node IDs per request [ASSUMPTION: batch if exceeded].
- **PA-003**: Client-side file-only detection avoids unnecessary `FIGMA_FRAME_REQUIRED` API round-trip [ASSUMPTION: preferred UX].
- **PA-004**: `figma.module.ts` exists or frames nest under existing Figma connection module [ASSUMPTION: verify path in Phase 2].

---

## Open Questions

| ID | Question | Status |
|----|----------|--------|
| OQ-09 | Frame count pagination threshold | Open (non-blocking) |
| OQ-10 | Figma file API depth parameter | Open (non-blocking) |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Evidence | Status |
| -------------- | ---------------------- | -------- | ------ |
| FR-001 | `figma-frame.discovery.ts` traversal | Spec OQ-07 | Planned |
| FR-002 | Frame DTO fields in response | Spec FR-002 | Planned |
| FR-003 | Vault PAT in API service | US-005 pattern | Planned |
| FR-004 | 404 `FIGMA_NO_FRAMES` | API service | Planned |
| FR-005 | `fetchFrameImages` in client | Figma Images API | Planned |
| FR-006 | Merge previewUrl into response | FigmaFramesService | Planned |
| FR-007 | No analysis pipeline hook | Out of scope guard | Planned |
| FR-008 | Partial preview failure handling | Service try/catch per batch | Planned |
| FR-009 | `GET /figma/files/:fileId/frames` | Controller | Planned |
| FR-010 | DTO + connection guard | Controller | Planned |
| FR-011 | Reuse error mapper | US-008 pattern | Planned |
| FR-012 | `api-errors.ts` | shared-types | Planned |
| FR-013 | POST /validations unchanged contract | US-008 | Planned |
| FR-014 | `buildFrameUrl` helper | web lib | Planned |
| FR-015 | useCreateValidation after confirm | US-008 hook | Planned |
| FR-016 | Direct submit for node-id URLs | DashboardHome branch | Planned |
| FR-017 | Client parse intercept | DashboardHome | Planned |
| FR-018 | figma-frames.service + hook | web services | Planned |
| FR-019 | Query loading UI | FramePicker | Planned |
| FR-020 | Thumbnail + metadata list | FramePicker | Planned |
| FR-021 | Preview unavailable UI | FramePicker | Planned |
| FR-022 | Success preview display | DashboardHome | Planned |
| FR-023 | figma-messages mapping | web lib | Planned |
| FR-024 | Cancel button | FramePicker | Planned |
| FR-025 | Query invalidation | useCreateValidation | Planned |
| FR-026 | shared-types figma-frames.ts | packages | Planned |
| FR-027 | Mock connector fixtures | mock | Planned |
| FR-028 | discovery.spec.ts | connector | Planned |
| FR-029 | figma-frames.spec.ts | API integration | Planned |
| FR-030 | E2E spec | web/tests/e2e | Planned |
| FR-031 | No worker code | boundary | Planned |
| FR-032 | No screenshot analysis | boundary | Planned |
| FR-033 | Secure logging audit task | polish phase | Planned |
