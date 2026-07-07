# Implementation Plan: Submit Figma URL for Validation

**Branch**: `008-figma-url-submit` | **Date**: July 5, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/figma-url-submit/spec.md`

## Summary

Deliver the **MVP validation entry point**: authenticated users with an active Figma connection submit a **frame URL** (with `node-id`) on the dashboard; the system parses file/node IDs via the Figma connector abstraction, optionally verifies file accessibility with the stored PAT, persists a `validation_jobs` row in `queued` status, and returns **202 Accepted**. Invalid URLs, file-only URLs, auth failures, and disconnected state produce documented error codes. US-007 guards and connection infrastructure are **reused, not rebuilt**.

**US-008 vs US-009 vs US-035 boundary:**

| Story | Scope | US-008 action |
|-------|-------|---------------|
| US-007 | `FIGMA_NOT_CONNECTED` guards | **Reuse only** — verify regression |
| US-008 | Parse URL, validate, verify file access, create queued job, dashboard submit | **Net-new work** |
| US-009 | Frame picker for file-only URLs | **Out of scope** — reject with `FIGMA_FRAME_REQUIRED` |
| US-035 | Async pipeline worker and stages | **Out of scope** — job stays `queued` |
| US-036 | Job progress / poll UI | **Out of scope** — `GET :id` may stay 501 |

**File-only URL product decision:** Parse succeeds (`fileId` extracted) but submit returns **400 `FIGMA_FRAME_REQUIRED`** — no job row. US-009 will consume parser + error path for frame selection.

**Technical approach:**

- **Connector (`packages/figma-connector`):** Add `parseFigmaUrl(url)` pure function + `ParsedFigmaUrl` type; extend `FigmaConnector` interface with `verifyFileAccess(token, fileId)` (or `getFileMetadata`); implement in `FigmaConnectorImpl` + `MockFigmaConnector`; unit tests for URL variants and node-id normalization (`1-2` → `1:2`).
- **Shared types:** Add `INVALID_FIGMA_URL`, `FIGMA_FRAME_REQUIRED` to `api-errors.ts`; add `CreateValidationRequest`, `CreateValidationResponse` to `validation.ts`.
- **API (`apps/api`):** Add `CreateValidationDto` with `figmaUrl` validation; extend `ValidationService.createForUser(userId, dto)` — connection guard (existing) → parse → file-only reject → invalid reject → verify file via connector + vault PAT → repository create → 202 response; add `ValidationJobRepository.create()`; map Figma errors to HTTP exceptions; integration tests.
- **Web (`apps/web`):** Extend `validation.service.ts` with `createValidation(figmaUrl)`; add `useCreateValidation` mutation hook; update `DashboardHome.tsx` — remove coming-soon, wire mutation with loading/error/success; extend `figma-messages.ts` for new error codes; E2E submit flow.
- **Tests:** Parser unit (connector package); service unit (API); integration POST paths; E2E connected submit; acceptance matrix.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 22 LTS (API), React 19 / Next.js 15+ (web) — **CONFIRMED**

**Primary Dependencies**: NestJS (API), TanStack Query v5, Axios, `@ux-validator/figma-connector`, `@ux-validator/shared-types` — **CONFIRMED**

**Storage**: PostgreSQL `validation_jobs` — **CONFIRMED** (migration 003); no new migrations required if existing columns suffice

**Testing**: Vitest/Jest (unit), Jest integration (API), Playwright E2E with `FIGMA_CONNECTOR_MOCK=true` — **CONFIRMED**

**Target Platform**: Web dashboard primary submit surface — **CONFIRMED** (GR-010)

**Project Type**: Monorepo — `packages/figma-connector`, `packages/shared-types`, `apps/api`, `apps/web` — **CONFIRMED**

**Performance Goals**: Parse is in-process O(1); one Figma API call on submit for file verify — **CONFIRMED**

**Constraints**: URL parsing behind connector (ADR-002); mock Figma in CI; no pipeline worker; no frame picker

**Scale/Scope**: ~15–20 files touched, ~28 tasks, zero migrations (if repository create only)

---

## Constitution Check

*GATE: Evaluated before design. Re-checked after design sections below.*

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic not in UI | GR-001 | **Pass** (planned) | Parse/verify/create in API service + connector | Dashboard uses service + hook only |
| Reuse before creation | GR-003 | **Pass** (planned) | Extend connector, validation service, existing guards | No duplicate connection check |
| Feature-based organization | GR-005 | **Pass** (planned) | `modules/validation/`, `packages/figma-connector/` | Match existing modules |
| Loading states | GR-011 | **Pass** (planned) | Mutation `isPending` on submit button | FR-018 |
| Error states | GR-012 | **Pass** (planned) | Mapped API codes to dashboard messages | FR-019 |
| Input validation | GR-020 | **Pass** (planned) | DTO + parser + client empty check | FR-005, FR-008 |
| Consistent API errors | GR-021 | **Pass** (planned) | shared-types error codes | FR-015 |
| RBAC / ownership | GR-031 | **Pass** (planned) | `user_id` on job create | FR-009 |
| Secure logging / no token | GR-033 | **Pass** (planned) | PAT from vault server-side only | FR-027 |
| Unit tests | GR-040 | **Pass** (planned) | Parser + service unit tests | FR-022 |
| Integration tests | GR-041 | **Pass** (planned) | POST /validations integration spec | FR-023 |
| E2E critical journey | GR-042 | **Pass** (planned) | Dashboard submit E2E | FR-024 |
| Anti-hallucination | GR-093 | **Pass** | Boundaries explicit in spec | FR-025, FR-026 |
| Evidence traceability | GR-094 | **Pass** | Requirement Coverage Matrix below | — |

**Post-design re-check:** No constitution violations. Extends existing validation module and connector per ADR-002.

---

## Project Structure

### Documentation (this feature)

```text
specs/figma-url-submit/
├── spec.md
├── plan.md              # This file
├── tasks.md
├── validation-report.md
└── acceptance-matrix.md # Created during implementation
```

### Source Code (repository root)

```text
packages/figma-connector/src/
├── figma-connector.interface.ts    # MODIFY — ParsedFigmaUrl, parseFigmaUrl, verifyFileAccess
├── figma-url.parser.ts             # NEW — pure URL parse logic
├── figma-url.parser.spec.ts        # NEW
├── figma-connector.impl.ts         # MODIFY — verifyFileAccess
├── figma-connector.mock.ts         # MODIFY — mock parse + verify
├── figma-api.client.ts             # MODIFY — getFileMetadata helper
└── index.ts                        # MODIFY — exports

packages/shared-types/src/
├── api-errors.ts                   # MODIFY — INVALID_FIGMA_URL, FIGMA_FRAME_REQUIRED
└── validation.ts                   # MODIFY — CreateValidationRequest/Response

apps/api/src/modules/validation/
├── dto/create-validation.dto.ts    # NEW
├── validation.controller.ts        # MODIFY — @Body() dto, 202 response
├── validation.service.ts           # MODIFY — full create flow
└── validation.module.ts            # MODIFY — FigmaModule/connector if needed

apps/api/src/infrastructure/database/repositories/
└── validation-job.repository.ts    # MODIFY — create()

apps/api/test/integration/
└── validation-create.spec.ts       # NEW

apps/web/
├── services/validation.service.ts  # MODIFY — createValidation()
├── hooks/useCreateValidation.ts    # NEW
├── lib/figma-messages.ts           # MODIFY — new error messages
├── components/dashboard/DashboardHome.tsx  # MODIFY — wire mutation
└── tests/e2e/figma-url-submit.spec.ts      # NEW (or extend existing)
```

---

## Architecture & Data Flow

### Submit Flow (happy path)

```text
Dashboard form submit
  → useCreateValidation.mutate(figmaUrl)
  → POST /v1/validations { figmaUrl }
  → ValidationController.create(dto)
  → ValidationService.createForUser(userId, dto)
       1. figmaConnectionService.getStatus() — if !connected → 400 FIGMA_NOT_CONNECTED (US-007)
       2. parseFigmaUrl(dto.figmaUrl) — if invalid → 400 INVALID_FIGMA_URL
       3. if parsed.nodeId == null → 400 FIGMA_FRAME_REQUIRED
       4. token = vault.getToken(userId)
       5. connector.verifyFileAccess(token, parsed.fileId) — auth/file errors mapped
       6. repository.create({ userId, fileId, nodeId, url, status: 'queued' })
       7. return 202 { jobId, status, figmaFileId, figmaNodeId, pollUrl }
  → Client shows success; invalidates ['validations'] list query
```

### URL Parser (ADR-002)

Supported patterns (non-exhaustive — unit tests are source of truth):

| Pattern | Example | fileId | nodeId |
|---------|---------|--------|--------|
| Design URL + node-id | `figma.com/design/ABC/Title?node-id=1-2` | ABC | 1:2 |
| File URL + node-id | `figma.com/file/ABC/Title?node-id=10-20` | ABC | 10:20 |
| Design branch URL | `figma.com/design/BRANCH/Title?node-id=1-2` | BRANCH | 1:2 |
| File-only (no node-id) | `figma.com/design/ABC/Title` | ABC | null → reject at submit |

Reject: non-HTTPS, wrong host, `/board/`, `/make/`, missing file key segment.

### Error Mapping

| Condition | HTTP | Code |
|-----------|------|------|
| Not connected | 400 | `FIGMA_NOT_CONNECTED` |
| Parse failure | 400 | `INVALID_FIGMA_URL` |
| File-only URL | 400 | `FIGMA_FRAME_REQUIRED` |
| Figma 403/401 | 401 | `FIGMA_AUTH_FAILED` |
| Figma 404 file | 404 | `FIGMA_FILE_NOT_FOUND` |
| Figma 5xx / network | 502 | `FIGMA_API_ERROR` |
| Success | 202 | — |

---

## Components

### Backend

| Component | Responsibility |
|-----------|----------------|
| `figma-url.parser.ts` | Pure parse; export from connector package |
| `CreateValidationDto` | class-validator: required string, max length, trim |
| `ValidationService.createForUser` | Orchestrate guard → parse → verify → persist |
| `ValidationJobRepository.create` | Insert queued job |
| `FigmaConnector.verifyFileAccess` | GET file metadata via PAT |

### Frontend

| Component | Responsibility |
|-----------|----------------|
| `validation.service.createValidation` | Axios POST |
| `useCreateValidation` | TanStack mutation + query invalidation |
| `DashboardHome` | Form submit, loading, error/success states |
| `figma-messages.ts` | User copy for all validation error codes |

---

## Requirement Coverage Matrix

| FR | Plan element | Phase |
|----|--------------|-------|
| FR-001–FR-004 | `figma-url.parser.ts`, interface, unit tests | 1 |
| FR-005–FR-010 | DTO, service, repository, controller 202 | 2 |
| FR-011–FR-014 | `verifyFileAccess`, error mapping | 2 |
| FR-015–FR-016 | shared-types | 1 |
| FR-006 | Existing guard — regression test only | 2 |
| FR-017–FR-020 | Web service, hook, DashboardHome | 3 |
| FR-021 | Mock connector updates | 1 |
| FR-022–FR-024 | Test tasks | 1–4 |
| FR-025–FR-027 | Out of scope guardrails in tasks | all |

---

## Testing Strategy

| Layer | Scope | Tool |
|-------|-------|------|
| Unit | URL parser variants, node-id normalization, invalid URLs | Vitest/Jest in `figma-connector` |
| Unit | ValidationService error mapping (mocked deps) | Jest API |
| Unit | Dashboard submit states, message mapping | Vitest web |
| Integration | POST 202, 400 invalid, 400 frame required, 400 not connected, 401 auth | Jest + test DB + mock connector |
| E2E | Connect → paste frame URL → success message | Playwright + mock |
| Regression | US-007 not-connected guard still works | Integration |

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Figma URL format drift | Parse failures for valid links | Comprehensive parser unit tests; document supported patterns |
| Branch URL file key ambiguity | Wrong fileId | Follow Figma MCP URL parsing rules; test branch URLs |
| File verify adds latency | Slow submit | Single lightweight GET; loading state on client |
| `GET :id` still 501 after 202 | User confusion | Success copy sets expectation "queued"; US-036 follow-up |
| Duplicate jobs on double-click | Multiple queued rows | Disable submit while pending (GR-011) |
| PAT expired between connect and submit | 401 on submit | Clear `FIGMA_AUTH_FAILED` message + reconnect CTA |

---

## Implementation Phases

### Phase 1 — Connector & Shared Types (Foundation)

Add parser, types, mock support, parser unit tests, shared error codes.

### Phase 2 — API Job Creation

DTO, repository create, service orchestration, controller 202, connector file verify, integration tests.

### Phase 3 — Dashboard Integration

Service, mutation hook, DashboardHome wiring, message mapping, web unit tests.

### Phase 4 — E2E, Regression & Documentation

E2E submit flow, US-007 regression, acceptance matrix, secure-logging spot-check.

---

## Dependencies

| Dependency | Status | Notes |
|------------|--------|-------|
| US-005 Figma connect | COMPLETE | Connector, vault |
| US-006 Connection status | COMPLETE | Status card |
| US-007 Submit guards | COMPLETE | Extend POST handler |
| validation_jobs schema | COMPLETE | No migration |
| FigmaModule DI in ValidationModule | VERIFY | May need import for connector + vault |

---

## Planning Assumptions

- **PA-001**: `ValidationModule` can inject `FigmaConnectionService`, token vault, and `FIGMA_CONNECTOR` via existing Figma module exports.
- **PA-002**: Job `status` value `queued` matches PROPOSED schema enum/string in database.
- **PA-003**: API global prefix `/v1` applies; client `api.ts` baseURL already configured.

---

## Open Questions (Planning)

| ID | Question | Impact | Status |
|----|----------|--------|--------|
| OQ-08 | Exact Figma REST endpoint for file verify | Implementation detail | Non-blocking — use `GET /v1/files/{fileKey}` |

---

## Evidence & Traceability

| Source | Reference |
|--------|-----------|
| Spec | `specs/figma-url-submit/spec.md` |
| API contract | `docs/architecture/api-contract.md` § POST /validations |
| ADR-002 | Figma connector abstraction |
| ADR-001 | Async job model (queued only in US-008) |
| Database | `docs/architecture/database-schema.md` § validation_jobs |
| Baseline | `validation.service.ts`, `figma-connector.interface.ts`, `DashboardHome.tsx` |
