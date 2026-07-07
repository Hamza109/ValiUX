# Implementation Plan: Connect Figma API Credentials

**Branch**: `005-figma-connection` | **Date**: July 4, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/figma-connection/spec.md`

## Summary

Enable authenticated Product Designers to connect, update, and disconnect Figma Personal Access Tokens (PAT) via Settings and `/figma/connection` API endpoints (US-005). The system verifies tokens against the Figma REST API (`GET /v1/me`), stores them encrypted at rest (never plaintext), and returns connection metadata only — never the secret value.

**OQ-04 MVP resolution:** User-provided PAT model; platform-managed OAuth deferred. Encrypted-at-rest storage with env-managed key in `token_vault_ref` column (NA-001).

**US-005 vs US-006 boundary:** US-005 owns connect/update/delete credential flows and minimal `GET /figma/connection` for connect-flow feedback; US-006 owns persistent status display and empty-state guidance (GR-013).

**Technical approach:**

- **Package (`packages/figma-connector`):** New ADR-002 adapter with `verifyConnection(token)` calling Figma REST API; mockable for tests.
- **Database:** Migration `004_create_figma_connections.sql` per `database-schema.md`; TypeORM entity + repository; one connection per user (`user_id` UNIQUE).
- **Backend (NestJS):** `FigmaConnectionService` orchestrates validation → verify → encrypt → persist; `TokenVaultService` for encrypt/decrypt at rest; replace `FigmaController` 501 stubs with real GET/PUT/DELETE; wire `@CurrentUser()` + `@Roles('user')`.
- **Frontend (Next.js):** Replace Settings placeholder with PAT connect form; `figma-connection.service.ts` + `useFigmaConnection` TanStack Query mutations; loading/error states; extend Axios interceptor to preserve session on `FIGMA_AUTH_FAILED` (distinct from JWT `UNAUTHORIZED`).
- **Shared types:** `FigmaConnectionResponse`, error codes `FIGMA_AUTH_FAILED`, `FIGMA_TOKEN_INVALID`.
- **Tests:** Unit (PAT validation, encryption, connector mock); integration (connect success, auth failure, token non-exposure, disconnect); E2E Settings connect journey.

---

## Technical Context

**Language/Version**: TypeScript strict mode — Node.js 22 LTS (backend), React 19 / Next.js 15+ (frontend) — **CONFIRMED** per US-001/US-003

**Primary Dependencies**: NestJS 11, TypeORM, `@nestjs/jwt`, Next.js App Router, TanStack Query v5, Axios, class-validator — **CONFIRMED**; `fetch` or lightweight HTTP client for Figma REST in `packages/figma-connector` — **PROPOSED**

**Storage**: PostgreSQL 16+ — **CONFIRMED**; new table `figma_connections` (PROPOSED → US-005 implements)

**Testing**: Jest (backend unit), Supertest (integration — **CONFIRMED** US-003/US-004 harness), Playwright (E2E) — **CONFIRMED**

**Target Platform**: Web application — **CONFIRMED** (GR-010)

**Project Type**: Monorepo (`apps/web` + `apps/api` + `packages/shared-types` + `packages/figma-connector`) — **CONFIRMED** structure; `figma-connector` package **PROPOSED**

**Performance Goals**: `GET /figma/connection` < 500ms with no external Figma call (GR-051); `PUT /figma/connection` loading state required during verification (GR-011); connect round-trip numeric target **NEEDS CLARIFICATION** (OQ-04a)

**Constraints**: PAT never in responses/logs (GR-033); encrypted at rest (GR-032); ownership via JWT `sub` (GR-031); build on US-003 auth — do not re-scaffold JWT/AuthGuard

**Scale/Scope**: Figma credential lifecycle — 1 new package, 1 migration, 1 entity, 1 repository, 2 backend services, controller replacement, Settings UI, ~30–40 tasks

---

## Constitution Check

*GATE: Evaluated before design. Re-checked after design sections below.*

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic not in UI | GR-001 | **Pass** (planned) | `FigmaConnectionService` + `figma-connection.service.ts`; Settings form delegates to hook | UI only renders form state |
| Single responsibility | GR-002 | **Pass** (planned) | Connector = Figma API; Vault = encryption; Service = orchestration | ADR-002 separation |
| Reuse before creation | GR-003 | **Pass** (planned) | Extend `@CurrentUser()`, `AuthGuard`, `ValidationPipe`, TanStack Query patterns | No parallel auth/token system |
| No circular dependencies | GR-004 | **Pass** (planned) | `figma-connector` has no NestJS deps; API imports package | Package stays framework-agnostic |
| Feature-based organization | GR-005 | **Pass** (planned) | `modules/figma/`; `packages/figma-connector/` | Match `implementation-guidelines.md` |
| Loading states | GR-011 | **Pass** (planned) | Connect form shows pending during PUT | FR-016, US-1 AC3 |
| Meaningful errors | GR-012 | **Pass** (planned) | `FIGMA_AUTH_FAILED`, `FIGMA_TOKEN_INVALID` user-safe messages | FR-006, FR-007 |
| Empty states | GR-013 | **Deferred** | US-006 owns persistent empty-state guidance | NA-005 scope boundary |
| WCAG AA | GR-014 | **Pass** (planned) | Labeled PAT input, `aria-live` on errors, loading announced | FR-016 NFR |
| Input validation | GR-020 | **Pass** (planned) | DTO + service validation before Figma call | FR-003 |
| Consistent API responses | GR-021 | **Pass** (planned) | Success envelope via `ResponseEnvelopeInterceptor` | Existing pattern |
| No unhandled exceptions | GR-022 | **Pass** (planned) | Map Figma/upstream errors in service | Edge: Figma unavailable |
| API documentation | GR-023 | **Pass** (planned) | OpenAPI on GET/PUT/DELETE `/figma/connection` | FR-018 |
| Auth on protected resources | GR-030 | **Pass** (CONFIRMED) | Global `AuthGuard`; Figma routes not `@Public()` | CF-001 |
| Authorization enforcement | GR-031 | **Pass** (planned) | All reads/writes scoped to `@CurrentUser().sub` | FR-008 |
| Secret management | GR-032 | **Pass** (planned) | Encrypted `token_vault_ref`; env key; not in source control | FR-009, NA-001 |
| Secure logging | GR-033 | **Pass** (planned) | Redact PAT in logs; no Authorization header logging | FR-010, FR-011 |
| Unit tests | GR-040 | **Pass** (planned) | Validation, vault, connector, service specs | FR-019 |
| Integration tests | GR-041 | **Pass** (planned) | Connect/disconnect matrix with mocked Figma | FR-020 |
| E2E critical journey | GR-042 | **Pass** (planned) | Settings PAT submit → active confirmation | FR-021 |
| Acceptance verified | GR-043 | **Pass** (planned) | SC-001–SC-007 mapped | Requirement Coverage Matrix |
| Anti-hallucination | GR-093 | **Pass** | CONFIRMED vs PROPOSED labeled | — |
| Evidence traceability | GR-094 | **Pass** | Requirement Coverage Matrix; Evidence Reviewed | — |

**Post-design re-check:** No constitution violations. GR-013 empty-state guidance explicitly deferred to US-006 (NA-005). New `packages/figma-connector` justified by ADR-002 — not an avoidable complexity.

---

## Project Structure

### Documentation (this feature)

```text
specs/figma-connection/
├── spec.md              # Feature specification (input)
├── plan.md              # This file
├── tasks.md             # Task generator output (not created by plan)
└── review-report.md     # PR readiness output (future)
```

### Source Code (repository root)

**Status:** US-001/US-003/US-004 auth foundation **IMPLEMENTED**; US-005 gaps identified via codebase inspection (July 4, 2026).

```text
ux-validator/
├── infra/
│   ├── migrations/
│   │   ├── 001_create_users_roles.sql              # CONFIRMED
│   │   ├── 002_create_token_revocations.sql        # CONFIRMED
│   │   ├── 003_create_validation_jobs_reports.sql  # CONFIRMED (US-004)
│   │   └── 004_create_figma_connections.sql        # PROPOSED — US-005
│   └── seeds/
│       └── dev-test-user.sql                       # CONFIRMED — designer@test.com
├── packages/
│   ├── shared-types/
│   │   └── src/
│   │       ├── api-errors.ts                       # EXTEND — FIGMA_* codes
│   │       └── figma.ts                            # PROPOSED — connection DTOs
│   └── figma-connector/                            # PROPOSED — ADR-002
│       ├── src/
│       │   ├── figma-connector.interface.ts
│       │   ├── figma-api.client.ts
│       │   ├── figma-connector.impl.ts
│       │   └── index.ts
│       ├── package.json
│       └── tsconfig.json
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── common/
│   │   │   │   ├── decorators/current-user.decorator.ts  # CONFIRMED
│   │   │   │   ├── guards/auth.guard.ts                  # CONFIRMED
│   │   │   │   └── services/token-vault.service.ts       # PROPOSED — encrypt/decrypt
│   │   │   ├── infrastructure/database/
│   │   │   │   ├── entities/figma-connection.entity.ts   # PROPOSED
│   │   │   │   └── repositories/figma-connection.repository.ts # PROPOSED
│   │   │   └── modules/figma/
│   │   │       ├── figma.module.ts                       # EXTEND — providers, TypeORM
│   │   │       ├── figma.controller.ts                   # EXTEND — replace 501 stubs
│   │   │       ├── figma-connection.service.ts           # PROPOSED — use case layer
│   │   │       └── dto/
│   │   │           └── put-figma-connection.dto.ts       # PROPOSED — FR-003
│   │   └── test/
│   │       ├── unit/figma/
│   │       │   ├── figma-connection.service.spec.ts      # PROPOSED
│   │       │   ├── figma.controller.spec.ts              # EXTEND — real handlers
│   │       │   └── token-vault.service.spec.ts           # PROPOSED
│   │       └── integration/
│   │           └── figma-connection.spec.ts                # PROPOSED
│   └── web/
│       ├── app/(protected)/settings/
│       │   └── page.tsx                                  # EXTEND — PAT connect form
│       ├── components/settings/
│       │   └── FigmaConnectionForm.tsx                   # PROPOSED — presentational
│       ├── hooks/
│       │   └── useFigmaConnection.ts                     # PROPOSED — TanStack Query
│       ├── services/
│       │   ├── api.ts                                    # EXTEND — FIGMA_AUTH_FAILED session preserve
│       │   └── figma-connection.service.ts               # PROPOSED
│       └── tests/
│           ├── unit/useFigmaConnection.test.tsx            # PROPOSED
│           └── e2e/figma-connection.spec.ts                # PROPOSED
└── .env.example                                          # EXTEND — FIGMA_* env vars
```

**Structure Decision:** Add `packages/figma-connector` per ADR-002 and `implementation-guidelines.md`; extend existing `modules/figma/` stub rather than creating a parallel module. Token encryption lives in API `common/services/` (server-side only). Frontend follows established `services/` + `hooks/` pattern from US-003/US-004.

---

## Complexity Tracking

No constitution violations. Two new abstractions are required and justified:

| Addition | Why Needed | Simpler Alternative Rejected Because |
|----------|------------|--------------------------------------|
| `packages/figma-connector` | ADR-002 mandates isolated Figma adapter | Direct `fetch` in controller violates GR-001, GR-002, and BRD §12 mitigation |
| `TokenVaultService` | GR-032 requires encrypted-at-rest; server-side retrieval (FR-012) | Storing PAT in `token_vault_ref` plaintext violates security NFR |

---

## Technical Approach

### Confirmed architecture

| Area | Decision | Evidence |
|------|----------|----------|
| Authentication | Global `AuthGuard`; JWT `sub` = user id | `auth.guard.ts`, CF-001 |
| User injection | `@CurrentUser()` → `JwtPayload` | `current-user.decorator.ts`, CF-001 |
| Roles guard pattern | `@Roles('user')` + `RolesGuard` on feature controllers | `validation.controller.ts`, US-004 |
| Error envelope | `HttpExceptionFilter` wraps `{ code, message }` | `http-exception.filter.ts` |
| Input validation | Global `ValidationPipe` with class-validator DTOs | `main.ts`, `login.dto.ts` |
| Response envelope | `ResponseEnvelopeInterceptor` on success | US-001 pattern |
| Figma module stub | `GET/PUT/DELETE /figma/connection` return 501 when authed | `figma.controller.ts`, CF-003 |
| Settings placeholder | Protected route with `ProtectedPlaceholder` | `settings/page.tsx`, CF-002 |
| Integration test harness | Supertest bootstrap with mocked services | `session-protection.spec.ts` |
| API global prefix | `/v1` | `main.ts`, CF-009 |

### Proposed architecture

| Area | Decision | Evidence |
|------|----------|----------|
| Figma verification | `FigmaConnector.verifyConnection(token)` → `GET https://api.figma.com/v1/me` | NA-002, FR-004, ADR-002 |
| Token storage MVP | AES-256-GCM (or equivalent) encrypt PAT → store ciphertext in `token_vault_ref` | NA-001, FR-009 |
| Encryption key | `FIGMA_TOKEN_ENCRYPTION_KEY` env var (32-byte base64) | GR-032, `.env.example` extension |
| Figma API base URL | `FIGMA_API_BASE_URL` env (default `https://api.figma.com`) | `implementation-guidelines.md` |
| One connection per user | UPSERT on `user_id` UNIQUE; failed rotation preserves prior active token | FR-008, NA-003 |
| Disconnect idempotency | `DELETE` on missing connection → HTTP 204 | NA-004 |
| Minimal GET scope | Returns `{ connected, status, lastVerifiedAt }` only; no US-006 empty-state copy | FR-014, NA-005 |
| Upstream failure | Figma timeout/5xx → HTTP 502 `FIGMA_API_ERROR` or mapped safe message; do not mark active | Spec edge cases, BRD §8 |
| Retry | Connector retry with backoff for transient Figma failures | Spec NFR Reliability |
| Frontend 401 handling | Only clear session when `error.code === 'UNAUTHORIZED'` — not `FIGMA_AUTH_FAILED` | **PROPOSED** — prevents logout on bad PAT |

### Connect flow (PROPOSED)

```text
1. User submits PAT in Settings → useConnectFigma.mutate(token)
2. PUT /v1/figma/connection { personalAccessToken }
3. AuthGuard → RolesGuard → FigmaController.updateConnection(@CurrentUser(), dto)
4. FigmaConnectionService:
   a. Validate PAT (required, non-empty, max 512) → 422 FIGMA_TOKEN_INVALID
   b. FigmaConnector.verifyConnection(token) → Figma GET /v1/me
   c. On auth failure → 401 FIGMA_AUTH_FAILED (no persist)
   d. On upstream failure → 502 FIGMA_API_ERROR (no persist)
   e. TokenVaultService.encrypt(token) → ciphertext
   f. Repository.upsert(userId, ciphertext, status=active, lastVerifiedAt=now)
5. Return 200 { connected: true, status: 'active', lastVerifiedAt } — no token
6. Frontend shows success feedback from PUT response (minimal status — US-005 scope)
```

### Gap analysis (CONFIRMED — codebase inspection July 4, 2026)

| Capability | Status | Path / Evidence | US-005 action |
|------------|--------|-----------------|---------------|
| Global `AuthGuard` | **IMPLEMENTED** | `apps/api/src/common/guards/auth.guard.ts` | No change |
| `@CurrentUser()` decorator | **IMPLEMENTED** | `apps/api/src/common/decorators/current-user.decorator.ts` | Wire into `FigmaController` |
| `@Roles()` / `RolesGuard` | **IMPLEMENTED** | `apps/api/src/common/guards/roles.guard.ts` | Add to `FigmaController` |
| `FigmaModule` registered | **IMPLEMENTED** | `apps/api/src/app.module.ts` | Extend providers |
| `FigmaController` stub (501) | **IMPLEMENTED** | `apps/api/src/modules/figma/figma.controller.ts` | Replace with real handlers |
| `figma_connections` migration | **NOT IMPLEMENTED** | `infra/migrations/` — only 001–003 | Add `004_create_figma_connections.sql` |
| `FigmaConnection` entity | **NOT IMPLEMENTED** | No entity in `infrastructure/database/entities/` | Add entity + register in `AppModule` |
| `FigmaConnectionRepository` | **NOT IMPLEMENTED** | — | Add repository |
| `FigmaConnectionService` | **NOT IMPLEMENTED** | — | Add use case service |
| `TokenVaultService` | **NOT IMPLEMENTED** | — | Add encrypt/decrypt + `getTokenForUser(userId)` |
| `packages/figma-connector` | **NOT IMPLEMENTED** | `packages/` contains only `shared-types` | Scaffold package per ADR-002 |
| `PUT/GET/DELETE` DTOs + OpenAPI | **NOT IMPLEMENTED** | Controller has no `@Body()` | Add DTOs + Swagger decorators |
| FIGMA error codes in shared-types | **NOT IMPLEMENTED** | `packages/shared-types/src/api-errors.ts` | Add `FIGMA_AUTH_FAILED`, `FIGMA_TOKEN_INVALID` |
| Figma connection shared DTOs | **NOT IMPLEMENTED** | — | Add `packages/shared-types/src/figma.ts` |
| Settings PAT connect UI | **NOT IMPLEMENTED** | `apps/web/app/(protected)/settings/page.tsx` — placeholder only | Replace with connect form |
| `figma-connection.service.ts` | **NOT IMPLEMENTED** | `apps/web/services/` — no figma service | Add HTTP client methods |
| `useFigmaConnection` hook | **NOT IMPLEMENTED** | `apps/web/hooks/` | Add TanStack Query hook |
| Axios `FIGMA_AUTH_FAILED` handling | **NOT IMPLEMENTED** | `apps/web/services/api.ts` clears all 401s | Extend interceptor |
| Figma connection integration tests | **NOT IMPLEMENTED** | `session-protection.spec.ts` only tests 401/501 | Add `figma-connection.spec.ts` |
| Figma connection E2E | **NOT IMPLEMENTED** | `apps/web/tests/e2e/` | Add connect journey spec |
| Unit tests (service/vault) | **NOT IMPLEMENTED** | `figma.controller.spec.ts` tests 501 only | Extend + add service specs |
| `FIGMA_*` env vars | **NOT IMPLEMENTED** | `.env.example` — no Figma vars | Document encryption key + API URL |

---

## Architecture Impact

### Frontend

| Impact | Detail |
|--------|--------|
| `settings/page.tsx` | Replace placeholder with Figma PAT connect/disconnect UI (FR-016) |
| `components/settings/FigmaConnectionForm.tsx` | Labeled PAT input, submit, loading, error display (GR-011, GR-012, GR-014) |
| `figma-connection.service.ts` | `getConnection`, `connect`, `disconnect` HTTP calls (GR-001) |
| `useFigmaConnection.ts` | Query for GET; mutations for PUT/DELETE (GR-001) |
| `api.ts` | Preserve session on `FIGMA_AUTH_FAILED` 401 (not JWT unauthorized) |
| `lib/figma-messages.ts` | **PROPOSED** — user-safe error copy for connect failures |

**US-006 boundary:** No dashboard status badge, no dedicated connection status page, no GR-013 empty-state guidance copy beyond minimal connect-form feedback.

### Backend

| Impact | Detail |
|--------|--------|
| Migration 004 | `figma_connections` table per `database-schema.md` |
| `FigmaConnectionEntity` + repository | CRUD scoped by `user_id` |
| `TokenVaultService` | Encrypt/decrypt; `resolveToken(userId)` for downstream Figma API use (FR-012) |
| `FigmaConnectionService` | Connect, getStatus, disconnect, update orchestration |
| `FigmaController` | Real GET/PUT/DELETE; `@CurrentUser()` + `@Roles('user')` |
| `FigmaModule` | Register TypeORM entity, services, connector provider |
| `AppModule` | Add `FigmaConnection` entity to TypeORM entities array |

### Database

| Impact | Detail |
|--------|--------|
| New table | `figma_connections` with `user_id` UNIQUE |
| Index | `idx_figma_connections_user_id` |
| Seeds | **None required** — connections created via API in tests |

### Infrastructure

| Impact | Detail |
|--------|--------|
| Environment | `FIGMA_TOKEN_ENCRYPTION_KEY`, `FIGMA_API_BASE_URL` in `.env.example` |
| Migrations | Run `004` via existing `db:migrate` script |
| External | Outbound HTTPS to Figma REST API during verification |

### Package (`packages/figma-connector`)

| Impact | Detail |
|--------|--------|
| New workspace package | `@ux-validator/figma-connector` consumed by `apps/api` |
| MVP scope | `verifyConnection(token)` only; `parseUrl`/`fetchNode` deferred to US-008+ |
| Testability | Interface + injectable mock for integration tests |

---

## Components

### Package — Create

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `figma-connector.interface.ts` | `FigmaConnector` contract | ADR-002, FR-004 |
| `figma-api.client.ts` | HTTP client for Figma REST | BRD §7.2, §8 Reliability |
| `figma-connector.impl.ts` | `verifyConnection` via `GET /v1/me` | FR-004, NA-002 |

### Backend — Create / Update

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `004_create_figma_connections.sql` | Persist connections | FR-022, FR-008 |
| `FigmaConnectionEntity` | TypeORM mapping | FR-022 |
| `FigmaConnectionRepository` | `findByUserId`, `upsert`, `deleteByUserId` | FR-008, FR-013, FR-015 |
| `TokenVaultService` | Encrypt/decrypt PAT; server-side retrieval | FR-009, FR-012 |
| `FigmaConnectionService` | Validate → verify → store → respond | FR-002–FR-015 |
| `PutFigmaConnectionDto` | `personalAccessToken` validation | FR-003 |
| `FigmaController` | HTTP layer; no business logic | FR-001, FR-014, FR-018 |
| `FigmaModule` | Wire dependencies | GR-005 |

### Frontend — Create / Update

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `FigmaConnectionForm.tsx` | PAT input, loading, errors, disconnect button | FR-016, GR-011–GR-014 |
| `figma-connection.service.ts` | API calls | FR-017 |
| `useFigmaConnection.ts` | TanStack Query hooks | FR-017, GR-001 |
| `settings/page.tsx` | Compose form under `ResponsiveLayout` | FR-016, GR-010 |
| `api.ts` | Session preserve on `FIGMA_AUTH_FAILED` | FR-006 UX |

### Shared — Update

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `api-errors.ts` | `FIGMA_AUTH_FAILED`, `FIGMA_TOKEN_INVALID`, `FIGMA_API_ERROR` | FR-006, FR-007, GR-021 |
| `figma.ts` | `FigmaConnectionData`, request/response types | FR-014, api-contract |

---

## Data Model Changes

### `figma_connections` (PROPOSED → US-005 implements)

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | |
| `user_id` | UUID FK → users, UNIQUE | One connection per user (FR-008) |
| `token_vault_ref` | VARCHAR(255) or TEXT | Encrypted PAT payload for MVP (NA-001); not plaintext |
| `connection_status` | VARCHAR(32) | `active`, `revoked`, `expired` |
| `last_verified_at` | TIMESTAMPTZ NULL | Set on successful verify (FR-005) |
| `created_at` | TIMESTAMPTZ | |
| `updated_at` | TIMESTAMPTZ | |

### Validation rules

| Rule | Enforcement |
|------|-------------|
| `personalAccessToken` required, non-empty, max 512 chars | DTO + service (FR-003) |
| At most one row per `user_id` | DB UNIQUE + repository upsert (FR-008) |
| PAT never stored plaintext | `TokenVaultService.encrypt` before persist (FR-009) |
| Failed rotation preserves prior token | Service transaction: verify new token before overwrite; rollback on failure (NA-003) |

### Migration requirements

- New file: `infra/migrations/004_create_figma_connections.sql`
- Register `FigmaConnection` entity in `AppModule` TypeORM config
- No changes to existing tables

---

## API Design

### Endpoints — Figma Connection (replace stubs)

#### `GET /figma/connection`

| Attribute | Detail |
|-----------|--------|
| Auth | Required — Bearer JWT |
| Ownership | Scope to `@CurrentUser().sub` |
| Success 200 | `{ connected: boolean, status: 'active' \| 'revoked' \| 'expired' \| null, lastVerifiedAt: string \| null }` |
| No connection | `{ connected: false, status: null, lastVerifiedAt: null }` |
| Token in response | **Never** (FR-010) |

#### `PUT /figma/connection`

| Attribute | Detail |
|-----------|--------|
| Auth | Required |
| Body | `{ personalAccessToken: string }` |
| Validation | Required, non-empty, max 512 → 422 `FIGMA_TOKEN_INVALID` |
| Verify | Figma `GET /v1/me` via connector |
| Success 200 | Same shape as GET active connection |
| Auth failure | 401 `FIGMA_AUTH_FAILED` — meaningful message, no persist |
| Upstream failure | 502 `FIGMA_API_ERROR` — no persist, no stack trace (GR-012, GR-022) |
| Update semantics | Replace existing credentials on success (FR-015) |

#### `DELETE /figma/connection`

| Attribute | Detail |
|-----------|--------|
| Auth | Required |
| Success | 204 No Content |
| Idempotent | 204 even when no connection exists (NA-004) |
| Effect | Delete row or mark `revoked`; clear encrypted secret |

### Error handling

| Scenario | HTTP | Code |
|----------|------|------|
| No/invalid JWT | 401 | `UNAUTHORIZED` |
| Empty/malformed PAT | 422 | `FIGMA_TOKEN_INVALID` |
| Figma rejects PAT | 401 | `FIGMA_AUTH_FAILED` |
| Figma API unavailable | 502 | `FIGMA_API_ERROR` |
| Success connect/update | 200 | — |
| Success disconnect | 204 | — |

---

## UI / UX Changes

### Updated screens

| Route | Change |
|-------|--------|
| `/settings` | Figma PAT connect form with loading, success, and error states (FR-016) |

### Forms

| Form | Fields | Behavior |
|------|--------|----------|
| Figma Connect | `personalAccessToken` (password-type input) | Submit → PUT; show loading spinner; display API error message; clear input on success |

### Navigation

- No new routes; Settings remains under `(protected)/layout.tsx` → `RouteGuard`

### Accessibility (GR-014)

- `<label htmlFor="figma-pat">` associated with input
- PAT field `type="password"` with `autoComplete="off"`
- Error region with `role="alert"` or `aria-live="polite"`
- Loading state: disabled submit + `aria-busy="true"` on form
- Disconnect button: confirm or explicit action with accessible name

### Responsive behaviour (GR-010)

- Form within existing `ResponsiveLayout` pattern from dashboard/settings

**Out of scope (US-006):** Persistent connection status on dashboard, dedicated status panel, empty-state illustration/copy beyond form-level feedback.

---

## Security Considerations

| Area | Approach | Governance |
|------|----------|------------|
| Authentication | Global `AuthGuard` on all `/figma/connection` routes | GR-030, FR-001 |
| Authorization | All queries filter by JWT `sub` as `user_id` | GR-031, FR-008 |
| Token at rest | AES encrypt → `token_vault_ref`; key from env | GR-032, FR-009 |
| Token in transit | HTTPS only; PAT in request body once | BRD §8 |
| Token in responses | Strip from all GET/PUT responses | GR-033, FR-010 |
| Logging | Redact PAT, decrypted tokens, `Authorization` headers | GR-033, FR-011 |
| Server-side retrieval | `TokenVaultService.resolveToken(userId)` for downstream Figma calls only | FR-012 |
| Source control | PAT and encryption key never committed | GR-032 |
| Error leakage | Map Figma errors to user-safe messages | GR-012, GR-022 |

### Security risks

| Risk | Mitigation |
|------|------------|
| `FIGMA_AUTH_FAILED` 401 triggers session logout | Extend `api.ts` to check error code before clearing session |
| Encryption key missing in dev | Fail fast at startup with clear config error |
| DB breach exposes tokens | Encrypted ciphertext only in `token_vault_ref` |
| PAT logged in request debug | Audit middleware/logger; redaction in exception filter |

---

## Performance Considerations

| Target | Approach |
|--------|----------|
| `GET /figma/connection` < 500ms | DB lookup only; no Figma API call (GR-051) |
| Connect verification latency | External Figma round-trip unavoidable; UI loading state (GR-011) |
| Retry/backoff | Connector retries transient 5xx/timeout (spec NFR Reliability) |
| No N+1 (GR-052) | Single row lookup by `user_id` indexed |

---

## Testing Strategy

### Unit Tests

| Target | Cases |
|--------|-------|
| `PutFigmaConnectionDto` / validation | Empty → invalid; >512 chars → invalid; valid passes |
| `TokenVaultService` | Encrypt/decrypt round-trip; wrong key fails; no plaintext in output |
| `FigmaConnector` (mocked HTTP) | Valid token → success; 403 → auth failure; timeout → retry/error |
| `FigmaConnectionService` | Connect success; invalid PAT no persist; failed rotation preserves prior; disconnect idempotent |
| `FigmaController` | Delegates to service; returns correct status codes |

**Files:** `apps/api/test/unit/figma/*`, `packages/figma-connector/src/**/*.spec.ts`

### Integration Tests

| Target | Cases |
|--------|-------|
| `PUT /figma/connection` | Valid PAT (mocked Figma) → 200 active; invalid → 401 `FIGMA_AUTH_FAILED`; empty → 422 |
| Token non-exposure | Response body and logs contain no PAT substring |
| `GET /figma/connection` | Connected → metadata only; disconnected → `connected: false` |
| `DELETE /figma/connection` | 204; subsequent GET disconnected; idempotent second DELETE |
| Auth | 401 without JWT on all three endpoints |
| Ownership | User A connection not visible to User B (GR-031) |

**File:** `apps/api/test/integration/figma-connection.spec.ts`

### End-to-End Tests

| Journey | Steps |
|---------|-------|
| Connect success (FR-021) | Login → `/settings` → enter PAT (mock API or test token) → submit → see active confirmation |
| Invalid PAT | Submit bad token → see error message; session preserved |
| Disconnect | Connect → disconnect → form shows disconnected state |

**File:** `apps/web/tests/e2e/figma-connection.spec.ts`

**E2E strategy:** Mock Figma verification at API layer (env flag or test double) to avoid real PAT dependency in CI.

### Acceptance Tests

| Scenario | Test type |
|----------|-----------|
| US-005 AC1 (valid connect) | Integration + E2E |
| US-005 AC2 (auth failure) | Integration |
| US-005 AC3 (no token exposure) | Integration (assert response + log capture) |
| Update connection (US-4) | Integration |
| Disconnect (US-5) | Integration + E2E |
| Minimal GET (US-6) | Integration |

### Regression Tests

| Target | Cases |
|--------|-------|
| US-003 session protection | Figma endpoints still 401 without auth |
| US-001 login / US-002 logout | Existing E2E green |
| Settings route protection | Unauthenticated → login redirect |

---

## Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| `FIGMA_AUTH_FAILED` 401 clears JWT session | High | High | Extend `api.ts` interceptor to check `error.code` |
| Real Figma API in CI flaky | Medium | Medium | Mock connector in integration tests; optional E2E mock |
| Encryption key rotation | Low | Medium | Document MVP limitation; future story for re-encryption |
| `token_vault_ref` VARCHAR(255) too small for ciphertext | Medium | Medium | Use TEXT column or base64-size validation in migration |
| Concurrent PUT requests | Low | Medium | DB UNIQUE on `user_id`; last successful verify wins |
| Over-scoping into US-006 status UX | Medium | Medium | NA-005 boundary; minimal GET/PUT response only |
| Figma API rate limits during verify | Low | Low | Single call per connect; retry with backoff |
| Missing `packages/figma-connector` workspace wiring | Medium | High | Add to root workspaces; api `package.json` dependency |

---

## Dependencies

### Internal Dependencies

| Dependency | Status |
|------------|--------|
| US-001 (login, JWT) | **IMPLEMENTED** |
| US-003 (AuthGuard, `@CurrentUser()`, Settings route, Figma stub) | **IMPLEMENTED** |
| US-004 (ownership pattern, RolesGuard) | **IMPLEMENTED** |
| `packages/shared-types` | **IMPLEMENTED** — extend |
| PostgreSQL + migrations 001–003 | **IMPLEMENTED** |
| Integration test harness | **IMPLEMENTED** — extend |

### External Services

| Service | Usage |
|---------|-------|
| Figma REST API | `GET /v1/me` for PAT verification (FR-004) |

### Third-party Libraries

| Library | Usage | Status |
|---------|-------|--------|
| `class-validator` | DTO validation | **CONFIRMED** |
| Node `crypto` | AES encryption for token vault | **PROPOSED** — built-in |
| `fetch` / undici | Figma HTTP in connector | **PROPOSED** |

### Infrastructure Dependencies

| Item | Detail |
|------|--------|
| `FIGMA_TOKEN_ENCRYPTION_KEY` | Required for token storage |
| `FIGMA_API_BASE_URL` | Optional; defaults to Figma production API |
| Migration 004 applied before integration tests | `npm run db:migrate:dev -w @ux-validator/api` |

### Downstream Stories

| Story | Relationship |
|-------|--------------|
| US-006 | Depends on US-005 API; adds persistent status UX |
| US-008 | Depends on active connection + `TokenVaultService.resolveToken` |
| Validation pipeline | Requires stored credentials from US-005 |

---

## Implementation Phases

### Phase 1 — Foundation: Package, Migration & Token Vault

- Scaffold `packages/figma-connector` with `verifyConnection` interface + implementation
- Migration `004_create_figma_connections.sql`
- `FigmaConnectionEntity` + repository
- `TokenVaultService` (encrypt/decrypt)
- Shared types: `figma.ts`, FIGMA error codes
- `.env.example` — `FIGMA_TOKEN_ENCRYPTION_KEY`, `FIGMA_API_BASE_URL`
- Unit tests: vault, connector (mocked HTTP)

**Delivers:** FR-004 foundation, FR-009, FR-012, FR-022, ADR-002.

### Phase 2 — User Story 1: Connect Valid Credentials (P1)

- `FigmaConnectionService.connect(userId, pat)`
- `PutFigmaConnectionDto`
- `PUT /figma/connection` — verify → encrypt → persist → 200
- Wire `@CurrentUser()` + `@Roles('user')` on controller
- Integration test: valid PAT → active connection, no token in response

**Delivers:** FR-002, FR-003, FR-005, FR-008, FR-010, FR-015, SC-002, US-1.

### Phase 3 — User Story 2: Invalid Credentials Rejected (P1)

- Map Figma 401/403 → `FIGMA_AUTH_FAILED`
- Input validation → `FIGMA_TOKEN_INVALID` (422)
- Ensure no persist on failure
- Log redaction audit
- Integration tests: invalid PAT, empty token, oversized token

**Delivers:** FR-006, FR-007, FR-011, SC-003, US-2.

### Phase 4 — User Story 3: Secure Token Lifecycle (P1)

- `GET /figma/connection` — metadata only
- `TokenVaultService.resolveToken(userId)` for server-side use
- Integration tests: response/log PAT absence
- Document server-side retrieval contract for US-008

**Delivers:** FR-010, FR-012, FR-014, SC-004, US-3.

### Phase 5 — User Story 4: Update Existing Connection (P2)

- Upsert semantics on PUT for existing connection
- Failed rotation preserves prior active token (NA-003)
- Integration test: connect → update with new valid PAT → updated `lastVerifiedAt`; invalid update → prior unchanged

**Delivers:** FR-015, US-4.

### Phase 6 — User Story 5: Disconnect Credentials (P2)

- `DELETE /figma/connection` — remove/revoke, HTTP 204
- Idempotent delete when no connection
- Integration tests: disconnect → GET disconnected

**Delivers:** FR-013, SC-005, US-5.

### Phase 7 — Frontend: Settings Connect UI + User Story 6 Minimal Feedback (P2)

- `figma-connection.service.ts`, `useFigmaConnection.ts`
- `FigmaConnectionForm.tsx` + update `settings/page.tsx`
- Extend `api.ts` for `FIGMA_AUTH_FAILED` session preserve
- PUT/DELETE response drives immediate UI feedback (minimal status — not US-006 rich UX)
- Unit test: hook states

**Delivers:** FR-016, FR-017, GR-011, GR-012, GR-014, US-6 minimal scope.

### Phase 8 — E2E, OpenAPI & Acceptance Validation

- E2E: Settings connect journey (FR-021)
- OpenAPI annotations on all three endpoints (FR-018)
- Update `figma.controller.spec.ts` for real handlers
- Regression: session-protection figma 401 tests still pass
- Acceptance matrix / SC-001, SC-006, SC-007 documentation in tests

**Delivers:** FR-018–FR-021, GR-023, GR-042, GR-043, SC-001, SC-006, SC-007.

---

## Evidence Reviewed

| Artifact | Path | Use |
|----------|------|-----|
| Feature specification | `specs/figma-connection/spec.md` | FR-001–FR-022, user stories, scope boundary |
| Constitution | `.specify/memory/constitution.md` | Governance gates |
| API contract | `docs/architecture/api-contract.md` § Figma Connection | Request/response shapes, error codes |
| Database schema | `docs/architecture/database-schema.md` § figma_connections | Table definition |
| ADR-002 | `docs/architecture/architecture-decisions.md` | Figma connector package |
| Implementation guidelines | `docs/architecture/implementation-guidelines.md` | Monorepo structure, Figma connector interface |
| Figma controller stub | `apps/api/src/modules/figma/figma.controller.ts` | CF-003 baseline |
| Settings placeholder | `apps/web/app/(protected)/settings/page.tsx` | CF-002 baseline |
| Migrations | `infra/migrations/` (001–003) | CF-004 — no figma_connections |
| Auth foundation | `apps/api/src/common/guards/auth.guard.ts`, `current-user.decorator.ts` | CF-001 |
| Reference plans | `specs/role-based-access/plan.md`, `specs/session-protection/plan.md` | Plan structure and depth |
| Integration harness | `apps/api/test/integration/session-protection.spec.ts` | Test bootstrap pattern |
| Frontend API layer | `apps/web/services/api.ts` | 401 interceptor risk |
| Shared types | `packages/shared-types/src/api-errors.ts` | Error code extension point |

---

## Planning Assumptions

| ID | Assumption | Classification |
|----|------------|----------------|
| PA-001 | MVP stores encrypted PAT in `token_vault_ref` column (not external vault/KMS) | **CONFIRMED** — NA-001, OQ-04 resolution |
| PA-002 | Figma verification uses `GET /v1/me` with `Authorization: Bearer {pat}` | **ASSUMPTION** — NA-002 |
| PA-003 | Failed PAT rotation does not revoke prior active connection | **ASSUMPTION** — NA-003 |
| PA-004 | `DELETE` on missing connection returns HTTP 204 | **ASSUMPTION** — NA-004 |
| PA-005 | US-006 owns GR-013 empty-state; US-005 minimal connect feedback only | **CONFIRMED** — NA-005 |
| PA-006 | Platform OAuth deferred; user PAT only for MVP | **CONFIRMED** — OQ-04, NA-006 |
| PA-007 | Migration number is `004` (after US-004 migration 003) | **PROPOSED** — verify before implement |
| PA-008 | Node built-in `crypto` sufficient for AES-256-GCM encryption | **PROPOSED** — no new crypto dependency |
| PA-009 | `FIGMA_AUTH_FAILED` uses HTTP 401 per spec; frontend interceptor must distinguish from JWT unauthorized | **CONFIRMED** — requires `api.ts` change |
| PA-010 | Integration tests mock `FigmaConnector` — no real Figma PAT in CI | **PROPOSED** |
| PA-011 | `token_vault_ref` column uses TEXT if ciphertext exceeds 255 chars | **PROPOSED** — schema uses VARCHAR(255) |

---

## Open Questions

| ID | Question | Blocking | Plan impact |
|----|----------|----------|-------------|
| OQ-04 | Figma token model | **Resolved** | User PAT; encrypted at rest |
| OQ-04a | Numeric performance target for connect verification | **Non-blocking** | Loading state only; no timeout SLA in plan |
| — | `token_vault_ref` VARCHAR(255) vs TEXT for encrypted payload | **Non-blocking** | PA-011 — prefer TEXT in migration 004 |
| — | Disconnect: hard DELETE vs status=`revoked` | **Non-blocking** | Either satisfies FR-013; prefer DELETE for MVP simplicity |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Evidence | Status |
|----------------|------------------------|----------|--------|
| FR-001 | Global `AuthGuard` on FigmaController (no `@Public()`) | CF-001, Phase 2 | Planned |
| FR-002 | `PutFigmaConnectionDto` + PUT handler | api-contract, Phase 2 | Planned |
| FR-003 | DTO + service validation before Figma call | GR-020, Phase 2–3 | Planned |
| FR-004 | `packages/figma-connector` `verifyConnection` | ADR-002, Phase 1 | Planned |
| FR-005 | Set `active` + `lastVerifiedAt` on success | Phase 2 | Planned |
| FR-006 | 401 `FIGMA_AUTH_FAILED` on verify failure | Phase 3 | Planned |
| FR-007 | 422 `FIGMA_TOKEN_INVALID` on input failure | Phase 3 | Planned |
| FR-008 | `user_id` UNIQUE + repository scoped to `sub` | database-schema, Phase 1–2 | Planned |
| FR-009 | `TokenVaultService` encrypt before persist | NA-001, Phase 1 | Planned |
| FR-010 | Strip token from all responses | Phase 2, 4 | Planned |
| FR-011 | Log redaction audit | Phase 3 | Planned |
| FR-012 | `TokenVaultService.resolveToken` server-side only | Phase 4 | Planned |
| FR-013 | DELETE handler + credential removal | Phase 6 | Planned |
| FR-014 | Minimal GET metadata shape | Phase 4, 7 | Planned |
| FR-015 | PUT upsert/replace semantics | Phase 5 | Planned |
| FR-016 | Settings PAT form with loading/error | Phase 7 | Planned |
| FR-017 | Service + hook layer; thin UI | GR-001, Phase 7 | Planned |
| FR-018 | OpenAPI on GET/PUT/DELETE | Phase 8 | Planned |
| FR-019 | Unit tests for validation + verify logic | Phases 1–3 | Planned |
| FR-020 | Integration tests connect/fail/disconnect | Phases 2–6 | Planned |
| FR-021 | E2E Settings connect journey | Phase 8 | Planned |
| FR-022 | Migration 004 `figma_connections` | Phase 1 | Planned |
| SC-001 | Automated integration + E2E suite | Phase 8 | Planned |
| SC-002 | Valid PAT → active, no token in response | Phase 2 tests | Planned |
| SC-003 | Invalid PAT → `FIGMA_AUTH_FAILED`, no persist | Phase 3 tests | Planned |
| SC-004 | Zero PAT exposure in responses/logs | Phase 4 tests | Planned |
| SC-005 | DELETE → disconnected GET | Phase 6 tests | Planned |
| SC-006 | OQ-04 documented as resolved | spec.md, this plan | Planned |
| SC-007 | US-005 vs US-006 boundary in requirements/UI | spec Out of Scope, Phase 7 | Planned |

---

## Ready for Task Generator

| Check | Status |
|-------|--------|
| All FR-001–FR-022 mapped | Yes |
| Constitution gates evaluated | Yes |
| PROPOSED vs CONFIRMED labeled | Yes |
| Gap analysis with file paths | Yes |
| Builds on US-003 auth (no re-scaffold) | Yes |
| ADR-002 `packages/figma-connector` included | Yes |
| US-005 vs US-006 boundary documented | Yes |
| OQ-04 resolved (PAT + encrypted storage) | Yes |
| Testing strategy defined | Yes |
| Blocking open questions | None |

**Recommendation:** Task generator may proceed.
