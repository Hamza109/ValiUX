# Validation Report

## Executive Summary

| Field | Value |
|-------|-------|
| **Feature Name** | Connect Figma API Credentials (US-005) |
| **Feature Branch** | `005-figma-connection` |
| **Review Date** | July 4, 2026 |
| **Reviewer** | Test Validation Agent |
| **Overall Status** | Planning complete — ready for pre-implementation handoff |
| **Overall Readiness Score** | **91 / 100** |
| **Implementation Readiness Decision** | **Approved** |
| **Blocking Issues** | **0** |
| **Constitution Applied** | Yes |
| **Ready for Implementation** | **Yes** |
| **Next Recommended Agent** | `speckit-implement` or `lead-developer-agent` (implementation orchestration) |

Planning artifacts for US-005 are complete, internally consistent, and traceable to backlog acceptance criteria, BRD §7.2/§8, GR-032/GR-033, and architecture evidence. **OQ-04 is resolved** for MVP (user-provided PAT, encrypted at rest; platform OAuth deferred). **US-005 vs US-006 scope boundary** is documented consistently across all three artifacts. No source code implementation or test execution was performed in this validation — readiness reflects planning and test-planning quality only.

---

## Evidence Reviewed

| Artifact | Path | Status |
|----------|------|--------|
| Feature specification | `specs/figma-connection/spec.md` | Reviewed — **Approved** |
| Implementation plan | `specs/figma-connection/plan.md` | Reviewed — 801 lines |
| Task list | `specs/figma-connection/tasks.md` | Reviewed — 87 tasks (T001–T087) |
| Project constitution | `.specify/memory/constitution.md` | Reviewed — v1.0 Active |
| User story US-005 | `docs/backlog/user-stories.md` § US-005 | Reviewed — AC aligned; OQ-04 stale in backlog |
| User story US-006 | `docs/backlog/user-stories.md` § US-006 | Reviewed — boundary defined in spec/plan/tasks |
| User story US-007 | `docs/backlog/user-stories.md` § US-007 | Reviewed — basic disconnect absorbed into US-005 scope |
| US-003 / US-004 artifacts | `specs/session-protection/`, `specs/role-based-access/` | Reviewed — dependency baseline |
| Reference validation reports | `specs/session-protection/validation-report.md`, `specs/role-based-access/validation-report.md` | Reviewed — structure template |
| API contract | `docs/architecture/api-contract.md` § Figma Connection | Reviewed — PROPOSED shapes, `FIGMA_AUTH_FAILED`, `FIGMA_TOKEN_INVALID` |
| Database schema | `docs/architecture/database-schema.md` § `figma_connections` | Reviewed — PROPOSED table, `user_id` UNIQUE |
| ADR-002 | `docs/architecture/architecture-decisions.md` | Reviewed — `FigmaConnector` in `packages/figma-connector` |
| Implementation guidelines | `docs/architecture/implementation-guidelines.md` | Referenced in plan — Figma connector, token vault |
| Figma controller stub | `apps/api/src/modules/figma/figma.controller.ts` | **Confirmed** — GET/PUT/DELETE return 501; no `@CurrentUser()` |
| Settings placeholder | `apps/web/app/(protected)/settings/page.tsx` | **Confirmed** — `ProtectedPlaceholder` only |
| Migrations | `infra/migrations/` | **Confirmed** — 001–003 only; no `004_create_figma_connections.sql` |
| `packages/figma-connector` | `packages/` | **Not present** — expected gap per plan |
| Shared error codes | `packages/shared-types/src/api-errors.ts` | **Confirmed** — no `FIGMA_*` codes yet |
| Frontend API interceptor | `apps/web/services/api.ts` | **Confirmed** — clears session on all 401s (PA-009 risk) |
| Auth foundation | `apps/api/src/common/guards/auth.guard.ts`, `current-user.decorator.ts` | **Confirmed** — US-003 implemented |
| Integration harness | `apps/api/test/integration/session-protection.spec.ts` | **Confirmed** — pattern for `figma-connection.spec.ts` |

**No test execution evidence reviewed; validation is limited to test planning readiness.**

---

## OQ-04 Resolution Summary

| Aspect | Decision | Status | Evidence |
|--------|----------|--------|----------|
| MVP token model | User-provided Figma Personal Access Token (PAT) pasted in Settings | **Resolved** | `spec.md` Stakeholder Decisions, Open Questions OQ-04; `plan.md` Summary; `tasks.md` T026 |
| Verification | `GET /v1/me` (or equivalent) via `FigmaConnector.verifyConnection()` | **Resolved** | FR-004, NA-002, plan Technical Approach |
| Storage | Encrypted at rest in `token_vault_ref`; env-managed key (`FIGMA_TOKEN_ENCRYPTION_KEY`) | **Resolved** | FR-009, NA-001, OQ-04 table in spec |
| Platform-managed OAuth | Deferred to future story | **Deferred** | spec Out of Scope; NA-006; SC-006 |
| Backlog A-02 / OQ-04 marker | Still shows `[NEEDS CLARIFICATION]` on US-005 | **Stale** | `user-stories.md` § US-005 — non-blocking housekeeping |
| OQ-04a numeric connect latency SLA | Not specified | **Open (non-blocking)** | spec NFR Performance; plan OQ-04a; GR-011 loading state sufficient |

---

## US-005 vs US-006 Boundary Summary

| Capability | US-005 (this feature) | US-006 (separate story) | Consistent across artifacts |
|------------|----------------------|-------------------------|----------------------------|
| Connect / update PAT | Yes — `PUT /figma/connection` + Settings form | No | **Yes** — spec FR-002/FR-015/FR-016; plan Phase 2/7; tasks Phase 3/8 |
| Disconnect credentials | Yes — `DELETE /figma/connection` + Settings action | No | **Yes** — spec FR-013, US-5; plan Phase 6; tasks Phase 7 |
| Minimal GET for connect-flow feedback | Yes — `{ connected, status, lastVerifiedAt }` | No | **Yes** — spec FR-014, US-6; plan Minimal GET scope |
| Persistent status display (dashboard, dedicated panel) | No | Yes | **Yes** — spec Out of Scope US-006; plan Frontend Impact |
| Empty-state guidance copy (GR-013) | No — deferred | Yes | **Yes** — spec NA-005; plan GR-013 Deferred; tasks note line 465 |
| Token never shown in UI | Yes — both stories | Yes | **Yes** — US-005 AC3; US-006 AC3 in backlog |

**Note on US-007 (Disconnect):** Backlog lists disconnect as US-007 (P2 Non-MVP). US-005 spec explicitly includes `DELETE` API and Settings disconnect in connect/update/delete credential lifecycle; US-007 is scoped to **extended disconnect UX polish** only (`spec.md` Out of Scope). This is intentional scope consolidation and is documented — not a blocking inconsistency.

---

## Missing Evidence

| Item | Impact | Status |
|------|--------|--------|
| Migration `004_create_figma_connections.sql` | Cannot persist connections | **Planned** — T010 |
| `packages/figma-connector` | ADR-002 adapter | **Planned** — T005–T009 |
| `TokenVaultService` | GR-032 encrypted storage | **Planned** — T013 |
| `FigmaConnectionService` + real controller handlers | Core API | **Planned** — T025–T029, T047–T048, T060–T061 |
| Settings PAT connect UI | FR-016 | **Planned** — T064–T067 |
| `FIGMA_*` error codes in shared-types | GR-021 | **Planned** — T015 |
| Axios `FIGMA_AUTH_FAILED` session preserve | UX on bad PAT | **Planned** — T068 |
| Integration tests `figma-connection.spec.ts` | GR-041 | **Planned** — T021+, T030 |
| E2E `figma-connection.spec.ts` | GR-042 | **Planned** — T070–T072 |
| `acceptance-matrix.md` | GR-043 | **Planned** — T075–T077 |
| `secure-logging-audit.md` | FR-011 | **Planned** — T040 |
| US-005 implementation | Source code | **Not started** (expected) |
| Test execution / CI results | Implementation verification | **Not available** — pre-implementation validation |

---

## Specification Findings

### Strengths

- All Spec Kit mandatory sections present: User Scenarios, Requirements, NFRs, Success Criteria, Confirmed Facts, Assumptions, Dependencies, Out of Scope, Open Questions, Requirement Traceability, Evidence & Traceability.
- Six feature user stories (US1–US6) prioritized P1/P2 with explicit **Independent Test** statements — independently deliverable and testable.
- 22 atomic functional requirements (FR-001–FR-022) with governance citations (GR-001, GR-011–GR-014, GR-020–GR-023, GR-030–GR-033, GR-040–GR-043).
- All three US-005 backlog acceptance criteria mapped: AC1 → US1 + FR-005; AC2 → US2 + FR-006; AC3 → US3 + FR-010–FR-012.
- OQ-04 resolved with explicit MVP decision; platform OAuth deferred (NA-006, SC-006).
- US-005 vs US-006 boundary explicit in Stakeholder Decisions, FR-014, Out of Scope, NA-005, SC-007.
- Edge cases cover unauthenticated access, Figma API unavailable, concurrent connect, token format boundaries, failed rotation, cross-user access.
- CONFIRMED vs PROPOSED labeling aligns with GR-093; builds on US-001/US-003/US-004 without re-opening auth.
- Confirmed Facts (CF-001–CF-009) grounded in codebase inspection references.

### Gaps

| ID | Finding | Severity |
|----|---------|----------|
| SF-01 | Backlog US-005 still lists OQ-04 open and A-02 `[NEEDS CLARIFICATION]` — resolved in spec/plan/tasks | Low — non-blocking housekeeping |
| SF-02 | OQ-04a: no numeric SLA for `PUT /figma/connection` including Figma round-trip — marked `[NEEDS CLARIFICATION]` in NFR | Low — GR-011 loading state mitigates |
| SF-03 | `FIGMA_API_ERROR` (502 upstream failure) defined in plan/tasks but not listed as explicit FR in spec — covered by edge cases and GR-012/GR-022 | Low — implement per plan |
| SF-04 | US-007 backlog disconnect story overlaps US-005 disconnect scope — spec documents consolidation; backlog dependency tree not updated | Low — documented in spec Out of Scope |
| SF-05 | GR-080 deployment monitoring/rollback not addressed in spec NFRs | Low — env vars documented in plan |

---

## Planning Findings

### Strengths

- Every FR-001–FR-022 and SC-001–SC-007 mapped in Requirement Coverage Matrix.
- Gap analysis documents CONFIRMED implemented vs NOT IMPLEMENTED with file-level evidence (18 capability rows).
- Connect flow sequence diagram documents validate → verify → encrypt → persist → respond.
- Eight implementation phases align with spec user-story priorities and dependency order.
- Constitution Check evaluates 24 governance gates — all pass or explicitly deferred (GR-013 → US-006).
- New abstractions (`packages/figma-connector`, `TokenVaultService`) justified in Complexity Tracking per ADR-002 and GR-032.
- Security, performance, API design, UI/UX, and testing strategies are comprehensive.
- Risk register covers `FIGMA_AUTH_FAILED` 401 session logout, CI Figma flakiness, ciphertext column size, US-006 scope creep.
- Builds on US-003 auth — explicit "do not re-scaffold JWT/AuthGuard".

### Gaps

| ID | Finding | Severity |
|----|---------|----------|
| PF-01 | `token_vault_ref` VARCHAR(255) in `database-schema.md` vs TEXT in plan/tasks (PA-011) — tasks prefer TEXT | Low — T010 resolves at implement |
| PF-02 | Disconnect semantics (hard DELETE vs `revoked` status) left open — either satisfies FR-013 | Low — T060 |
| PF-03 | GR-080 deployment readiness (monitoring, rollback) not in plan phases — acceptable for feature-scoped MVP | Low — optional polish |
| PF-04 | Encryption key rotation documented as MVP limitation only — no re-encryption story | Low — deferred risk |

---

## Task Findings

### Strengths

- 87 tasks (T001–T087) with unique IDs, `[USn]` story labels, and exact file paths throughout.
- Grouped by 9 phases matching plan; Phase 2 (Foundational) correctly blocks Phases 3–8.
- Test tasks cover unit (GR-040), integration (GR-041), and E2E (GR-042) per constitution.
- Definition of Done includes US-001/US-002/US-003 regression (T080–T083), acceptance matrix (T075–T077), and `review-report.md` hook (GR-063).
- Parallel opportunities and user-story dependency table documented.
- Requirement → Task traceability table covers all FR-001–FR-022 and SC-001–SC-007.
- Explicit guardrails: "Do not re-scaffold auth", "Do not implement US-006 scope", "Mock Figma in CI" (PA-010).
- MVP critical path documented: T005 → T010–T013 → T025–T029 → error handling → GET/disconnect → frontend → E2E.

### Gaps

| ID | Finding | Severity |
|----|---------|----------|
| TF-01 | No automated accessibility (axe/WCAG) test task — GR-014 covered by implementation checklist only | Low — manual/E2E review acceptable for MVP |
| TF-02 | E2E Figma mock strategy (env flag vs test double) proposed in PA-010 but not pinned to a specific mechanism in T070 | Low — discover during T030/T070 |
| TF-03 | T040 creates `secure-logging-audit.md` — good; no task to verify log capture in CI beyond T043 integration assertion | Low — T043 sufficient for MVP |
| TF-04 | Frontend ownership isolation not E2E-tested — API ownership covered by T079 | Low — API is authoritative |

---

## Cross-Artifact Consistency

| Check | Result |
|-------|--------|
| Spec FR IDs referenced in plan Requirement Coverage Matrix | **Pass** — FR-001–FR-022, SC-001–SC-007 |
| Plan phases reflected in task phases | **Pass** — Phases 1–8 map to task Phases 1–9 |
| OQ-04 resolution consistent across spec, plan, tasks | **Pass** |
| US-005 vs US-006 boundary consistent across spec, plan, tasks | **Pass** |
| Branch name `005-figma-connection` consistent | **Pass** |
| US-003/US-004 dependencies acknowledged; no auth re-scaffold | **Pass** |
| `api-contract.md` request/response/error codes reflected | **Pass** — T001 verification task |
| `database-schema.md` `figma_connections` reflected in migration task | **Pass** — T010 (TEXT override for PA-011) |
| Backlog US-005 AC1–AC3 covered by tasks | **Pass** |
| Disconnect scope vs US-007 backlog | **Pass (documented consolidation)** |

---

## Constitution Compliance

| Rule ID | Requirement | Status | Evidence |
|---------|-------------|--------|----------|
| GR-001 | Business logic not in UI | **Pass** (planned) | `FigmaConnectionService`, `figma-connection.service.ts`, TanStack Query hooks |
| GR-002 | Single responsibility | **Pass** (planned) | Connector / Vault / Service separation per ADR-002 |
| GR-003 | Reuse before creation | **Pass** (planned) | Extends AuthGuard, `@CurrentUser()`, RolesGuard, ValidationPipe |
| GR-004 | No circular dependencies | **Pass** (planned) | `figma-connector` framework-agnostic |
| GR-005 | Feature-based organization | **Pass** (planned) | `modules/figma/`, `packages/figma-connector/` |
| GR-010 | Responsive design | **Pass** (planned) | Settings under `ResponsiveLayout` (T067) |
| GR-011 | Loading states | **Pass** (planned) | Connect form pending state (T066) |
| GR-012 | Meaningful errors | **Pass** (planned) | `FIGMA_AUTH_FAILED`, `FIGMA_TOKEN_INVALID`, `figma-messages.ts` |
| GR-013 | Empty states | **Deferred** | US-006 owns persistent empty-state guidance (NA-005) |
| GR-014 | WCAG AA | **Pass** (planned) | Labeled input, `aria-live`, `aria-busy` (T066) |
| GR-020 | Input validation | **Pass** (planned) | DTO + service validation before Figma call (T025, T038) |
| GR-021 | Consistent API responses | **Pass** (planned) | Response envelope + shared error codes (T015) |
| GR-022 | No unhandled exceptions | **Pass** (planned) | Map upstream Figma errors (T039) |
| GR-023 | API documentation | **Pass** (planned) | OpenAPI on GET/PUT/DELETE (T073, T087) |
| GR-030 | Auth on protected resources | **Pass** (confirmed) | Global AuthGuard; Figma routes not `@Public()` |
| GR-031 | Authorization enforcement | **Pass** (planned) | All reads/writes scoped to JWT `sub` (T028, T079) |
| GR-032 | Secret management | **Pass** (planned) | Encrypted `token_vault_ref`; env key (T013, T017, T078) |
| GR-033 | Secure logging | **Pass** (planned) | Log redaction audit (T040, T043) |
| GR-040 | Unit tests | **Pass** (planned) | Connector, vault, DTO, service, hook specs |
| GR-041 | Integration tests | **Pass** (planned) | Connect/disconnect/auth-failure matrix (T021+) |
| GR-042 | E2E critical journeys | **Pass** (planned) | Settings connect journey (T070–T072) |
| GR-043 | Acceptance criteria verified | **Pass** (planned) | Acceptance matrix (T075–T077) |
| GR-051 | API performance | **Pass** (planned) | GET < 500ms DB-only; connect loading state |
| GR-052 | No N+1 queries | **Pass** (planned) | Single row lookup by indexed `user_id` |
| GR-060–GR-062 | Spec, plan, tasks required | **Pass** | All artifacts present |
| GR-063 | PR review report | **Pending** | Post-implementation per DoD |
| GR-093 | Anti-hallucination | **Pass** | CONFIRMED/PROPOSED labeled throughout |
| GR-094 | Evidence traceability | **Pass** | Matrices in spec, plan, tasks |
| GR-095 | Assumption governance | **Pass** | NA-001–NA-007, PA-001–PA-011 documented |

**Violations:** None. GR-013 deferral to US-006 is explicit and justified.

---

## Requirement Coverage

| Requirement | Planned Component | Task Coverage | Evidence | Status |
|-------------|-------------------|---------------|----------|--------|
| FR-001 | Global `AuthGuard` on FigmaController | T002, T028, T044, T058, T080 | `figma.controller.ts` stub; CF-001 | Covered |
| FR-002 | `PutFigmaConnectionDto` + PUT handler | T001, T025, T027 | `api-contract.md` PUT body | Covered |
| FR-003 | DTO + service PAT validation | T023, T025, T032–T033, T036, T038 | GR-020 | Covered |
| FR-004 | `packages/figma-connector` `verifyConnection` | T006–T009, T026, T037 | ADR-002 | Covered |
| FR-005 | Set `active` + `lastVerifiedAt` on success | T021, T024, T026 | US-005 AC1 | Covered |
| FR-006 | 401 `FIGMA_AUTH_FAILED` on verify failure | T031, T034–T035, T037, T068, T071 | US-005 AC2 | Covered |
| FR-007 | 422 `FIGMA_TOKEN_INVALID` on input failure | T032–T033, T036, T038 | `api-contract.md` | Covered |
| FR-008 | `user_id` UNIQUE + ownership scoping | T003, T010–T012, T028, T079 | `database-schema.md` | Covered |
| FR-009 | `TokenVaultService` encrypt before persist | T013–T014, T026, T078 | GR-032, NA-001 | Covered |
| FR-010 | Strip token from all responses | T022, T041, T046–T048 | GR-033 | Covered |
| FR-011 | Log redaction | T040, T043 | GR-033 | Covered |
| FR-012 | `TokenVaultService.resolveToken` server-side | T045, T049–T050 | ADR-002, US-008 downstream | Covered |
| FR-013 | DELETE handler + credential removal | T056–T061 | `api-contract.md` DELETE | Covered |
| FR-014 | Minimal GET metadata shape | T041–T042, T047–T048 | US-005 vs US-006 boundary | Covered |
| FR-015 | PUT upsert/replace semantics | T051–T055 | US-4 acceptance | Covered |
| FR-016 | Settings PAT form with loading/error | T066–T067 | `settings/page.tsx` placeholder | Covered |
| FR-017 | Service + hook layer; thin UI | T062, T064–T065 | GR-001 | Covered |
| FR-018 | OpenAPI on GET/PUT/DELETE | T073, T087 | GR-023 | Covered |
| FR-019 | Unit tests for validation + verify logic | T009, T014, T023–T024, T035–T036, T045–T046, T053, T059, T062–T063, T074 | GR-040 | Covered |
| FR-020 | Integration tests connect/fail/disconnect | T021–T022, T031–T034, T041–T044, T051–T052, T056–T058, T079 | GR-041 | Covered |
| FR-021 | E2E Settings connect journey | T070 | GR-042 | Covered |
| FR-022 | Migration 004 `figma_connections` | T010–T011, T018–T019 | `database-schema.md` | Covered |
| SC-001 | Automated integration + E2E suite | T075, T084–T086 | GR-043 | Covered |
| SC-002 | Valid PAT → active, no token in response | T021–T022, T070 | US-005 AC1 | Covered |
| SC-003 | Invalid PAT → `FIGMA_AUTH_FAILED`, no persist | T031, T034 | US-005 AC2 | Covered |
| SC-004 | Zero PAT exposure in responses/logs | T022, T043 | US-005 AC3 | Covered |
| SC-005 | DELETE → disconnected GET | T056, T072 | US-5 | Covered |
| SC-006 | OQ-04 documented as resolved | T077 | spec Open Questions | Covered |
| SC-007 | US-005 vs US-006 boundary documented | T076 | spec Out of Scope | Covered |

### Orphan Analysis

| Type | Items | Status |
|------|-------|--------|
| Orphan requirements | None | All FR/SC mapped |
| Orphan tasks | None identified | T001–T004 setup tasks trace to CF/PA verification |
| Missing coverage | Automated WCAG test for Settings form | Low — TF-01 |

---

## Test Planning Readiness

| Test Layer | Planned Coverage | Task IDs | Readiness |
|------------|------------------|----------|-----------|
| Unit — connector | Valid token, auth failure, timeout/retry | T009 | **Ready** |
| Unit — vault | Encrypt/decrypt round-trip, wrong key | T014, T045 | **Ready** |
| Unit — DTO/service | PAT validation, connect orchestration, rotation | T023–T024, T035–T036, T046, T053, T059 | **Ready** |
| Unit — frontend | Hook states, Axios interceptor | T062–T063 | **Ready** |
| Integration — connect | Valid PAT → 200 active; no token in body | T021–T022 | **Ready** |
| Integration — auth failure | Invalid PAT → 401; empty/oversized → 422; no persist | T031–T034 | **Ready** |
| Integration — lifecycle | GET metadata, disconnect, idempotent DELETE | T041–T044, T056–T058 | **Ready** |
| Integration — security | Ownership isolation, unauthenticated 401 | T044, T058, T079, T080 | **Ready** |
| Integration — logs | PAT absence in response and logs | T043 | **Ready** |
| E2E — critical journey | Connect success, invalid PAT session preserved, disconnect | T070–T072 | **Ready** (mock strategy TBD — PA-010) |
| Acceptance matrix | US-005 AC1–AC3, SC-001–SC-007 mapping | T075–T077 | **Planned post-implementation** |
| Regression | US-001 login, US-002 logout, US-003 session protection | T080–T083 | **Ready** |

**Assessment:** Test planning is comprehensive and aligned with US-005 AC1–AC3 and constitution GR-040–GR-043. E2E dependency on Figma API mocking is proposed but mechanism not finalized — non-blocking for planning approval.

---

## Risk Assessment

| Risk | Level | Justification | Mitigation in artifacts |
|------|-------|---------------|-------------------------|
| `FIGMA_AUTH_FAILED` 401 triggers JWT session logout | **HIGH** | `api.ts` currently clears all 401s — confirmed in repo | T068, PA-009, plan Security risks |
| Real Figma API in CI flaky | **MEDIUM** | External dependency during verify | PA-010; mock connector in integration/E2E |
| `token_vault_ref` column too small for ciphertext | **MEDIUM** | Schema doc says VARCHAR(255) | PA-011; T010 uses TEXT |
| Over-scoping into US-006 status UX | **MEDIUM** | GR-013 temptation on Settings page | NA-005; explicit Out of Scope; T076 |
| Encryption key missing in dev/prod | **MEDIUM** | Startup failure if unset | T078 fail-fast |
| Concurrent PUT requests | **LOW** | Last verify wins | DB UNIQUE on `user_id`; spec edge case |
| Figma API rate limits | **LOW** | Single call per connect | Retry with backoff in T007 |
| Backlog OQ-04 stale text | **LOW** | Confusion for future readers | SF-01 housekeeping |
| US-007 disconnect story overlap | **LOW** | Backlog still lists separate disconnect | Spec Out of Scope clarifies polish-only US-007 |
| OQ-04a no connect latency SLA | **LOW** | No timeout requirement | GR-011 loading state |

---

## Readiness Score

| Area | Score | Justification |
|------|-------|---------------|
| Specification Quality | **9 / 10** | Complete, testable, traceable; OQ-04a open; backlog stale (SF-01) |
| Planning Quality | **9.5 / 10** | Comprehensive gap analysis, phases, risks, ADR-002 alignment |
| Task Coverage | **9 / 10** | 87 tasks cover all FRs; minor E2E mock mechanism TBD (TF-02) |
| Governance Compliance | **9.5 / 10** | Constitution gates evaluated; GR-013 properly deferred to US-006 |
| Test Planning Readiness | **9 / 10** | Unit/integration/E2E/regression planned; no automated a11y test (TF-01) |
| **Overall Readiness** | **91 / 100** | Approved for implementation; no blocking gaps |

### Weighted breakdown (reference)

| Dimension | Weight | Score | Weighted |
|-----------|--------|-------|----------|
| Specification completeness | 25% | 90 | 22.50 |
| Plan architecture & coverage | 25% | 95 | 23.75 |
| Task traceability & test planning | 25% | 90 | 22.50 |
| Governance & OQ resolution | 15% | 92 | 13.80 |
| Cross-artifact consistency | 10% | 93 | 9.30 |
| **Total** | 100% | — | **91.85 → 91** |

**Deductions:** −3 OQ-04a open NFR target; −3 backlog OQ-04/US-007 stale text; −3 E2E Figma mock mechanism not pinned.

---

## Approval Decision

### **Approved**

**Rationale:**

1. **Specification** is Approved with OQ-04 resolved, clear US-005 vs US-006 boundary, and 22 testable functional requirements.
2. **Plan** addresses every FR-001–FR-022 with evidence-based gap analysis against the live codebase (stub controller, placeholder settings, missing migration/package confirmed).
3. **Tasks** provide 87 actionable, path-specific work items with test coverage, regression tasks, and acceptance matrix deliverables.
4. **Constitution** compliance verified; GR-013 empty-state guidance explicitly deferred to US-006.
5. **Traceability** is complete from backlog AC → spec → plan → tasks.
6. **Dependencies** US-001, US-003, and US-004 are implemented and confirmed in repository inspection.
7. Identified gaps (OQ-04a, backlog staleness, E2E mock pinning, a11y automation) are **non-blocking**.

**Conditions:** None blocking.

---

## Recommended Improvements

1. **SF-01:** Update `docs/backlog/user-stories.md` US-005 to mark OQ-04 resolved and A-02 confirmed (housekeeping).
2. **SF-04:** Add backlog note that US-007 P2 is limited to extended disconnect UX polish now covered at API level by US-005.
3. **TF-02:** Pin E2E Figma mock mechanism (env flag name or test module override) during T030 bootstrap.
4. **TF-01:** Consider optional axe-core check on Settings connect form if a11y regression tooling exists in monorepo.
5. **PF-01:** Align `database-schema.md` `token_vault_ref` to TEXT after migration 004 lands (GR-073).

---

## Assumption Audit

### Valid Assumptions

| ID | Assumption | Verdict |
|----|------------|---------|
| NA-001 | MVP encrypted PAT in `token_vault_ref` with env key | **Valid** — OQ-04 resolution; GR-032 pragmatic MVP |
| NA-002 | Figma verification via `GET /v1/me` | **Valid** — standard PAT validation pattern |
| NA-003 | Failed rotation preserves prior active connection | **Valid** — documented; T052/T055 test coverage |
| NA-004 | Idempotent DELETE → HTTP 204 | **Valid** — T057 |
| NA-005 | US-006 owns GR-013 persistent status UX | **Valid** — consistent boundary across artifacts |
| NA-006 | Platform OAuth deferred | **Valid** — OQ-04 resolution |
| NA-007 | A-02 user-provided credentials confirmed for MVP | **Valid** — supersedes backlog clarification |
| PA-001 | Encrypted column MVP (not external KMS) | **Valid** — stakeholder direction in spec |
| PA-009 | `FIGMA_AUTH_FAILED` 401 must not clear JWT session | **Valid** — confirmed risk in `api.ts` |
| PA-010 | Mock Figma in CI — no real PAT | **Valid** — security and reliability |

### Risky Assumptions

| ID | Assumption | Risk | Mitigation |
|----|------------|------|------------|
| PA-008 | Node built-in `crypto` AES-256-GCM sufficient | Key management/rotation limited in MVP | Documented in plan risks; T078 fail-fast |
| PA-011 | TEXT column for ciphertext | Diverges from schema doc VARCHAR(255) | T010 explicitly uses TEXT |
| PA-002 | `GET /v1/me` with Bearer PAT | Figma API contract change | ADR-002 connector abstraction |

### Blocking Assumptions

**None.**

---

## Blocking Gaps

**None.** All open questions affecting MVP scope are resolved (OQ-04) or explicitly non-blocking (OQ-04a, PA-011, disconnect semantics).

---

## Completion Summary

| Field | Value |
|-------|-------|
| **Feature Name** | Connect Figma API Credentials (US-005) |
| **Validation Report Location** | `specs/figma-connection/validation-report.md` |
| **Overall Readiness Score** | 91 / 100 |
| **Approval Decision** | **Approved** |
| **Issues Found** | 14 (all non-blocking) |
| **Blocking Issues** | 0 |
| **Constitution Applied** | Yes |
| **Ready for Implementation** | **Yes** |
| **Next Recommended Agent** | `speckit-implement` or `lead-developer-agent` |

---

*Generated by Test Validation Agent — July 4, 2026*
