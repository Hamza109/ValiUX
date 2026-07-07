# Feature Specification: Graceful Handling of Figma and Validation Failures

**Feature Branch**: `044-graceful-validation-failures`

**Created**: July 6, 2026

**Status**: Approved

**Input**: US-044 — As a UX Designer, I want clear error messages when Figma or validation fails, so that I can understand what went wrong and how to resolve it.

**Stakeholder Decisions** (July 6, 2026):

- **Cross-cutting scope**: Standardize error codes, user messages, Figma retry behavior, and secure logging across `packages/figma-connector`, `apps/worker`, `apps/api`, and `apps/web` — not a single UI story.
- **US-036 coordination**: Job progress page (US-036) consumes centralized `validation-job-messages` catalog; US-044 owns catalog content and backend consistency.
- **Existing assets**: `mapFigmaError` worker util, `FIGMA_ERROR_MESSAGES` web catalog, and Figma client `maxRetries=3` for 5xx/408 — **PARTIAL**; US-044 audits gaps and completes coverage.
- **No token leakage**: GR-033 is **HIGH** — audit and redact across worker logger, queue failure handler, and error serialization.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Meaningful Figma Authentication Failure (Priority: P1)

When Figma API returns an authentication failure during validation, the user receives a clear message explaining the auth problem and how to reconnect.

**Why this priority**: US-044 AC1; BRD §7.2.

**Independent Test**: Run job with revoked PAT; poll returns `FIGMA_AUTH_FAILED` with reconnect guidance; dashboard submit shows same class of message.

**Acceptance Scenarios**:

1. **Given** Figma API returns authentication failure, **When** handled in worker or API, **Then** user receives meaningful auth failure message (US-044 AC1; BRD §7.2).
2. **Given** `FIGMA_AUTH_FAILED` on job poll, **When** US-036 job page renders, **Then** message matches centralized catalog (US-036 coordination).
3. **Given** auth failure at submit time, **When** API returns error, **Then** existing `FIGMA_ERROR_MESSAGES` applies (CONFIRMED — `figma-messages.ts`).

---

### User Story 2 — Retry Transient Figma Failures (Priority: P1)

When Figma API returns transient failures (5xx, timeout, network), the system retries before marking the job failed.

**Why this priority**: US-044 AC2; BRD §8 Reliability.

**Independent Test**: Mock Figma 503 twice then 200 — request succeeds; mock 503 four times — fails with `FIGMA_API_ERROR` after retries exhausted.

**Acceptance Scenarios**:

1. **Given** Figma API transient failure (5xx/408), **When** `fetchFigmaFileNodes` executes, **Then** retry up to `maxRetries` (default 3) before failure (CONFIRMED — `figma-api.client.ts` `isRetryableStatus`).
2. **Given** Figma 429 rate limit, **When** encountered, **Then** system does NOT infinite-retry; returns `FIGMA_RATE_LIMITED` with retry guidance (CONFIRMED — rate limit tests).
3. **Given** retries exhausted, **When** job fails, **Then** `error_code` and human-readable `error_message` persisted on job (US-044 AC3).

---

### User Story 3 — Failed Jobs with Error Code and Message (Priority: P1)

When validation fails unrecoverably, the job status is `failed` with structured error information exposed via poll API and UI.

**Why this priority**: US-044 AC3; GR-012; BRD §8 Reliability.

**Independent Test**: Fail at each pipeline stage; verify `validation_jobs.error_code`, `error_message`, and poll `error` object.

**Acceptance Scenarios**:

1. **Given** unrecoverable validation failure, **When** job fails, **Then** status is `failed` with `error_code` and `error_message` (CONFIRMED — `job-status-updater.ts`, `mapJobToDetail`).
2. **Given** `PIPELINE_FAILED` from unexpected error, **When** mapped, **Then** user sees generic safe message — not raw stack trace (GR-012, GR-022).
3. **Given** stage-specific codes (`DESIGN_EXTRACTION_FAILED`, etc.), **When** displayed, **Then** catalog provides actionable copy (`validation-pipeline-integration.md` error table).

---

### User Story 4 — Secure Logging Without Tokens (Priority: P1)

System logs never include Figma PATs, JWTs, or Authorization headers.

**Why this priority**: US-044 AC4; GR-033.

**Independent Test**: Run failing job with logging capture; grep logs for token patterns — zero matches.

**Acceptance Scenarios**:

1. **Given** any system error, **When** logged, **Then** sensitive tokens and credentials are not included (US-044 AC4; GR-033).
2. **Given** `PipelineContext.token` in memory, **When** orchestrator logs stage failures, **Then** token is never serialized to log output (CONFIRMED risk — `figma-fetch.stage.ts` sets `ctx.token`).
3. **Given** BullMQ `failed` event, **When** logged, **Then** error object is sanitized before `logger.error` (CONFIRMED gap — `validation-job.processor.ts`).

---

### Edge Cases

- **AI provider failure**: Non-blocking mode continues — not user-facing failure (CONFIRMED `AI_REVIEW_NON_BLOCKING`).
- **Queue unavailable on submit**: `QUEUE_UNAVAILABLE` — existing API mapping.
- **Nested cause chains**: Log internal `causeId`; user sees safe message only.
- **Non-English Figma errors**: Map to catalog English messages; do not pass through raw upstream body.
- **Duplicate error catalogs**: Consolidate worker messages with web `FIGMA_ERROR_MESSAGES` where codes overlap (GR-003).

## Requirements *(mandatory)*

### Functional Requirements

**Error code registry**

- **FR-001**: System MUST maintain canonical job/pipeline error codes aligned with `validation-pipeline-integration.md` table plus API submit codes (GR-021).
- **FR-002**: System MUST add `packages/shared-types/src/job-error-codes.ts` exporting const map of all job failure codes (PROPOSED).
- **FR-003**: System MUST ensure every worker stage failure returns known `errorCode` — never empty (CONFIRMED pattern; audit gaps).

**User-facing messages**

- **FR-004**: System MUST provide `packages/shared-types/src/job-error-messages.ts` (or `apps/web/lib/validation-job-messages.ts`) mapping codes → human-readable messages with recovery hints (GR-012).
- **FR-005**: Web MUST use centralized catalog for job poll errors — extend beyond optional hints in US-036 (GR-003).
- **FR-006**: API `mapJobToDetail` MUST pass through stored `error_message` — already human-readable from worker (CONFIRMED); worker MUST NOT persist stack traces (GR-022).

**Figma retry**

- **FR-007**: `packages/figma-connector` MUST retry transient HTTP statuses (5xx, 408) up to configurable `maxRetries` default 3 (CONFIRMED — audit and document).
- **FR-008**: `fetchFigmaFileNodes` used in worker MUST pass explicit retry options consistent with connector defaults (PROPOSED — currently uses default in `figma-fetch.stage.ts`).
- **FR-009**: System MUST NOT retry `401/403` auth failures (CONFIRMED — `assertFigmaHttpOk` throws `FigmaAuthError` immediately).
- **FR-010**: System MUST NOT retry `429` beyond connector policy — fail with `FIGMA_RATE_LIMITED` (CONFIRMED).

**Worker error mapping**

- **FR-011**: `mapFigmaError` MUST remain single mapping point for Figma exceptions in worker (CONFIRMED — extend if gaps).
- **FR-012**: `mapFigmaError` and stage mappers MUST sanitize `PIPELINE_FAILED` messages — replace raw `error.message` with generic copy when not allowlisted (GR-012 gap — CONFIRMED `error-mapper.ts` line 40).
- **FR-013**: Worker MUST persist `error_code` + `error_message` on fail via `JobStatusUpdater.markFailed` (CONFIRMED).

**Secure logging**

- **FR-014**: System MUST implement `packages/shared-utils/src/safe-log.ts` — `sanitizeForLog(value)` redacting keys matching `/token|password|authorization|secret|pat/i` (PROPOSED).
- **FR-015**: Worker `ValidationJobProcessor` MUST sanitize errors before logging (GR-033).
- **FR-016**: Pipeline orchestrator MUST NOT log `PipelineContext` wholesale (GR-033).
- **FR-017**: API exception filter MUST NOT include tokens in 500 responses (GR-022 — audit CONFIRMED Nest filters).

**Documentation**

- **FR-018**: Update `docs/architecture/validation-pipeline-integration.md` error table with user-facing message column and retry policy notes (GR-073).

### Non-Functional Requirements

- **NFR-001**: Error catalog changes MUST be backward compatible — unknown codes fall back to API `message` (GR-012).
- **NFR-002**: Retry delays MUST use exponential backoff for 5xx (CONFIRMED partial — `getRetryDelayMs`).

### Key Entities

- **validation_jobs.error_code / error_message** (CONFIRMED columns)
- **Poll error object** (CONFIRMED — `ValidationJobDetail.error`)

## Success Criteria *(mandatory)*

- **SC-001**: 100% of documented pipeline error codes have catalog entries (FR-004).
- **SC-002**: Figma 503 mock succeeds within 3 retries in connector unit test (FR-007).
- **SC-003**: Zero token-like substrings in worker logs during integration test failure scenarios (FR-014–FR-016).
- **SC-004**: Failed job poll returns both `error.code` and non-empty `error.message` for all stage failures (FR-013).

## Codebase Fit Analysis

| Area | Status | Gap | US-044 Action |
|------|--------|-----|---------------|
| Worker stage failure → DB | **CONFIRMED** | — | Audit codes |
| `mapFigmaError` | **CONFIRMED** | Raw `error.message` leak | Sanitize |
| Figma client retry | **PARTIAL** | Worker doesn't pass options | Document + align |
| Web `FIGMA_ERROR_MESSAGES` | **CONFIRMED** | Submit-time only | Extend for job errors |
| Job page error display | **US-036** | Catalog optional | US-044 owns catalog |
| Secure logging | **NOT COMPLETE** | Raw error in processor log | `safe-log` util |
| `ctx.token` in context | **CONFIRMED** | Leak risk if logged | Never log ctx |

## Assumptions

- **A-044-01**: English-only user messages for MVP (CONFIRMED pattern).
- **A-044-02**: US-036 implements UI; US-044 delivers shared message package (coordination).
- **A-044-03**: Existing Figma retry defaults (3 retries, 500ms delay) satisfy BRD §8 unless audit finds gaps.

## Dependencies

| Dependency | Status |
|------------|--------|
| US-005 | **COMPLETE** — Figma connection |
| US-035 | **LARGELY COMPLETE** — pipeline + poll |
| US-036 | **Parallel** — consumes error shapes |

## Out of Scope

- Automatic user-triggered job retry UI (future)
- Sentry/external error tracking setup
- AI provider error UX (non-blocking)
- Internationalization

## Open Questions

| ID | Question | Default |
|----|----------|---------|
| OQ-044-01 | Shared messages in `shared-types` vs web-only? | **PROPOSED**: `shared-types` for worker+web parity |
| OQ-044-02 | Increase `maxRetries` for production? | Keep 3; env-configurable |

## Evidence & Traceability

| FR | Source |
|----|--------|
| FR-001–FR-006 | US-044 AC1, AC3; GR-012; `api-contract.md` |
| FR-007–FR-010 | US-044 AC2; BRD §8 Reliability |
| FR-011–FR-013 | `validation-pipeline-integration.md` |
| FR-014–FR-017 | US-044 AC4; GR-033 |
| FR-018 | GR-073 |
