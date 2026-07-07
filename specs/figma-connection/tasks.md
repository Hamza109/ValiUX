# Tasks: Connect Figma API Credentials

**Input**: Design documents from `/specs/figma-connection/`

**Prerequisites**: `plan.md`, `spec.md`, US-001/US-003/US-004 implemented (`apps/web`, `apps/api`, `packages/shared-types`)

**Tests**: Unit (GR-040), integration (GR-041), and E2E (GR-042) tasks included per constitution and plan testing strategy. Acceptance verification per GR-043.

**Organization**: Tasks grouped by implementation phase and user story. Builds on US-003 auth scaffolding and US-004 ownership pattern — no greenfield auth required.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story label (`[US1]`–`[US6]` per spec.md)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Verify prerequisites, confirm migration numbering, and align with existing monorepo conventions before foundational work

**Plan reference**: Pre-Phase 1 — Evidence Reviewed, Gap Analysis

- [ ] T001 Review `docs/architecture/api-contract.md` § Figma Connection and confirm request/response shapes match `specs/figma-connection/plan.md` API Design (FR-002, FR-014, GR-021)
- [ ] T002 [P] Verify US-003 auth foundation — `AuthGuard`, `@CurrentUser()`, protected `/settings` route, and `FigmaController` 501 stubs in `apps/api/src/modules/figma/figma.controller.ts` (CF-001–CF-003, FR-001)
- [ ] T003 [P] Verify US-004 ownership pattern — `@Roles('user')`, `RolesGuard`, and `@CurrentUser().sub` scoping in `apps/api/src/modules/validation/validation.controller.ts` as reference for Figma module (GR-031, FR-008)
- [ ] T004 [P] Confirm next migration number is `004` by listing `infra/migrations/` (only `001`–`003` exist per CF-004; PA-007)

**Checkpoint**: Prerequisites confirmed; no blocking unknowns beyond documented open questions

---

## Phase 2: Foundational — Package, Migration & Token Vault (Blocking)

**Purpose**: Core infrastructure that MUST be complete before user-story API work begins

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

**Plan reference**: Phase 1 — Foundation: Package, Migration & Token Vault

- [ ] T005 Scaffold `packages/figma-connector` workspace package with `package.json`, `tsconfig.json`, and `src/index.ts`; add `@ux-validator/figma-connector` dependency to `apps/api/package.json` (ADR-002, GR-004, GR-005)
- [ ] T006 [P] Create `FigmaConnector` interface in `packages/figma-connector/src/figma-connector.interface.ts` with `verifyConnection(token: string)` contract (FR-004, ADR-002)
- [ ] T007 [P] Create HTTP client in `packages/figma-connector/src/figma-api.client.ts` calling `GET {FIGMA_API_BASE_URL}/v1/me` with `Authorization: Bearer {pat}`; include retry with backoff for transient 5xx/timeout (NA-002, spec NFR Reliability)
- [ ] T008 Create `FigmaConnectorImpl` in `packages/figma-connector/src/figma-connector.impl.ts` implementing `verifyConnection` via `figma-api.client.ts` (FR-004)
- [ ] T009 [P] Unit test `FigmaConnector` — valid token success, 401/403 auth failure, timeout/retry in `packages/figma-connector/src/figma-connector.impl.spec.ts` (GR-040, FR-004)
- [ ] T010 Create migration `infra/migrations/004_create_figma_connections.sql` with `figma_connections` table per `docs/architecture/database-schema.md`; use `TEXT` for `token_vault_ref` if ciphertext may exceed 255 chars (PA-011, FR-022, FR-008)
- [ ] T011 [P] Create `FigmaConnectionEntity` in `apps/api/src/infrastructure/database/entities/figma-connection.entity.ts` mapping all columns including `connection_status` enum values `active`, `revoked`, `expired` (FR-022)
- [ ] T012 [P] Create `FigmaConnectionRepository` with `findByUserId(userId)`, `upsert(userId, encryptedToken, status, lastVerifiedAt)`, and `deleteByUserId(userId)` in `apps/api/src/infrastructure/database/repositories/figma-connection.repository.ts` (FR-008, FR-013, FR-015)
- [ ] T013 Create `TokenVaultService` in `apps/api/src/common/services/token-vault.service.ts` with `encrypt(plaintext)`, `decrypt(ciphertext)`, and `resolveToken(userId)` using Node `crypto` AES-256-GCM; read key from `FIGMA_TOKEN_ENCRYPTION_KEY` env (FR-009, FR-012, PA-008)
- [ ] T014 [P] Unit test `TokenVaultService` — encrypt/decrypt round-trip, wrong key fails, no plaintext in stored output in `apps/api/test/unit/figma/token-vault.service.spec.ts` (GR-040, FR-009)
- [ ] T015 [P] Add `FIGMA_AUTH_FAILED`, `FIGMA_TOKEN_INVALID`, and `FIGMA_API_ERROR` constants in `packages/shared-types/src/api-errors.ts` (FR-006, FR-007, GR-021)
- [ ] T016 [P] Add `FigmaConnectionData`, `PutFigmaConnectionRequest`, and `FigmaConnectionResponse` types in `packages/shared-types/src/figma.ts`; export from `packages/shared-types/src/index.ts` (FR-014, api-contract)
- [ ] T017 [P] Extend `.env.example` with `FIGMA_TOKEN_ENCRYPTION_KEY` (32-byte base64) and `FIGMA_API_BASE_URL` (default `https://api.figma.com`) (GR-032, plan Security)
- [ ] T018 Register `FigmaConnectionEntity` in TypeORM config / `DatabaseModule` in `apps/api/src/infrastructure/database/database.module.ts` (FR-022)
- [ ] T019 Run migration locally: `npm run db:migrate:dev -w @ux-validator/api` (or project equivalent) and verify `figma_connections` table exists (plan Dependencies)
- [ ] T020 [P] Rebuild shared types and figma-connector: `npm run build -w @ux-validator/shared-types && npm run build -w @ux-validator/figma-connector` (plan Dependencies)

**Checkpoint**: Connector package, migration, entity, repository, token vault, and shared types ready

---

## Phase 3: User Story 1 — Connect Valid Figma Credentials (Priority: P1) 🎯

**Goal**: Authenticated user submits valid PAT → verified via Figma API → stored encrypted → HTTP 200 with `connected: true`, `status: active`, `lastVerifiedAt`; no token in response

**Independent Test**: Authenticate → `PUT /v1/figma/connection` with valid PAT (mocked Figma) → 200 active metadata; response body contains no PAT substring

**Requirements**: FR-002, FR-003, FR-005, FR-008, FR-010, FR-015, SC-002, US-005 AC1

**Plan reference**: Phase 2 — User Story 1

### Tests for User Story 1

- [ ] T021 [P] [US1] Integration test `PUT /figma/connection` with valid PAT (mocked `FigmaConnector`) returns 200 `active` with `lastVerifiedAt` in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-005, SC-002)
- [ ] T022 [P] [US1] Integration test response body contains no PAT substring after successful connect in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-010, SC-004)
- [ ] T023 [P] [US1] Unit test `PutFigmaConnectionDto` — valid token passes validation in `apps/api/test/unit/figma/put-figma-connection.dto.spec.ts` (GR-040, FR-003)
- [ ] T024 [P] [US1] Unit test `FigmaConnectionService.connect` — verify → encrypt → persist → return metadata in `apps/api/test/unit/figma/figma-connection.service.spec.ts` (GR-040, FR-005)

### Implementation for User Story 1

- [ ] T025 [US1] Create `PutFigmaConnectionDto` with `personalAccessToken` — required, non-empty, max 512 chars — in `apps/api/src/modules/figma/dto/put-figma-connection.dto.ts` (FR-002, FR-003, GR-020)
- [ ] T026 [US1] Create `FigmaConnectionService` with `connect(userId, pat)` orchestrating validate → `FigmaConnector.verifyConnection` → `TokenVaultService.encrypt` → `repository.upsert` in `apps/api/src/modules/figma/figma-connection.service.ts` (FR-004, FR-005, FR-009, FR-017)
- [ ] T027 [US1] Replace `FigmaController.updateConnection` 501 stub with real `PUT /figma/connection` delegating to `FigmaConnectionService.connect(@CurrentUser().sub, dto)` in `apps/api/src/modules/figma/figma.controller.ts` (FR-002, FR-010)
- [ ] T028 [US1] Add `@CurrentUser()` and `@Roles('user')` with `RolesGuard` on `FigmaController`; ensure no `@Public()` decorator (FR-001, FR-008, GR-030, GR-031)
- [ ] T029 [US1] Register `FigmaConnectionService`, `TokenVaultService`, `FigmaConnectionRepository`, and `FigmaConnector` provider in `apps/api/src/modules/figma/figma.module.ts` (GR-005)
- [ ] T030 [P] [US1] Create Supertest integration harness bootstrap with mocked `FigmaConnector` in `apps/api/test/integration/figma-connection.spec.ts` following `apps/api/test/integration/session-protection.spec.ts` pattern (GR-041, PA-010)

**Checkpoint**: US-005 AC1 testable — valid PAT connect returns active metadata without token exposure

---

## Phase 4: User Story 2 — Invalid or Expired Credentials Rejected (Priority: P1)

**Goal**: Invalid/expired PAT returns HTTP 401 `FIGMA_AUTH_FAILED`; malformed input returns 422 `FIGMA_TOKEN_INVALID`; no active connection persisted on failure; PAT not logged

**Independent Test**: Submit invalid PAT → 401 `FIGMA_AUTH_FAILED`; submit empty/oversized PAT → 422; no `figma_connections` row with `active` status

**Requirements**: FR-006, FR-007, FR-011, SC-003, US-005 AC2

**Plan reference**: Phase 3 — User Story 2

### Tests for User Story 2

- [ ] T031 [P] [US2] Integration test invalid/expired PAT returns 401 `FIGMA_AUTH_FAILED` with meaningful message in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-006, SC-003)
- [ ] T032 [P] [US2] Integration test empty PAT returns 422 `FIGMA_TOKEN_INVALID` in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-007)
- [ ] T033 [P] [US2] Integration test PAT exceeding 512 chars returns 422 `FIGMA_TOKEN_INVALID` in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-003, FR-007)
- [ ] T034 [P] [US2] Integration test Figma verification failure does not persist active connection in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-006, US-005 AC2)
- [ ] T035 [P] [US2] Unit test `FigmaConnectionService.connect` — invalid PAT throws without repository write in `apps/api/test/unit/figma/figma-connection.service.spec.ts` (GR-040, FR-006)
- [ ] T036 [P] [US2] Unit test `PutFigmaConnectionDto` — empty and >512 chars fail validation in `apps/api/test/unit/figma/put-figma-connection.dto.spec.ts` (GR-040, FR-003)

### Implementation for User Story 2

- [ ] T037 [US2] Map Figma connector auth failure (401/403) to `UnauthorizedException({ code: 'FIGMA_AUTH_FAILED', message })` in `FigmaConnectionService` (FR-006, GR-012)
- [ ] T038 [US2] Map input validation failures to `UnprocessableEntityException({ code: 'FIGMA_TOKEN_INVALID', message })` before external verification in `FigmaConnectionService` (FR-007, GR-020)
- [ ] T039 [US2] Map Figma upstream timeout/5xx to `BadGatewayException({ code: 'FIGMA_API_ERROR', message })` without marking connection active (GR-012, GR-022, spec edge cases)
- [ ] T040 [US2] Secure logging audit — ensure PAT values and `Authorization` headers are redacted or omitted in exception filter and request logging; document findings in `specs/figma-connection/secure-logging-audit.md` (FR-011, GR-033)

**Checkpoint**: US-005 AC2 testable — auth and validation failures handled safely

---

## Phase 5: User Story 3 — Secure Token Lifecycle (Priority: P1)

**Goal**: `GET /figma/connection` returns metadata only; server-side `TokenVaultService.resolveToken(userId)` for downstream Figma API use; zero PAT in responses or logs

**Independent Test**: Connect → `GET /figma/connection` → metadata only; inspect response/logs for PAT absence; `resolveToken` returns decrypted token server-side only

**Requirements**: FR-010, FR-012, FR-014, SC-004, US-005 AC3

**Plan reference**: Phase 4 — User Story 3

### Tests for User Story 3

- [ ] T041 [P] [US3] Integration test `GET /figma/connection` returns `connected`, `status`, `lastVerifiedAt` only — never token — when connected in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-010, FR-014)
- [ ] T042 [P] [US3] Integration test `GET /figma/connection` returns `connected: false` when no connection in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-014, US-6 scenario 3)
- [ ] T043 [P] [US3] Integration test response body and captured logs contain no PAT substring across connect flow in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-011, SC-004)
- [ ] T044 [P] [US3] Integration test unauthenticated `GET /figma/connection` returns 401 in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-001)
- [ ] T045 [P] [US3] Unit test `TokenVaultService.resolveToken` returns decrypted token for server-side use only in `apps/api/test/unit/figma/token-vault.service.spec.ts` (GR-040, FR-012)
- [ ] T046 [P] [US3] Unit test `FigmaConnectionService.getStatus` never includes token in returned DTO in `apps/api/test/unit/figma/figma-connection.service.spec.ts` (GR-040, FR-010)

### Implementation for User Story 3

- [ ] T047 [US3] Implement `FigmaConnectionService.getStatus(userId)` returning `{ connected, status, lastVerifiedAt }` from repository in `apps/api/src/modules/figma/figma-connection.service.ts` (FR-014)
- [ ] T048 [US3] Replace `FigmaController.getConnection` 501 stub with real `GET /figma/connection` delegating to `getStatus(@CurrentUser().sub)` in `apps/api/src/modules/figma/figma.controller.ts` (FR-014, FR-010)
- [ ] T049 [US3] Implement `TokenVaultService.resolveToken(userId)` — load encrypted ref from repository, decrypt, return for server-side Figma API calls only in `apps/api/src/common/services/token-vault.service.ts` (FR-012, ADR-002)
- [ ] T050 [P] [US3] Add JSDoc on `TokenVaultService.resolveToken` documenting downstream US-008 consumption contract (FR-012, plan Downstream Stories)

**Checkpoint**: US-005 AC3 testable — secure token lifecycle with metadata-only GET

---

## Phase 6: User Story 4 — Update Existing Connection (Priority: P2)

**Goal**: User with active connection submits new valid PAT → previous token replaced, re-verified, `lastVerifiedAt` updated; failed rotation preserves prior active connection

**Independent Test**: Connect once → submit new valid PAT → single connection row with updated `lastVerifiedAt`; submit invalid new PAT → prior connection unchanged

**Requirements**: FR-015, NA-003, US-4 acceptance scenarios

**Plan reference**: Phase 5 — User Story 4

### Tests for User Story 4

- [ ] T051 [P] [US4] Integration test connect → update with new valid PAT → `lastVerifiedAt` updated, one row per user in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-015)
- [ ] T052 [P] [US4] Integration test failed rotation with invalid new PAT returns `FIGMA_AUTH_FAILED` and prior active connection unchanged in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, NA-003)
- [ ] T053 [P] [US4] Unit test `FigmaConnectionService.connect` upsert replaces existing credentials on success in `apps/api/test/unit/figma/figma-connection.service.spec.ts` (GR-040, FR-015)

### Implementation for User Story 4

- [ ] T054 [US4] Implement upsert semantics in `FigmaConnectionRepository.upsert` — verify new token before overwrite; on verification failure do not modify existing row (FR-015, NA-003)
- [ ] T055 [US4] Ensure `FigmaConnectionService.connect` uses transaction or verify-before-overwrite pattern for failed rotation preservation in `apps/api/src/modules/figma/figma-connection.service.ts` (NA-003)

**Checkpoint**: US-4 testable — credential rotation with last-known-good preservation

---

## Phase 7: User Story 5 — Disconnect Figma Credentials (Priority: P2)

**Goal**: `DELETE /figma/connection` revokes/removes stored credentials → HTTP 204; subsequent GET returns disconnected; idempotent when no connection exists

**Independent Test**: Connect → DELETE → 204 → GET `connected: false`; DELETE again → 204

**Requirements**: FR-013, SC-005, US-5 acceptance scenarios

**Plan reference**: Phase 6 — User Story 5

### Tests for User Story 5

- [ ] T056 [P] [US5] Integration test `DELETE /figma/connection` returns 204 and subsequent GET returns disconnected in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-013, SC-005)
- [ ] T057 [P] [US5] Integration test `DELETE /figma/connection` on non-existent connection returns 204 (idempotent) in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, NA-004)
- [ ] T058 [P] [US5] Integration test unauthenticated `DELETE /figma/connection` returns 401 in `apps/api/test/integration/figma-connection.spec.ts` (GR-041, FR-001)
- [ ] T059 [P] [US5] Unit test `FigmaConnectionService.disconnect` removes row or marks revoked without leaking token in `apps/api/test/unit/figma/figma-connection.service.spec.ts` (GR-040, FR-013)

### Implementation for User Story 5

- [ ] T060 [US5] Implement `FigmaConnectionService.disconnect(userId)` — hard DELETE or `revoked` status with cleared `token_vault_ref` in `apps/api/src/modules/figma/figma-connection.service.ts` (FR-013)
- [ ] T061 [US5] Replace `FigmaController.deleteConnection` 501 stub with real `DELETE /figma/connection` returning 204 in `apps/api/src/modules/figma/figma.controller.ts` (FR-013)

**Checkpoint**: US-5 testable — disconnect and idempotent DELETE

---

## Phase 8: User Story 6 — Settings UI & Minimal Connect-Flow Feedback (Priority: P2)

**Goal**: Settings PAT connect/disconnect form with loading and error states; PUT/DELETE/GET responses drive immediate UI feedback; session preserved on `FIGMA_AUTH_FAILED` (not JWT logout)

**Independent Test**: Login → `/settings` → submit PAT → see active confirmation from PUT response; submit invalid PAT → error shown, session intact; disconnect → disconnected state

**Requirements**: FR-016, FR-017, GR-011, GR-012, GR-014, NA-005, US-6 acceptance scenarios

**Plan reference**: Phase 7 — Frontend: Settings Connect UI + User Story 6

### Tests for User Story 6

- [ ] T062 [P] [US6] Unit test `useFigmaConnection` hook — loading, success, and error states in `apps/web/tests/unit/useFigmaConnection.test.tsx` (GR-040, FR-017)
- [ ] T063 [P] [US6] Unit test Axios interceptor preserves session on 401 with `FIGMA_AUTH_FAILED` code in `apps/web/tests/unit/api.figma-auth-failed.test.ts` (GR-040, PA-009)

### Implementation for User Story 6

- [ ] T064 [P] [US6] Create `figma-connection.service.ts` with `getConnection()`, `connect(pat)`, and `disconnect()` HTTP methods in `apps/web/services/figma-connection.service.ts` (FR-017, GR-001)
- [ ] T065 [US6] Create `useFigmaConnection` TanStack Query hook — query for GET, mutations for PUT/DELETE — in `apps/web/hooks/useFigmaConnection.ts` (FR-017, GR-001, GR-011)
- [ ] T066 [US6] Create `FigmaConnectionForm.tsx` — labeled password PAT input, submit, loading (`aria-busy`), error (`role="alert"`), disconnect button — in `apps/web/components/settings/FigmaConnectionForm.tsx` (FR-016, GR-011, GR-012, GR-014)
- [ ] T067 [US6] Replace Settings placeholder with `FigmaConnectionForm` under `ResponsiveLayout` in `apps/web/app/(protected)/settings/page.tsx` (FR-016, GR-010)
- [ ] T068 [US6] Extend `apps/web/services/api.ts` Axios interceptor to clear session only when `error.code === 'UNAUTHORIZED'` — not on `FIGMA_AUTH_FAILED` 401 (PA-009, FR-006 UX)
- [ ] T069 [P] [US6] Add user-safe error copy for `FIGMA_AUTH_FAILED`, `FIGMA_TOKEN_INVALID`, and `FIGMA_API_ERROR` in `apps/web/lib/figma-messages.ts` (GR-012)

**Checkpoint**: US-6 minimal scope testable — connect-flow feedback without US-006 rich status UX (GR-013 deferred)

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: E2E journeys, OpenAPI documentation, acceptance matrix, regression, deployment readiness

**Plan reference**: Phase 8 — E2E, OpenAPI & Acceptance Validation

### E2E Tests (GR-042)

- [ ] T070 [P] E2E test authenticated user connects PAT in Settings and sees active confirmation in `apps/web/tests/e2e/figma-connection.spec.ts` (GR-042, FR-021, SC-002)
- [ ] T071 [P] E2E test invalid PAT shows error message and session preserved in `apps/web/tests/e2e/figma-connection.spec.ts` (GR-042, FR-006, PA-009)
- [ ] T072 [P] E2E test connect → disconnect → form shows disconnected state in `apps/web/tests/e2e/figma-connection.spec.ts` (GR-042, SC-005)

### Documentation & Governance

- [ ] T073 [P] Add OpenAPI/Swagger annotations for `GET`, `PUT`, `DELETE /figma/connection` — request body, success responses, 401/422/502 errors — in `apps/api/src/modules/figma/figma.controller.ts` (FR-018, GR-023)
- [ ] T074 [P] Update `apps/api/test/unit/figma/figma.controller.spec.ts` — replace 501 stub tests with real handler delegation tests (GR-040)
- [ ] T075 [P] Create `specs/figma-connection/acceptance-matrix.md` mapping US-005 AC1–AC3, user stories US-1–US-6, and SC-001–SC-007 to test tasks (GR-043, SC-001)
- [ ] T076 Document US-005 vs US-006 scope boundary (minimal GET/connect feedback vs persistent status UX) in `specs/figma-connection/acceptance-matrix.md` (SC-007, NA-005)
- [ ] T077 Document OQ-04 MVP resolution (user PAT, encrypted at rest; OAuth deferred) in `specs/figma-connection/acceptance-matrix.md` (SC-006)

### Security & Deployment Readiness

- [ ] T078 Fail-fast startup when `FIGMA_TOKEN_ENCRYPTION_KEY` is missing or invalid in `TokenVaultService` or module `onModuleInit` (GR-032, plan Security risks)
- [ ] T079 [P] Integration test ownership — User A connection not visible to User B on GET/PUT/DELETE in `apps/api/test/integration/figma-connection.spec.ts` (GR-031, FR-008)
- [ ] T080 [P] Regression: US-003 Figma stub endpoints still return 401 without auth in `apps/api/test/integration/session-protection.spec.ts` (US-003 regression)
- [ ] T081 [P] Regression: US-001 login E2E still passes in `apps/web/tests/e2e/login.spec.ts` (US-001 regression)
- [ ] T082 [P] Regression: US-002 logout E2E still passes in `apps/web/tests/e2e/logout.spec.ts` (US-002 regression)
- [ ] T083 [P] Regression: unauthenticated `/settings` redirects to login in `apps/web/tests/e2e/session-protection.spec.ts` (US-003 regression)

### Validation

- [ ] T084 Run full backend test suite: `npm run test -w @ux-validator/api` (GR-043)
- [ ] T085 Run full frontend unit tests: `npm run test -w @ux-validator/web` (GR-040, GR-043)
- [ ] T086 Run E2E suite: `npm run test:e2e -w @ux-validator/web` (GR-042, GR-043)
- [ ] T087 Verify OpenAPI `/docs` shows GET/PUT/DELETE `/figma/connection` with correct schemas and error codes (FR-018, GR-023)

**Checkpoint**: All acceptance criteria mapped; tests green; ready for `review-report.md` (GR-063)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No feature dependencies — can start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 — **BLOCKS Phases 3–8**
- **Phase 3 (US1)**: Depends on Phase 2 — MVP critical path
- **Phase 4 (US2)**: Depends on Phase 3 (`FigmaConnectionService.connect` exists)
- **Phase 5 (US3)**: Depends on Phase 3; GET can parallel with Phase 4 after connect path exists
- **Phase 6 (US4)**: Depends on Phase 3 upsert foundation
- **Phase 7 (US5)**: Depends on Phase 3 connect path
- **Phase 8 (US6 Frontend)**: Depends on Phases 3–7 API endpoints (minimum: Phase 3 for connect; Phases 5–7 for full UI)
- **Phase 9 (Polish)**: Depends on Phases 3–8

### User Story Dependencies

| Story | Priority | Depends On | Can Parallel With |
|-------|----------|------------|-------------------|
| US1 — Connect Valid Credentials | P1 | Phase 2 | — (MVP first) |
| US2 — Invalid Credentials Rejected | P1 | US1 connect path | US3 GET (after US1) |
| US3 — Secure Token Lifecycle | P1 | US1 | US2, US4 |
| US4 — Update Connection | P2 | US1 | US5, US3 |
| US5 — Disconnect | P2 | US1 | US4, US3 |
| US6 — Minimal Connect Feedback | P2 | US1–US5 API | — (frontend last) |

### Within Each User Story

1. Tests written and failing before implementation (where TDD applies)
2. Shared types before API/frontend consumers
3. Repository/entity before service
4. Service before controller
5. Frontend service before hooks before UI components
6. Story checkpoint before next priority

### Parallel Opportunities

- Phase 1: T002–T004 in parallel
- Phase 2: T006–T007, T009–T012, T014–T017, T020 in parallel after T005/T010
- Phase 3: T021–T024 tests in parallel; T030 parallel with T025–T029
- Phase 4: T031–T036 tests in parallel
- Phase 5: T041–T046 tests in parallel
- Phase 6–7: All integration tests marked [P] in parallel
- Phase 8: T062–T063, T064, T069 in parallel
- Phase 9: T070–T072, T073–T075, T079–T083 in parallel

---

## Implementation Strategy

### MVP First (User Stories 1–3)

1. Complete Phase 1: Setup verification
2. Complete Phase 2: Foundational (connector, migration, vault, shared types) — **CRITICAL**
3. Complete Phase 3: US1 — valid PAT connect
4. Complete Phase 4: US2 — invalid credential rejection
5. Complete Phase 5: US3 — secure GET and token lifecycle
6. **STOP and VALIDATE**: Integration tests for US-005 AC1–AC3 (SC-001, SC-002–SC-004)

### Incremental Delivery

1. Foundation → connector + DB + vault
2. US1 → connect API (core MVP)
3. US2 → error handling hardened
4. US3 → GET metadata + server-side retrieval
5. US4 → credential rotation
6. US5 → disconnect
7. US6 → Settings UI + minimal feedback
8. Polish → E2E, OpenAPI, acceptance matrix, regression

### Parallel Team Strategy

With multiple developers after Phase 2:

- Developer A: US1 → US2 (connect + errors)
- Developer B: US3 → US5 (GET + disconnect)
- Developer C: US4 (update semantics)
- Frontend developer: Phase 8 after US1 API lands; E2E in Phase 9

---

## Definition of Done

- [ ] All functional requirements FR-001–FR-022 implemented
- [ ] US-005 acceptance criteria AC1–AC3 pass automated integration and E2E tests (SC-001, GR-043)
- [ ] Valid PAT → active connection with `lastVerifiedAt`; no token in API response (SC-002)
- [ ] Invalid PAT → `FIGMA_AUTH_FAILED`; no active connection persisted (SC-003)
- [ ] Zero PAT exposure in API responses, client payloads, and server logs (SC-004, GR-033)
- [ ] DELETE → disconnected GET state (SC-005)
- [ ] OQ-04 documented as resolved; OAuth deferred (SC-006)
- [ ] US-005 vs US-006 scope boundary documented (SC-007)
- [ ] Unit tests for validation, vault, connector, and service logic (GR-040, FR-019)
- [ ] Integration tests for connect, auth failure, token non-exposure, disconnect, ownership (GR-041, FR-020)
- [ ] E2E Settings connect journey (GR-042, FR-021)
- [ ] OpenAPI documentation at `/docs` for all three endpoints (FR-018, GR-023)
- [ ] WCAG AA on Settings connect form (GR-014)
- [ ] US-001/US-002/US-003 regression passes (T080–T083)
- [ ] `review-report.md` completed before PR merge (GR-063)

---

## Evidence Reviewed

| Artifact | Path | Use |
|----------|------|-----|
| Feature specification | `specs/figma-connection/spec.md` | FR-001–FR-022, user stories US-1–US-6 |
| Implementation plan | `specs/figma-connection/plan.md` | Phases, file paths, testing strategy |
| Constitution | `.specify/memory/constitution.md` | GR-001–GR-095 governance gates |
| API contract | `docs/architecture/api-contract.md` § Figma Connection | Request/response shapes, error codes |
| Database schema | `docs/architecture/database-schema.md` § figma_connections | Table definition |
| ADR-002 | `docs/architecture/architecture-decisions.md` | Figma connector package |
| Implementation guidelines | `docs/architecture/implementation-guidelines.md` | Monorepo structure, Figma connector |
| Figma controller stub | `apps/api/src/modules/figma/figma.controller.ts` | CF-003 baseline |
| Settings placeholder | `apps/web/app/(protected)/settings/page.tsx` | CF-002 baseline |
| Migrations | `infra/migrations/` (001–003) | CF-004 — no figma_connections |
| Auth foundation | `apps/api/src/common/guards/auth.guard.ts`, `current-user.decorator.ts` | CF-001 |
| Integration harness | `apps/api/test/integration/session-protection.spec.ts` | Test bootstrap pattern |
| Frontend API layer | `apps/web/services/api.ts` | 401 interceptor risk (PA-009) |
| Shared types | `packages/shared-types/src/api-errors.ts` | Error code extension point |
| Reference tasks | `specs/role-based-access/tasks.md`, `specs/session-protection/tasks.md` | Structure and depth |

---

## Open Questions / Discovery Tasks

| ID | Question | Status | Affects Tasks |
|----|----------|--------|---------------|
| OQ-04 | Figma token model: PAT vs OAuth | **Resolved** | T026, T067 — user PAT MVP |
| OQ-04a | Numeric performance target for connect verification | **Open (non-blocking)** | T066 — loading state only; no timeout SLA |
| PA-011 | `token_vault_ref` VARCHAR(255) vs TEXT | **Non-blocking** | T010 — prefer TEXT in migration 004 |
| — | Disconnect: hard DELETE vs `revoked` status | **Non-blocking** | T060 — either satisfies FR-013; prefer DELETE for MVP |
| — | E2E Figma verification strategy | **PROPOSED** | T070–T072 — mock at API layer (PA-010) |

---

## Requirement → Task Traceability

| Requirement | Task IDs |
|-------------|----------|
| FR-001 | T002, T028, T044, T058, T080 |
| FR-002 | T001, T025, T027 |
| FR-003 | T023, T025, T032–T033, T036, T038 |
| FR-004 | T006–T009, T026, T037 |
| FR-005 | T021, T024, T026 |
| FR-006 | T031, T034–T035, T037, T068, T071 |
| FR-007 | T032–T033, T036, T038 |
| FR-008 | T003, T010–T012, T028, T079 |
| FR-009 | T013–T014, T026, T078 |
| FR-010 | T022, T041, T046–T048 |
| FR-011 | T040, T043 |
| FR-012 | T045, T049–T050 |
| FR-013 | T056–T061 |
| FR-014 | T041–T042, T047–T048 |
| FR-015 | T051–T055 |
| FR-016 | T066–T067 |
| FR-017 | T062, T064–T065 |
| FR-018 | T073, T087 |
| FR-019 | T009, T014, T023–T024, T035–T036, T045–T046, T053, T059, T062–T063, T074 |
| FR-020 | T021–T022, T031–T034, T041–T044, T051–T052, T056–T058, T079 |
| FR-021 | T070 |
| FR-022 | T010–T011, T018–T019 |
| SC-001 | T075, T084–T086 |
| SC-002 | T021–T022, T070 |
| SC-003 | T031, T034 |
| SC-004 | T022, T043 |
| SC-005 | T056, T072 |
| SC-006 | T077 |
| SC-007 | T076 |

---

## Task Traceability Matrix

| Task / Phase | Source Requirement | Plan Reference | Evidence |
|--------------|-------------------|----------------|----------|
| Phase 1 Setup | CF-001–CF-004, PA-007 | Gap Analysis | plan.md Evidence Reviewed |
| Phase 2 Foundational | FR-004, FR-009, FR-012, FR-022 | Phase 1 | ADR-002, database-schema.md |
| Phase 3 US1 | FR-002–FR-005, FR-008, FR-010, FR-015 | Phase 2 | US-005 AC1, SC-002 |
| Phase 4 US2 | FR-006–FR-007, FR-011 | Phase 3 | US-005 AC2, SC-003 |
| Phase 5 US3 | FR-010, FR-012, FR-014 | Phase 4 | US-005 AC3, SC-004 |
| Phase 6 US4 | FR-015, NA-003 | Phase 5 | spec US-4 |
| Phase 7 US5 | FR-013, SC-005 | Phase 6 | spec US-5 |
| Phase 8 US6 | FR-016–FR-017, GR-011–GR-014 | Phase 7 | spec US-6, NA-005 |
| Phase 9 Polish | FR-018–FR-021, GR-023, GR-042–GR-043 | Phase 8 | SC-001, SC-006–SC-007 |
| Unit tests (T009, T014, T023–T024, etc.) | GR-040, FR-019 | Testing Strategy | constitution |
| Integration tests (T021+, T031+, etc.) | GR-041, FR-020 | Testing Strategy | plan.md |
| E2E tests (T070–T072) | GR-042, FR-021 | Testing Strategy | plan.md |

---

## Notes

- **Total tasks**: 87 (T001–T087)
- **MVP critical path**: T005 → T010–T013 → T025–T029 → T021–T022 → T037–T039 → T047–T048
- **Do not re-scaffold auth** — extend US-003 `FigmaModule` stub only
- **Do not implement US-006 scope** — no dashboard status badge, no GR-013 empty-state guidance copy
- **Mock Figma in CI** — integration/E2E use mocked `FigmaConnector`; no real PAT in tests (PA-010)
- **E2E strategy**: Configure API test double or env flag to avoid real Figma API dependency in `figma-connection.spec.ts`
