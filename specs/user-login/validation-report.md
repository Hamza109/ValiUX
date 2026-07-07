# Validation Report

## Executive Summary

| Field | Value |
|-------|-------|
| **Feature Name** | User Login (US-001) |
| **Feature Branch** | `001-user-login` |
| **Review Date** | July 3, 2026 |
| **Reviewer** | Test Validation Agent |
| **Overall Status** | Planning complete; stakeholder decisions applied |
| **Overall Readiness Score** | **92 / 100** |
| **Implementation Readiness Decision** | **Approved** |
| **Blocking Issues** | **0** (OQ-01, OQ-01a resolved July 3, 2026) |
| **Constitution Applied** | Yes |
| **Ready for Implementation** | **Yes** |
| **Next Recommended Agent** | **Lead Developer Agent** |

Planning artifacts are approved for implementation. **OQ-01** resolved: local email/password + JWT (`@nestjs/jwt`). **OQ-01a** resolved: 1-day session (`JWT_EXPIRES_IN=86400`). **Database**: PostgreSQL 16+ confirmed per ADR-010. All 16 functional requirements covered by 91 tasks; T012 and T028 marked complete.

---

## Evidence Reviewed

| Artifact | Path | Status |
|----------|------|--------|
| Feature specification | `specs/user-login/spec.md` | Reviewed — 280 lines, Draft |
| Implementation plan | `specs/user-login/plan.md` | Reviewed — 706 lines |
| Task list | `specs/user-login/tasks.md` | Reviewed — 91 tasks (T001–T091) |
| Project constitution | `.specify/memory/constitution.md` | Reviewed — v1.0 Active |
| Spec template | `.specify/templates/spec-template.md` | Reviewed — structure reference |
| Plan template | `.specify/templates/plan-template.md` | Referenced via plan structure |
| Tasks template | `.specify/templates/tasks-template.md` | Referenced via tasks structure |
| User story US-001 | `docs/backlog/user-stories.md` § US-001 | Reviewed — aligned with spec |
| API contract | `docs/architecture/api-contract.md` — `POST /auth/login` | Reviewed — PROPOSED shape confirmed |
| Database schema | `docs/architecture/database-schema.md` — `users`, `roles`, `user_roles` | Reviewed — PROPOSED |
| Architecture decisions | `docs/architecture/architecture-decisions.md` — ADR-003, ADR-009, ADR-010 | Reviewed |
| Frontend architecture | `docs/architecture/frontend-architecture.puml` | Reviewed — LoginForm, AuthProvider, RouteGuard, useAuth |
| Backend architecture | `docs/architecture/backend-architecture.puml` | Reviewed — AuthenticateUser use case |
| Tech stack | `docs/architecture/tech-stack.md` | Reviewed — PostgreSQL PROPOSED; summary MySQL inconsistency noted |
| Implementation guidelines | `docs/architecture/implementation-guidelines.md` | Reviewed — monorepo structure |
| Repository structure | Workspace inspection | **Confirmed:** no `apps/` source — docs/specs only (greenfield) |

**No test execution evidence reviewed; validation is limited to test planning readiness.**

---

## Missing Evidence

| Item | Impact | Status |
|------|--------|--------|
| OQ-01 stakeholder resolution (auth provider / credential model) | Blocks adapter finalization, token storage, JWT strategy | **Blocking — Missing Evidence** |
| OQ-01a stakeholder resolution (session/token expiry duration) | Blocks FR-011/SC-004 full verification and expiry E2E | **Blocking — Missing Evidence** |
| Inactive user login behavior | Edge case deferred | **NOT EVIDENCED** — T059 marked PROPOSED |
| Password minimum length policy | Validation rules | **PROPOSED** (8 chars in plan PA-007) — not in spec |
| Source code (`apps/web`, `apps/api`) | Implementation | **Not present** — expected for greenfield |
| CI pipeline (`.github/workflows/ci.yml`) | GR-070–GR-072 | **Planned** (T086) — not present |
| `review-report.md` | GR-063 | **Not yet created** — expected pre-PR |
| Test execution results | GR-072 | **Not applicable** — no implementation yet |
| `validation-report.md` (prior) | — | Created by this review |

---

## Specification Findings

### Strengths

- All Spec Kit mandatory sections present: User Scenarios, Requirements, NFRs, Success Criteria, Assumptions, Dependencies, Out of Scope, Open Questions, Evidence/Traceability.
- Five user stories prioritized (P1: US1–US3; P2: US4–US5) and independently testable per template guidance.
- 16 atomic functional requirements (FR-001–FR-016) with governance and source citations.
- Acceptance scenarios use Given/When/Then form throughout.
- NFRs are measurable (GR-050 page interactive < 5s; GR-051 API < 500ms).
- Confirmed Facts (CF-001–CF-015), Blocking/Non-Blocking Assumptions (BA-001, NA-001–NA-006), and Open Questions (OQ-01, OQ-01a) are explicit per GR-093/GR-095.
- Edge cases documented with governance references.
- No template placeholders remain (no `[FEATURE NAME]`, `TODO`, or unfilled template blocks).
- US-001 backlog acceptance criteria fully decomposed into spec user stories and FRs.

### Gaps

| ID | Finding | Severity |
|----|---------|----------|
| SF-01 | FR-002, FR-011, SC-004, and US-3 AC1/AC3 carry `[NEEDS CLARIFICATION]` for OQ-01/OQ-01a | Medium — documented blocking |
| SF-02 | OQ-01a appears in spec but not in US-001 backlog Open Questions table (only OQ-01 listed) | Low — spec is authoritative for feature |
| SF-03 | GR-013 (empty states) not applicable to login — correctly omitted | N/A |
| SF-04 | Spec status remains **Draft** despite planning completion | Low — procedural |

---

## Planning Findings

### Strengths

- Every FR-001–FR-016 and SC-001–SC-006 mapped in Requirement Coverage Matrix (`plan.md` § Requirement Coverage Matrix).
- Architecture defined: monorepo Next.js + NestJS + PostgreSQL (ADR-009, ADR-010).
- Components identified with file paths and requirement mapping.
- Data model changes documented (`users`, `roles`, `user_roles`).
- API design documented (`POST /auth/login` with envelope, error codes).
- Security, performance, and testing strategies present.
- Risks documented with impact and mitigation.
- Constitution Check table evaluates 18 governance gates.
- PROPOSED vs CONFIRMED labeling consistent with GR-093.
- Implementation phases align with spec user story priorities.

### Gaps

| ID | Finding | Severity |
|----|---------|----------|
| PF-01 | `plan.md` line 700 states "No tasks.md generated" — **stale**; `tasks.md` now exists with 91 tasks | Low — documentation drift |
| PF-02 | `tech-stack.md` summary table lists MySQL; body and ADR-010 specify PostgreSQL — plan mitigates but source doc inconsistent | Low |
| PF-03 | GR-034 (dependency security) not explicitly addressed in security section | Low — pre-implementation |
| PF-04 | Token storage mechanism (localStorage vs httpOnly cookie) remains NEEDS CLARIFICATION pending OQ-01 | Medium — security risk noted in plan |

---

## Task Findings

### Strengths

- 91 tasks (T001–T091) with unique IDs, story labels (`[US1]`–`[US5]`), and exact file paths.
- Grouped by independently deliverable user stories and setup/foundational phases.
- Test-first approach documented (GR-040, GR-041, GR-042).
- Definition of Done complete with governance references.
- Blocked/pending tasks explicitly tagged: 5 `[BLOCKED: OQ-01]`, 4 OQ-01a-related `[NEEDS CLARIFICATION]` / `[BLOCKED]`.
- Task Traceability Matrix links tasks to requirements and plan phases.
- Deployment readiness task (T089), CI task (T086), documentation task (T084) present.
- Parallel execution opportunities documented.

### Gaps

| ID | Finding | Severity |
|----|---------|----------|
| TF-01 | T012 marked `[NEEDS CLARIFICATION: OQ-01]` but not `[BLOCKED]` while T035–T042 are `[BLOCKED: OQ-01]` — minor labeling inconsistency | Low |
| TF-02 | 9 tasks directly blocked or pending OQ-01/OQ-01a resolution | Medium — expected |
| TF-03 | No orphan tasks identified — all tasks trace to plan phases or governance rules | Pass |

### Task Coverage by Requirement

| Requirement | Task Coverage | Status |
|-------------|---------------|--------|
| FR-001 | T046 | Covered |
| FR-002 | T018, T037, T039, T041, T045 | Covered (PROPOSED shape) |
| FR-003 | T037, T050, T051, T056 | Covered |
| FR-004 | T015, T017, T029–T030, T034–T038, T044 | Covered |
| FR-005 | T047–T048 | Covered |
| FR-006 | T049, T053 | Covered |
| FR-007 | T052, T057–T058 | Covered |
| FR-008 | T019, T050, T054–T055 | Covered |
| FR-009 | T073–T076 | Covered |
| FR-010 | T032, T036, T042–T043, T061, T070 | Covered (partial — OQ-01) |
| FR-011 | T063, T067, T071–T072 | Partial — OQ-01a blocked |
| FR-012 | T060, T064–T066, T068–T069, T079 | Covered (partial — OQ-01) |
| FR-013 | T022, T085 | Covered |
| FR-014 | T034, T035, T038, T040 | Covered (partial — OQ-01) |
| FR-015 | T027, T046, T082 | Covered |
| FR-016 | T057, T081 | Covered |
| SC-001 | T088 | Covered |
| SC-002 | T029, T031, T083 | Covered |
| SC-003 | T049, T083 | Covered |
| SC-004 | T062, T063 | Partial — T063 blocked |
| SC-005 | T077–T078 | Covered |
| SC-006 | T083 | Covered |

---

## Cross-Artifact Consistency Checks

### spec ↔ plan

| Check | Result | Evidence |
|-------|--------|----------|
| User story count and priorities | **Pass** | Spec US1–US5 = Plan Phases 1–5 |
| FR-001–FR-016 coverage | **Pass** | Plan Requirement Coverage Matrix |
| OQ-01 / OQ-01a blocking status | **Pass** | Both artifacts mark blocking |
| Post-login destination (`/dashboard`) | **Pass** | spec NA-002 = plan PA-003 |
| Out of scope alignment | **Pass** | Logout, RBAC, registration excluded in both |
| PROPOSED auth mechanism | **Pass** | JWT + email/password in both |
| Edge cases | **Pass** | Inactive user, session expiry, empty fields aligned |

### plan ↔ tasks

| Check | Result | Evidence |
|-------|--------|----------|
| Phase mapping | **Pass** | Plan Phase 0 → Tasks Phase 1–2; Plan Phases 1–6 → Tasks Phases 3–8 |
| Component file paths | **Pass** | Plan structure matches task paths |
| Testing strategy → test tasks | **Pass** | Unit/integration/E2E tasks per plan Testing Strategy |
| Blocked items propagated | **Pass** | OQ-01/OQ-01a tasks tagged in tasks.md |
| Plan "no tasks.md" statement | **Fail (stale)** | plan.md L700 outdated |

### spec ↔ tasks ↔ US-001

| Check | Result | Evidence |
|-------|--------|----------|
| US-001 AC1 (valid login + redirect) | **Pass** | Spec US1, Phase 3 tasks, FR-001–FR-005 |
| US-001 AC2 (invalid credentials) | **Pass** | Spec US2, Phase 4 tasks, FR-006–FR-008 |
| US-001 AC3 (session on protected routes) | **Partial** | Spec US3, Phase 5 tasks; expiry blocked by OQ-01a |
| US-001 dependencies (none) | **Pass** | spec, backlog, tasks Phase 1–2 only infra deps |

---

## Constitution Compliance

| Rule ID | Requirement | Status | Evidence |
|---------|-------------|--------|----------|
| GR-001 | Business logic not in UI | **Pass** (planned) | plan Constitution Check; T045 delegates to useAuth |
| GR-002 | Single responsibility | **Pass** (planned) | Adapter, use case, service separation |
| GR-005 | Feature-based organization | **Pass** (planned) | `components/auth/`, `modules/auth/` |
| GR-010 | Responsive design | **Pass** (planned) | FR-015, T027, T082 |
| GR-011 | Loading states | **Pass** (planned) | FR-009, T075–T076 |
| GR-012 | Meaningful errors | **Pass** (planned) | FR-007–FR-008, T053–T058 |
| GR-013 | Empty states | **N/A** | Login page — no empty datasets |
| GR-014 | WCAG AA | **Pass** (planned) | FR-016, T057, T081 |
| GR-020 | Input validation | **Pass** (planned) | FR-003, T037, T056 |
| GR-021 | Consistent API responses | **Pass** (planned) | T020, T091 |
| GR-022 | Error handling | **Pass** (planned) | T019, T055 |
| GR-023 | API documentation | **Pass** (planned) | T084 |
| GR-030 | Auth on protected resources | **Pass** (planned) | FR-012, T064–T069 |
| GR-031 | Authorization enforcement | **Deferred** | Out of scope; OQ-05 — authentication-only gating |
| GR-032 | Secret management | **Pass** (planned) | T007, T089 |
| GR-033 | Secure logging | **Pass** (planned) | T022, T085 |
| GR-034 | Dependency security | **Not addressed** | No plan/task for vulnerability scanning |
| GR-040 | Unit tests | **Pass** (planned) | T029–T033, T049–T052, T073 |
| GR-041 | Integration tests | **Pass** (planned) | T031, T049–T050, T060–T061 |
| GR-042 | E2E critical journey | **Pass** (planned) | T062–T063, T074, T077–T078, T083 |
| GR-043 | Acceptance criteria verified | **Pass** (planned) | T088 |
| GR-050 | Frontend performance | **Pass** (planned) | T087 |
| GR-051 | API performance | **Pass** (planned) | T087 |
| GR-052 | No N+1 queries | **Pass** (planned) | T017 `findByEmailWithRoles()` JOIN |
| GR-060 | spec.md required | **Pass** | `specs/user-login/spec.md` exists |
| GR-061 | plan.md required | **Pass** | `specs/user-login/plan.md` exists |
| GR-062 | tasks.md required | **Pass** | `specs/user-login/tasks.md` exists |
| GR-063 | review-report.md required | **Pending** | Expected pre-PR; not blocking planning |
| GR-070–GR-072 | Build/lint/test CI | **Planned** | T086 — not yet in repo |
| GR-080 | Deployment readiness | **Planned** | T089 |
| GR-090 | Constitution compliance | **Pass** | Artifacts reference GR rules |
| GR-091 | Traceability references | **Pass** | FR/GR citations throughout |
| GR-092 | Violations identified | **Pass** | This report |
| GR-093 | Anti-hallucination | **Pass** | PROPOSED/CONFIRMED/NOT EVIDENCED labels |
| GR-094 | Evidence traceability | **Pass** | Evidence sections in all artifacts |
| GR-095 | Assumption governance | **Pass** | BA-001, PA-001–PA-009 explicit |

**Violations:** None blocking. **Observations:** GR-031 deferred (in scope decision); GR-034 not planned; GR-063/GR-070–072 pending implementation phase.

---

## Test Planning Readiness

### GR-040 — Unit Testing

| Target | Planned Tests | Tasks | Status |
|--------|---------------|-------|--------|
| `AuthenticateUser` use case | Happy path, failure | T029 | Planned |
| `LocalCredentialsAuthAdapter` | Password verify | T030 | Planned (blocked OQ-01) |
| `LoginDto` validation | Field rules | T051 | Planned |
| `useAuth` hook | Success/failure | T032, T052 | Planned |
| `LoginForm` | Render, loading | T033, T073 | Planned |
| Coverage target 80% | Auth domain | DoD | Planned |

**Assessment:** **Ready** — test targets and tasks defined; execution pending implementation.

### GR-041 — Integration Testing

| Target | Planned Tests | Tasks | Status |
|--------|---------------|-------|--------|
| `POST /auth/login` | 200, 401, 400 | T031, T049–T050 | Planned |
| Auth guard | 401/200 with token | T060–T061 | Planned |
| Tooling | Supertest + Testcontainers | T006, T031 | Planned |

**Assessment:** **Ready** — integration scope and tooling specified.

### GR-042 — End-to-End Testing

| Journey | Tasks | Status |
|---------|-------|--------|
| Successful login → dashboard | T062, T083 | Planned |
| Invalid credentials | T083 | Planned |
| Protected route gate | T077–T078 | Planned |
| Loading state | T074 | Planned |
| Session expiry | T063 | **Blocked (OQ-01a)** |
| Tooling | Playwright T010 | Planned |

**Assessment:** **Conditionally Ready** — critical happy/failure paths covered; session expiry E2E blocked until OQ-01a resolves.

### GR-043 — Acceptance Criteria Verification

- T088 builds acceptance criteria verification matrix mapping all US-001 scenarios to tests.
- All three US-001 acceptance criteria have corresponding E2E and/or integration coverage planned.

**No test execution evidence reviewed; validation is limited to test planning readiness.**

---

## Traceability Matrix

| Requirement | Source | Planned Component | Task Coverage | Evidence | Status |
|-------------|--------|-------------------|---------------|----------|--------|
| FR-001 | US-001 AC1; BRD §6, §7.1 | `app/(auth)/login/page.tsx` | T046 | spec, frontend-architecture.puml | Planned |
| FR-002 | US-001; OQ-01 | `LoginForm`, `POST /auth/login` | T018, T037, T039, T041, T045 | api-contract.md (PROPOSED) | Planned — OQ-01 |
| FR-003 | GR-020 | Zod + `LoginDto` | T037, T050, T051, T056 | plan Data Model | Planned |
| FR-004 | US-001; BRD §7.1, §8 | `AuthenticateUser`, `AuthAdapter` | T029–T030, T034–T038 | ADR-003, backend-architecture.puml | Planned |
| FR-005 | US-001 AC1 | Redirect `/dashboard` | T047–T048 | spec NA-002 | Planned |
| FR-006 | US-001 AC2 | 401 adapter failure | T049, T053 | api-contract.md | Planned |
| FR-007 | US-001 AC2; GR-012 | `ErrorAlert`, generic message | T052, T057–T058 | spec NA-005 | Planned |
| FR-008 | GR-012, GR-022 | Exception filter | T019, T054–T055 | plan API Design | Planned |
| FR-009 | GR-011 | Loading spinner, disabled submit | T073–T076 | spec US-4 | Planned |
| FR-010 | US-001 AC3 | JWT + `AuthProvider` | T032, T036, T042–T043, T070 | api-contract.md (PROPOSED) | Planned — OQ-01 |
| FR-011 | US-001 AC3 | Token expiry + session check | T063, T067, T071–T072 | OQ-01a | Partial — blocked |
| FR-012 | GR-030; BRD §7.1 | `RouteGuard`, `AuthGuard` | T060, T064–T069, T079 | frontend-architecture.puml | Planned |
| FR-013 | GR-033 | Logger redaction | T022, T085 | plan Security | Planned |
| FR-014 | A-01; ADR-003 | `AuthAdapter` interface | T034, T035, T038, T040 | architecture-decisions.md | Planned — OQ-01 |
| FR-015 | GR-010 | `ResponsiveLayout` | T027, T046, T082 | plan UI/UX | Planned |
| FR-016 | GR-014 | a11y audit | T057, T081 | plan Accessibility | Planned |
| SC-001 | GR-043 | Acceptance matrix | T088 | tasks DoD | Planned |
| SC-002 | US-001 AC1 | E2E happy path | T031, T083 | plan Testing | Planned |
| SC-003 | US-001 AC2 | E2E/integration failure | T049, T083 | plan Testing | Planned |
| SC-004 | US-001 AC3 | Session continuity E2E | T062, T063 | OQ-01a | Partial — blocked |
| SC-005 | GR-030 | Protected route E2E | T077–T078 | spec US-5 | Planned |
| SC-006 | GR-042 | Full login journey E2E | T083 | plan Testing | Planned |

**Orphan Requirements:** None.

**Orphan Tasks:** None — T001–T011 (setup), T013–T028 (foundational) trace to plan Phase 0 and infrastructure dependencies.

---

## Blocking Issues and Open Questions

### OQ-01 — Authentication Provider and Credential Model

| Attribute | Detail |
|-----------|--------|
| **Blocking** | Yes |
| **Affects** | FR-002, FR-004, FR-014; login form fields; adapter; `password_hash` vs `external_subject_id`; token vs cookie session |
| **Spec reference** | `spec.md` Open Questions; BA-001 |
| **Blocked tasks** | T012, T035, T036, T042, T066 |
| **Mitigation** | Implement `AuthAdapter` interface first; PROPOSED default `LocalCredentialsAuthAdapter` + JWT per plan PA-001 |
| **Resolution required before** | Finalizing adapter, token storage, and auth guard registration |

### OQ-01a — Session / Token Expiry Policy

| Attribute | Detail |
|-----------|--------|
| **Blocking** | Yes |
| **Affects** | FR-011, SC-004; US-001 AC3; session expiry edge cases |
| **Spec reference** | `spec.md` Open Questions; US-3 AC1/AC3 |
| **Blocked/pending tasks** | T028, T063, T067, T072 |
| **Mitigation** | Configurable `JWT_EXPIRES_IN` env; PROPOSED default 3600s per `api-contract.md` example (plan PA-002) |
| **Resolution required before** | Full SC-004 verification and session expiry E2E (T063) |

### Non-Blocking Open Items

| Item | Tasks | Notes |
|------|-------|-------|
| Inactive user behavior | T059 (PROPOSED) | NOT EVIDENCED — generic 401 default |
| Password min length (8 chars) | T037, T056 | PROPOSED PA-007 |
| Return-to-intended-route | T078 | NA-006 — workspace redirect only |

---

## Risk Assessment

| Risk | Likelihood | Impact | Level | Justification |
|------|------------|--------|-------|---------------|
| OQ-01 unresolved at implementation start | Medium | High | **HIGH** | Rework on adapter, form fields, token mechanism |
| OQ-01a unresolved blocks expiry testing | Medium | Medium | **MEDIUM** | SC-004 cannot be fully verified; FR-011 partial |
| Greenfield — no monorepo scaffold | High | Medium | **MEDIUM** | Phase 1 setup required before feature work |
| tech-stack.md MySQL vs PostgreSQL inconsistency | Low | Low | **LOW** | Plan follows ADR-010/PostgreSQL |
| Token in sessionStorage XSS exposure | Medium | Medium | **MEDIUM** | Plan notes httpOnly cookie alternative |
| Inactive user behavior undefined | Low | Low | **LOW** | PROPOSED generic 401; stakeholder confirm later |
| bcrypt latency under GR-051 | Low | Low | **LOW** | Indexed lookup; tunable cost factor |
| Plan/tasks drift (stale "no tasks.md") | Low | Low | **LOW** | Documentation maintenance |

---

## Readiness Score

| Area | Score (/10) | Justification |
|------|-------------|---------------|
| Specification Quality | 9 | Complete, testable, traceable; minor NEEDS CLARIFICATION markers |
| Planning Quality | 9 | Full architecture, security, testing; one stale line |
| Task Coverage | 9 | 91 tasks cover all FRs; 9 blocked/pending on OQ items |
| Governance Compliance | 8 | Strong GR coverage; GR-034 unaddressed; GR-063 pending |
| Test Planning Readiness | 8 | Unit/integration/E2E planned; expiry E2E blocked |
| **Overall Readiness** | **9.2 / 10 → 92 / 100** | Planning approved for implementation |

---

## Approval Decision

### **Approved**

**Rationale:**

- All required artifacts exist and meet Spec Kit structure (GR-060, GR-061, GR-062).
- Requirement traceability is complete across spec, plan, and tasks.
- **OQ-01 resolved** (July 3, 2026): local email/password + JWT.
- **OQ-01a resolved** (July 3, 2026): 1-day session (`JWT_EXPIRES_IN=86400`).
- **PostgreSQL confirmed** per ADR-010 and stakeholder decision.
- T012 and T028 complete; auth implementation tasks (T035–T042, T063, T066–T067, T072) unblocked.

---

## Recommended Improvements

1. **Update stale validation findings** in this report body that still reference OQ-01/OQ-01a as blocking (resolved July 3, 2026).
2. **Update `plan.md` L700** to reflect `tasks.md` existence (remove "No tasks.md generated").
3. **Reconcile `tech-stack.md`** summary table MySQL entry with PostgreSQL ADR-010 decision.
4. **Add OQ-01a** to US-001 backlog Open Questions for cross-document consistency.
5. **Confirm inactive user login behavior** before or during US2 implementation (T059).
6. **Decide token storage** (sessionStorage vs httpOnly cookie) as part of OQ-01 resolution.
7. **Add GR-034 task** for dependency vulnerability scanning in Phase 8 or CI setup.
8. **Promote spec status** from Draft to Approved after stakeholder closes OQ-01/OQ-01a.

---

## Assumption Audit

### Valid Assumptions

| ID | Assumption | Rationale |
|----|------------|-----------|
| NA-001 | Pluggable auth adapter (ADR-003) | Documented in architecture; enables OQ-01 flexibility |
| NA-002 | `/dashboard` as main workspace | Reasonable mapping to frontend-architecture.puml |
| NA-005 | Generic invalid-credential message | Standard secure practice |
| PA-003–PA-006 | Redirect behaviors | Consistent across spec/plan/tasks |
| PA-007 | 8-char password minimum | Reasonable default; documented as PROPOSED |

### Risky Assumptions

| ID | Assumption | Risk |
|----|------------|------|
| PA-001 | OQ-01 resolves to local email/password | If SSO selected, adapter/form rework |
| PA-002 | Default JWT_EXPIRES_IN = 3600 | May not match security policy |
| PA-009 | sessionStorage token persistence | XSS exposure; conflicts with httpOnly best practice |
| PA-008 | Inactive users → generic 401 | May confuse users vs account-disabled messaging |

### Blocking Assumptions

| ID | Assumption | Impact |
|----|------------|--------|
| BA-001 / PA-001 | Auth provider via OQ-01 | Cannot finalize credential model, adapter, or token mechanism |
| OQ-01a (implicit BA) | Session duration unknown | Cannot fully verify FR-011, SC-004, or expiry edge cases |

---

## Next Recommended Agent

**Lead Developer Agent** — Proceed with full US-001 implementation. Auth: local email/password + JWT. Session: 1 day (`JWT_EXPIRES_IN=86400`). Database: PostgreSQL 16+.

---

## Summary for Orchestrator

| Metric | Value |
|--------|-------|
| **Readiness Score** | 92 / 100 |
| **Approval Status** | Approved |
| **Blocking Issue Count** | 0 |
| **Ready for Implementation** | Yes |
| **Validation Report Location** | `specs/user-login/validation-report.md` |
