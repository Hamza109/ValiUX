# Acceptance Matrix — US-008 Submit Figma URL for Validation

**Feature**: `specs/figma-url-submit/`  
**Date**: July 5, 2026  
**Status**: Implementation complete

## Acceptance Criteria Coverage

| AC | Description | Tasks | Test Evidence |
|----|-------------|-------|---------------|
| AC1 | Parse file ID and node ID from frame URL | T001–T004 | `packages/figma-connector/src/figma-url.parser.spec.ts` |
| AC2 | Create queued job; return 202 with identifiers | T012–T015, T017 | `apps/api/test/integration/validation-create.spec.ts` (202 happy path) |
| AC3 | Reject invalid URLs with meaningful error | T005, T013, T017, T021, T024 | Integration + `apps/web/tests/unit/figma-url-submit.test.tsx` |
| AC4 | Handle Figma auth failure during file verify | T008, T014, T017, T018 | Integration auth-failed path; service unit mapping |

## User Story → Test Mapping

| Story | Requirement | Automated Test |
|-------|-------------|----------------|
| US1 — Submit frame URL | FR-001–FR-010, FR-017–FR-020 | `validation-create.spec.ts`, `figma-url-submit.spec.ts`, `figma-url-submit.test.tsx` |
| US2 — Reject invalid URLs | FR-008 | Parser unit + integration 400 `INVALID_FIGMA_URL` |
| US3 — File-only reject | FR-007 | Integration + E2E file-only + unit dashboard |
| US4 — Figma API errors | FR-011–FR-014 | Integration 401; service unit error mapping |
| US5 — Not connected guard | FR-006 | `validation-figma-guard.spec.ts`, E2E disconnected submit |

## Boundary Documentation

| Story | US-008 behavior | Follow-up |
|-------|-----------------|-----------|
| US-009 | File-only URLs → `FIGMA_FRAME_REQUIRED`; no frame picker | Frame picker consumes parser + error path |
| US-035 | Job persisted as `queued` only; no worker/stages | Pipeline picks up queued rows |
| US-036 | `GET /validations/:id` remains **501 stub** | Full poll UI + job detail |
| US-007 | `FIGMA_NOT_CONNECTED` guard **reused** unchanged | Regression in guard + E2E specs |

## GET /validations/:id Stub (T030)

`ValidationService.getJobForUser` continues to call `throwNotImplemented('Validation jobs')` — HTTP 501. The `pollUrl` in 202 response is a contract placeholder until US-035/US-036.

## Secure Logging (T029)

| Area | Status | Notes |
|------|--------|-------|
| POST body in responses | **Pass** | 202 returns job metadata only; no PAT |
| Error responses | **Pass** | Generic messages; no token values |
| Integration assertions | **Pass** | `validation-create.spec.ts` asserts response JSON excludes `figd_valid` substring |
| Client-visible errors | **Pass** | Dashboard maps API codes; no PAT in UI |

See also: `specs/figma-url-submit/secure-logging-audit.md`

## Task Completion

All tasks T001–T030 implemented and verified via unit, integration, and E2E test suites.
