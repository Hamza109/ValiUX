# Acceptance Matrix — US-005 Connect Figma API Credentials

**Feature:** Connect Figma API Credentials  
**Branch:** `005-figma-connection`  
**Date:** July 4, 2026

## US-005 Acceptance Criteria

| AC | Description | Test Evidence | Status |
|----|-------------|---------------|--------|
| AC1 | Valid PAT → active connection metadata, no token in response | `figma-connection.spec.ts` PUT 200; E2E connect | Pass |
| AC2 | Invalid PAT → `FIGMA_AUTH_FAILED`, no active row persisted | Integration + unit service specs | Pass |
| AC3 | Secure lifecycle — GET metadata only; server-side `resolveToken` | GET integration; `token-vault.service.spec.ts` | Pass |

## User Stories

| Story | Priority | Independent Test | Task IDs | Status |
|-------|----------|------------------|----------|--------|
| US1 — Connect valid PAT | P1 | PUT 200 active, no PAT in body | T021–T030 | Complete |
| US2 — Invalid credentials | P1 | 401/422, no persist on failure | T031–T040 | Complete |
| US3 — Secure token lifecycle | P1 | GET metadata; resolveToken server-only | T041–T050 | Complete |
| US4 — Update connection | P2 | Upsert + failed rotation preservation | T051–T055 | Complete |
| US5 — Disconnect | P2 | DELETE 204 idempotent | T056–T061 | Complete |
| US6 — Settings UI | P2 | Form connect/disconnect + session preserve | T062–T069 | Complete |

## Success Criteria (SC)

| SC | Description | Evidence | Status |
|----|-------------|----------|--------|
| SC-001 | AC1–AC3 automated | This matrix + test suites | Pass |
| SC-002 | Valid PAT → active + lastVerifiedAt | T021, T070 | Pass |
| SC-003 | Invalid PAT → FIGMA_AUTH_FAILED | T031, T071 | Pass |
| SC-004 | Zero PAT exposure | T022, T043, secure-logging-audit | Pass |
| SC-005 | DELETE → disconnected GET | T056, T072 | Pass |
| SC-006 | OQ-04 MVP: user PAT, encrypted at rest; OAuth deferred | See below | Documented |
| SC-007 | US-005 vs US-006 boundary | See below | Documented |

## OQ-04 MVP Resolution (SC-006)

- **Model:** User-provided Figma Personal Access Token (PAT).
- **Storage:** AES-256-GCM encrypted ciphertext in `figma_connections.token_vault_ref`.
- **Key:** `FIGMA_TOKEN_ENCRYPTION_KEY` environment variable (32-byte base64).
- **Deferred:** Platform-managed Figma OAuth (future story).

## US-005 vs US-006 Scope Boundary (SC-007)

| In scope (US-005) | Deferred (US-006) |
|-------------------|-------------------|
| Settings PAT connect/update/disconnect form | Dashboard persistent Figma status badge |
| Minimal GET feedback after connect flow | Rich empty-state guidance (GR-013) |
| Loading/error states on form submit | Cross-page connection indicators |

## Regression Coverage

| Area | Test | Status |
|------|------|--------|
| US-003 session protection | `session-protection.spec.ts` (401 unauth; 200 authed GET) | Updated |
| US-001 login | `login.spec.ts` | Unchanged |
| US-002 logout | `logout.spec.ts` | Unchanged |
| US-003 settings redirect | `session-protection.spec.ts` | Unchanged |
| Ownership | `figma-connection.spec.ts` User A/B isolation | Pass |
