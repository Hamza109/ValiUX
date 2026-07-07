# Implementation Plan: User Logout

**Branch**: `002-user-logout` | **Date**: July 3, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/user-logout/spec.md`

## Summary

Extend the US-001 authentication foundation with secure logout. An authenticated user selects **Sign out**; the client calls `POST /auth/logout`, the server revokes the JWT via a PostgreSQL denylist, the client clears `sessionStorage`, and the user is redirected to `/login`. Post-logout protected route access shows an appropriate login message (US-002 AC2).

**Technical approach (CONFIRMED — stakeholder decisions July 3, 2026):**

- **Frontend (Next.js):** Replace client-only `AuthProvider.logout` with `auth.service.logout()` → `POST /auth/logout`; enhance `RouteGuard` and login page for `?reason=` messages; resilient client-first session clear.
- **Backend (NestJS):** Add `POST /auth/logout` to `AuthController`; `LogoutUser` use case records `jti` in `token_revocations`; extend `JwtStrategy` to reject revoked tokens; add `jti` to JWT payload at login.
- **Database (PostgreSQL):** New `token_revocations` table (`jti`, `expires_at`, `revoked_at`).
- **API:** `POST /auth/logout` per `api-contract.md` — Bearer auth required, 204 No Content.

**Resolved decisions:** OQ-02a → PostgreSQL `token_revocations` denylist; OQ-02b → login message copy per spec NA-003.

---

## Technical Context

**Language/Version**: TypeScript strict mode — Node.js 22 LTS (backend), React 19 / Next.js 15+ (frontend) — **CONFIRMED** per US-001 implementation

**Primary Dependencies**: NestJS 11, `@nestjs/jwt`, Passport JWT strategy, Next.js App Router, TanStack Query v5, Axios, Tailwind + shadcn/ui — **CONFIRMED** from `apps/web`, `apps/api`

**Storage**: PostgreSQL 16+ — **CONFIRMED**; new `token_revocations` table [PROPOSED]

**Testing**: Vitest (frontend unit), Jest (backend unit), Supertest + Testcontainers (integration), Playwright (E2E logout journey) — **CONFIRMED** per US-001 stack

**Target Platform**: Web application (mobile/tablet/desktop) — **CONFIRMED** (GR-010)

**Project Type**: Monorepo (`apps/web` + `apps/api` + `packages/shared-types`) — **CONFIRMED**

**Performance Goals**: Logout API < 500ms average (GR-051); client clear + redirect < 1s perceived

**Constraints**: No tokens in logs (GR-033); WCAG AA on logout control (GR-014); client session clear even on API failure (GR-022)

**Scale/Scope**: Incremental auth feature — 1 API endpoint, DB migration, frontend logout flow enhancement, login message UX; builds on existing US-001 auth module

---

## Constitution Check

*GATE: Evaluated before design. Re-checked after design sections below.*

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic not in UI | GR-001 | **Pass** (planned) | Logout in `auth.service`, `AuthService.logout` use case | Dashboard button delegates to `useAuth.logout` only |
| Feature-based organization | GR-005 | **Pass** (planned) | Extend `modules/auth/`, `components/auth/` | Match US-001 structure |
| Responsive design | GR-010 | **Pass** (planned) | Logout control in existing header | No layout change required |
| Loading states | GR-011 | **Pass** (planned) | FR-011, US-4 | Disable sign-out during mutation |
| Meaningful errors | GR-012 | **Pass** (planned) | FR-009 login messages | User-safe copy only |
| WCAG AA | GR-014 | **Pass** (planned) | FR-013 | Keyboard-operable sign-out button |
| Input validation | GR-020 | **N/A** | No user input on logout | Bearer token from header |
| Consistent API responses | GR-021 | **Pass** (planned) | 204 for logout; 401 envelope unchanged | Follow api-contract |
| No unhandled exceptions | GR-022 | **Pass** (planned) | FR-010 client-first clear | try/finally in logout hook |
| Auth on protected resources | GR-030 | **Pass** (planned) | FR-008 revocation check | JwtStrategy denylist |
| Secure logging | GR-033 | **Pass** (planned) | FR-012 | No token/jti in logs |
| Unit tests for business logic | GR-040 | **Pass** (planned) | Logout use case, revocation repo | 80% target on new auth code |
| Integration tests for API/DB | GR-041 | **Pass** (planned) | POST /auth/logout, revoked token 401 | Testcontainers |
| E2E for critical journey | GR-042 | **Pass** (planned) | SC-005 logout journey | Playwright |
| Acceptance criteria verified | GR-043 | **Pass** (planned) | SC-001 | Map US-002 scenarios |
| Anti-hallucination | GR-093 | **Pass** | CONFIRMED vs PROPOSED labeled | OQ-02a/b resolved |
| Evidence traceability | GR-094 | **Pass** | Requirement Coverage Matrix | — |
| Assumption governance | GR-095 | **Pass** | Planning Assumptions section | — |

**Post-design re-check:** No constitution violations. Small US-001 extension (`jti` in JWT) justified for FR-006 server revocation.

---

## Project Structure

### Documentation (this feature)

```text
specs/user-logout/
├── spec.md              # Feature specification (input)
├── plan.md              # This file
├── tasks.md             # Task generator output
└── validation-report.md # Test validation output
```

### Source Code (repository root)

**Status:** US-001 auth foundation **IMPLEMENTED** in `apps/web`, `apps/api`, `packages/shared-types`.

```text
ux-validator/
├── apps/
│   ├── web/
│   │   ├── app/
│   │   │   ├── (auth)/login/page.tsx         # FR-009 message display
│   │   │   └── (protected)/dashboard/page.tsx # FR-001 logout trigger (exists)
│   │   ├── components/auth/
│   │   │   ├── AuthProvider.tsx              # FR-003, FR-004 — enhance logout
│   │   │   └── RouteGuard.tsx                # FR-008 — add ?reason=
│   │   ├── hooks/useAuth.ts                  # FR-002 logout mutation
│   │   ├── services/auth.service.ts          # FR-002 POST /auth/logout
│   │   └── tests/e2e/logout.spec.ts          # SC-005
│   └── api/
│       ├── src/modules/auth/
│       │   ├── auth.controller.ts            # POST /auth/logout
│       │   ├── auth.service.ts               # login jti + logout use case
│       │   └── strategies/jwt.strategy.ts    # FR-006 revocation check
│       ├── src/infrastructure/database/
│       │   ├── entities/token-revocation.entity.ts
│       │   └── repositories/token-revocation.repository.ts
│       └── test/
│           ├── unit/auth/logout.spec.ts
│           └── integration/auth/logout.e2e-spec.ts
├── packages/shared-types/src/auth.ts         # Logout types if needed
└── infra/migrations/
    └── 002_create_token_revocations.sql
```

**Structure Decision:** Extend existing US-001 auth slice; no new modules or routes beyond migration and tests.

---

## Complexity Tracking

No constitution violations. PostgreSQL denylist adds minimal complexity vs client-only logout; justified by US-002 AC1 "session is invalidated" and shared-device security (BRD §8).

---

## Technical Approach

### Confirmed architecture

| Area | Decision | Evidence |
|------|----------|----------|
| US-001 auth foundation | JWT Bearer, sessionStorage, RouteGuard | Implemented `apps/web`, `apps/api` |
| Logout API contract | `POST /auth/logout` → 204, auth required | `api-contract.md` (PROPOSED) |
| Client session store | memory + `sessionStorage` | `auth-storage.ts` |
| Session expiry | 86400 seconds | US-001 RD-002 |

### Proposed architecture

| Area | Decision | Evidence |
|------|----------|----------|
| Server revocation | PostgreSQL `token_revocations` by JWT `jti` | spec NA-001, FR-006 |
| JWT `jti` claim | UUID per token at login issuance | spec FR-007 |
| Login messages | `?reason=signed_out` / `?reason=auth_required` | spec NA-003, NA-006 |
| Client-first logout | Clear session in `finally` even if API fails | spec FR-010, NA-004 |
| Revocation check | `JwtStrategy.validate` queries denylist | FR-006 |

### Logout flow (PROPOSED)

```text
1. User clicks "Sign out" on dashboard (or authenticated screen)
2. useAuth.logout() sets isLoggingOut; calls auth.service.logout()
3. auth.service.logout() → POST /auth/logout (Bearer token attached)
4. AuthController.logout() → AuthService.revokeToken(jti from JWT payload)
5. TokenRevocationRepository.insert(jti, expiresAt)
6. Server returns 204 No Content
7. Client: clearSession(), AuthProvider session null, router.replace('/login?reason=signed_out')
8. If step 3–6 fail: still execute step 7 (FR-010)
9. Subsequent API calls with old token → JwtStrategy finds revoked jti → 401
10. User navigates to /dashboard → RouteGuard → /login?reason=auth_required + message
```

---

## Architecture Impact

### Frontend

| Impact | Detail |
|--------|--------|
| `auth.service.ts` | Add `logout(): Promise<void>` calling `POST /auth/logout` |
| `useAuth.ts` | Logout mutation with `isLoggingOut` state |
| `AuthProvider.tsx` | Delegate logout to service; client clear + redirect |
| `RouteGuard.tsx` | Redirect to `/login?reason=auth_required` |
| `login/page.tsx` | Read `reason` search param; display info alert (FR-009) |
| `api.ts` | Ensure 401 interceptor does not loop during logout |
| `dashboard/page.tsx` | Disable sign-out button while `isLoggingOut` |

### Backend

| Impact | Detail |
|--------|--------|
| `AuthController` | Add `POST /auth/logout` (protected, not `@Public()`) |
| `AuthService` | `logout(userId, jti, exp)` revocation; login adds `jti` to JWT payload |
| `JwtStrategy` | Inject `TokenRevocationRepository`; reject if `jti` revoked |
| `TokenRevocationRepository` | `isRevoked(jti)`, `revoke(jti, expiresAt)` |
| Migration | `002_create_token_revocations.sql` |

### Database

| Impact | Detail |
|--------|--------|
| New table | `token_revocations` (`jti` PK, `user_id`, `expires_at`, `revoked_at`) |
| Index | `expires_at` for future cleanup job (deferred) |

### Infrastructure

| Impact | Detail |
|--------|--------|
| Migration runner | Apply `002_create_token_revocations.sql` |
| No new env vars | Uses existing `DATABASE_URL`, `JWT_SECRET` |

---

## Components

### Frontend — Update

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `auth.service.ts` | `logout()` HTTP call | FR-002 |
| `useAuth.ts` | Logout mutation, `isLoggingOut` | FR-002, FR-011, GR-001 |
| `AuthProvider.tsx` | Orchestrate service + clear + redirect | FR-003, FR-004, FR-010 |
| `RouteGuard.tsx` | Redirect with `reason=auth_required` | FR-008 |
| `login/page.tsx` | Display reason-based message | FR-009, GR-014 |
| `dashboard/page.tsx` | Wire sign-out with loading state | FR-001, FR-011, FR-013 |

### Backend — Create / Update

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `AuthController.logout` | `POST /auth/logout` → 204 | FR-002, FR-005 |
| `AuthService.logout` | Record revocation | FR-006 |
| `AuthService.login` | Add `jti` to JWT payload | FR-007 |
| `JwtStrategy` | Denylist check in validate | FR-006 |
| `TokenRevocationEntity` | ORM mapping | FR-006 |
| `TokenRevocationRepository` | Persist/query revocations | FR-006 |

---

## Data Model Changes

### New table (PROPOSED)

**`token_revocations`**

| Column | Type | Notes |
|--------|------|-------|
| `jti` | VARCHAR(36) PK | JWT ID from token payload |
| `user_id` | UUID FK → users.id | Audit; optional for MVP |
| `expires_at` | TIMESTAMPTZ | Match JWT `exp`; enables TTL cleanup |
| `revoked_at` | TIMESTAMPTZ DEFAULT now() | Audit |

**Index:** `idx_token_revocations_expires_at` on `expires_at`

### Validation rules

- `jti` required, non-empty UUID format
- `expires_at` must be future or near-future at revocation time

---

## API Design

### Endpoints (in scope)

#### `POST /auth/logout` (PROPOSED — `api-contract.md`)

| Attribute | Detail |
|-----------|--------|
| Auth | Required — Bearer JWT |
| Request body | None |
| Success 204 | No content |
| Error 401 | Missing/invalid/expired/revoked token |
| Error 500 | System error — client still clears local session (FR-010) |

### US-001 extension

#### `POST /auth/login` — JWT payload addition

| Change | Detail |
|--------|--------|
| JWT claims | Add `jti: uuid` to signed payload (FR-007) |
| Response | Unchanged — `accessToken`, `expiresIn`, `user` |

### Error handling

| Scenario | HTTP | Client behavior |
|----------|------|-----------------|
| Valid logout | 204 | Clear session, redirect `?reason=signed_out` |
| Already revoked / invalid token | 401 | Clear session, redirect login (FR-010) |
| Server error | 500 | Clear session, redirect login (FR-010) |

---

## UI / UX Changes

### Updated screens

| Screen | Change |
|--------|--------|
| Dashboard header | Sign out calls API; disabled while logging out |
| Login page | Info banner for `signed_out` and `auth_required` reasons |
| Protected routes | RouteGuard passes `auth_required` reason |

### Messages (CONFIRMED — spec NA-003)

| `reason` | Message |
|----------|---------|
| `signed_out` | "You have been signed out." |
| `auth_required` | "Please sign in to continue." |
| (missing/unknown) | No banner — default login page |

### Accessibility (FR-013, GR-014)

- Sign out: `<button type="button">` with clear label, focus ring
- Login info banner: `role="status"` `aria-live="polite"`
- Disabled sign-out during logout prevents double-submit

---

## Security Considerations

| Area | Approach | Governance |
|------|----------|------------|
| Token revocation | PostgreSQL denylist by `jti` | BRD §8, FR-006 |
| Logout auth required | Bearer token validates identity before revoke | api-contract |
| Client clear | Always clear sessionStorage on logout | Shared-device safety |
| Logging | Log logout event metadata only (user id); never token/jti | GR-033 |
| Denylist growth | Rows expire with JWT `exp`; cleanup job deferred | NA-007 |

### Security risks

| Risk | Mitigation |
|------|------------|
| API logout fails; token still valid server-side | Client cleared; document risk; user can wait for natural expiry |
| Stolen token before logout | Out of scope — same as US-001 JWT model |
| Race: API call in flight after logout | 401 interceptor clears residual state |

---

## Performance Considerations

| Target | Approach |
|--------|----------|
| Logout API < 500ms (GR-051) | Single INSERT into `token_revocations`; indexed `jti` PK lookup |
| Denylist check on each request | O(1) PK lookup by `jti`; acceptable for Phase 1 scale |
| No N+1 (GR-052) | Single query in JwtStrategy validate |

---

## Testing Strategy

### Unit Tests

| Target | Cases |
|--------|-------|
| `AuthService.logout` | Inserts revocation; idempotent second logout |
| `AuthService.login` | JWT payload includes `jti` |
| `TokenRevocationRepository` | isRevoked true/false |
| `JwtStrategy` | Rejects revoked `jti` |
| `useAuth.logout` | Clears session on success and API failure |
| `login/page` | Renders correct message per `reason` |

### Integration Tests

| Target | Cases |
|--------|-------|
| `POST /auth/logout` | 204 with valid token; subsequent protected call 401 |
| `POST /auth/logout` | 401 without token |
| Revoked token | Login → logout → reuse token → 401 |

### End-to-End Tests

| Journey | Steps |
|---------|-------|
| Successful logout (SC-002) | Login → dashboard → sign out → login page with message → `/dashboard` redirects with `auth_required` |
| Token invalidation (SC-004) | Login → logout → API call with saved token → 401 |
| Resilient logout (US-3) | Mock API failure → still on login, no session |

### Acceptance Tests

| Scenario | Test type |
|----------|-----------|
| US-002 AC1 | E2E + integration |
| US-002 AC2 | E2E |
| US-3 API failure | Unit + E2E |
| US-4 keyboard logout | E2E a11y |

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| US-001 login JWT lacks `jti` until updated | Medium — blocks revocation | Include login change in US-002 Phase 1 |
| Client-only logout if revocation fails | Medium on shared devices | FR-010 + monitoring; retry optional |
| `token_revocations` table growth | Low | `expires_at` index; deferred cleanup job |
| 401 interceptor conflicts with logout flow | Low | Skip redirect if already on `/login` or logging out |

---

## Dependencies

### Internal Dependencies

| Dependency | Status |
|------------|--------|
| US-001 auth module | **IMPLEMENTED** |
| PostgreSQL migrations infrastructure | **IMPLEMENTED** |
| `AuthGuard`, `JwtStrategy` | **IMPLEMENTED** — extend |

### External Services

None beyond existing PostgreSQL.

### Story dependencies

| Story | Relationship |
|-------|--------------|
| US-001 | **Required** — implemented |

---

## Implementation Phases

### Phase 1: Foundation — Token Revocation Infrastructure

- Migration `002_create_token_revocations.sql`
- `TokenRevocationEntity` + repository
- Add `jti` to JWT at login (US-001 extension)
- `JwtStrategy` denylist check

**Delivers:** FR-006, FR-007 infrastructure.

### Phase 2: User Story 1 — Successful Logout (P1)

- `POST /auth/logout` endpoint
- `auth.service.logout` frontend
- Enhanced `useAuth` / `AuthProvider` logout
- Dashboard sign-out wiring with loading state

**Delivers:** FR-001–FR-005, SC-002.

### Phase 3: User Story 2 — Post-Logout Protected Access (P1)

- `RouteGuard` → `/login?reason=auth_required`
- Login page message banner
- Logout redirect → `?reason=signed_out`
- Integration test: revoked token 401

**Delivers:** FR-008, FR-009, SC-003, SC-004.

### Phase 4: User Story 3 — Logout Resilience (P2)

- Client `finally` block clears session on API failure
- 401 interceptor guard during logout

**Delivers:** FR-010.

### Phase 5: User Story 4 — Accessibility (P2)

- Sign-out keyboard/a11y verification
- Login banner `aria-live`

**Delivers:** FR-013, SC-006.

### Phase 6: Polish

- E2E logout journey (GR-042, SC-005)
- OpenAPI annotation for `POST /auth/logout` (GR-023)
- Secure logging audit (GR-033)
- Acceptance matrix (GR-043, SC-001)

---

## Evidence Reviewed

| Artifact | Path | Use |
|----------|------|-----|
| Feature specification | `specs/user-logout/spec.md` | Requirements |
| US-001 spec/plan/tasks | `specs/user-login/` | Session model, conventions |
| API contract | `docs/architecture/api-contract.md` | POST /auth/logout |
| Constitution | `.specify/memory/constitution.md` | Governance |
| AuthProvider (current) | `apps/web/components/auth/AuthProvider.tsx` | Client-only logout gap |
| Auth module (current) | `apps/api/src/modules/auth/` | Extension point |
| Repository state | Workspace inspection | US-001 implemented |

---

## Planning Assumptions

| ID | Assumption | Label |
|----|------------|-------|
| PA-001 | PostgreSQL denylist for revocation (not Redis) | **CONFIRMED** — July 3, 2026 |
| PA-002 | Login message copy per spec NA-003 | **CONFIRMED** |
| PA-003 | Client clears session even if API fails | **ASSUMPTION** — FR-010 |
| PA-004 | `jti` added to login JWT as part of this feature | **PROPOSED** — FR-007 |
| PA-005 | Logout button remains on dashboard header only for US-002 | **ASSUMPTION** — sufficient for P2 scope |
| PA-006 | Revocation cleanup cron deferred | **ASSUMPTION** — NA-007 |

---

## Open Questions

| ID | Question | Blocking | Plan impact |
|----|----------|----------|-------------|
| OQ-02a | Server-side revocation mechanism | **Resolved** | PostgreSQL `token_revocations` |
| OQ-02b | Login page message copy | **Resolved** | NA-003 strings |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Evidence | Status |
|----------------|------------------------|----------|--------|
| FR-001 | Dashboard sign-out button | dashboard/page.tsx | Planned |
| FR-002 | `auth.service.logout` + `POST /auth/logout` | api-contract.md | Planned |
| FR-003 | `clearSession()` in AuthProvider | auth-storage.ts | Planned |
| FR-004 | `router.replace('/login?reason=signed_out')` | spec FR-004 | Planned |
| FR-005 | Controller returns 204 | api-contract.md | Planned |
| FR-006 | `token_revocations` + JwtStrategy check | spec NA-001 | Planned |
| FR-007 | `jti` in login JWT payload | auth.service.login | Planned |
| FR-008 | RouteGuard `?reason=auth_required` | RouteGuard.tsx | Planned |
| FR-009 | Login page info banner | login/page.tsx | Planned |
| FR-010 | `finally` clear on API error | useAuth.logout | Planned |
| FR-011 | Disabled sign-out while pending | dashboard, useAuth | Planned |
| FR-012 | Logger redaction | existing T022 pattern | Planned |
| FR-013 | Accessible sign-out button | dashboard header | Planned |
| SC-001 | Acceptance test matrix | Phase 6 | Planned |
| SC-002 | E2E logout happy path | Phase 6 | Planned |
| SC-003 | E2E post-logout gate + message | Phase 3 | Planned |
| SC-004 | Integration revoked token 401 | Phase 3 | Planned |
| SC-005 | Playwright logout.spec.ts | Phase 6 | Planned |
| SC-006 | a11y audit sign-out | Phase 5 | Planned |

---

## Ready for Task Generator

| Check | Status |
|-------|--------|
| All FR-001–FR-013 mapped | Yes |
| Constitution gates evaluated | Yes |
| PROPOSED vs CONFIRMED labeled | Yes |
| No blocking open questions | Yes |
| Builds on implemented US-001 | Yes |
| Testing strategy defined | Yes |

**Recommendation:** Task generator may proceed.
