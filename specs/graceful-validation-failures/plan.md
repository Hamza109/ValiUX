# Implementation Plan: Graceful Handling of Figma and Validation Failures

**Branch**: `044-graceful-validation-failures` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/graceful-validation-failures/spec.md`

## Summary

Harden **error handling, retry policy, user-facing messages, and secure logging** across the validation stack. Much foundation exists (worker `error_code`/`error_message`, Figma connector retries, web Figma submit messages). US-044 closes gaps: sanitize `PIPELINE_FAILED` messages, centralize job error catalog in `shared-types`, audit logging for GR-033, align worker Figma fetch retry options, and extend web consumption for US-036.

---

## Technical Context

**Language/Version**: TypeScript — Node.js 20+ — **CONFIRMED**

**Primary Dependencies**: `@ux-validator/figma-connector`, `apps/worker`, `apps/api`, `apps/web`, `packages/shared-types` — **CONFIRMED**

**Storage**: `validation_jobs.error_code`, `error_message` — **CONFIRMED**

**Testing**: Unit tests for mapper, sanitizer, retry; integration log capture tests — **CONFIRMED**

**Target Platform**: Cross-cutting monorepo packages + apps

**Scale/Scope**: ~15–20 modified files; 1 new shared util package or module

---

## Constitution Check

| Gate | Rule ID | Status |
|------|---------|--------|
| Consistent API responses | GR-021 | **Pass** |
| Error handling | GR-022 | **Pass** — sanitize user messages |
| Secure logging | GR-033 | **Pass** — safe-log util |
| Reuse before creation | GR-003 | **Pass** — extend mapFigmaError, figma-messages |
| Unit tests | GR-040 | **Pass** |
| Integration tests | GR-041 | **Pass** |
| Acceptance verification | GR-043 | **Pass** — error code coverage matrix |

---

## Project Structure

```text
packages/shared-types/src/
├── job-error-codes.ts          # NEW
└── job-error-messages.ts       # NEW

packages/shared-utils/            # NEW or extend if exists
└── src/safe-log.ts             # NEW — sanitizeForLog

packages/figma-connector/src/
└── figma-api.client.ts         # AUDIT — document retry; optional env maxRetries

apps/worker/src/
├── pipeline/utils/error-mapper.ts           # MODIFY — sanitize PIPELINE_FAILED
├── pipeline/stages/figma-fetch.stage.ts     # MODIFY — explicit retry options
├── validation-job.processor.ts              # MODIFY — safe log on failed
└── pipeline/pipeline.orchestrator.ts        # AUDIT — no ctx logging

apps/web/lib/
├── validation-job-messages.ts  # MODIFY — import from shared-types or re-export
└── figma-messages.ts           # AUDIT — dedupe with job catalog where overlap

docs/architecture/
└── validation-pipeline-integration.md       # MODIFY — message + retry columns
```

---

## Error Code Coverage Matrix

| Code | Stage | User Message (PROPOSED) | Retry |
|------|-------|-------------------------|-------|
| `FIGMA_AUTH_FAILED` | figma_fetch | Reconnect Figma in Settings | No |
| `FIGMA_FILE_NOT_FOUND` | figma_fetch | Verify URL and file access | No |
| `FIGMA_RATE_LIMITED` | figma_fetch | Wait and retry later | No (immediate fail) |
| `FIGMA_API_ERROR` | figma_fetch | Figma temporarily unavailable | Yes (connector) |
| `DESIGN_EXTRACTION_FAILED` | design_extraction | Could not extract design data | No |
| `COMPONENT_CLASSIFICATION_FAILED` | component_classification | Could not classify components | No |
| `RULE_VALIDATION_FAILED` | rule_validation | Rule validation error | No |
| `REPORT_GENERATION_FAILED` | report_generation | Report could not be generated | No |
| `PIPELINE_FAILED` | any | Unexpected error — try again | No |
| `INVALID_JOB_TARGET` | url_validation | Invalid job configuration | No |

---

## Secure Logging Design

```text
logger.error(message, sanitizeForLog(error))
sanitizeForLog:
  - Redact object keys: token, password, authorization, secret, pat, accessToken
  - Redact Bearer patterns in strings
  - Truncate long strings > 500 chars
  - Never log PipelineContext.token
```

---

## US-036 Integration

US-036 `ValidationJobProgress` failed state:

1. Primary: `error.message` from API (worker-sanitized).
2. Secondary: `getJobErrorMessage(error.code)` from `shared-types/job-error-messages.ts`.
3. Recovery link: Settings for `FIGMA_AUTH_FAILED`.

---

## Testing Strategy

| Test | Location | Governance |
|------|----------|------------|
| `sanitizeForLog` redacts token | `packages/shared-utils/test/safe-log.spec.ts` | GR-040 |
| `mapFigmaError` no raw stack in message | `apps/worker/test/error-mapper.spec.ts` | GR-040 |
| Figma 503 retry then success | `packages/figma-connector` existing + extend | GR-041 |
| Worker failure log capture | `apps/worker/test/processor-logging.spec.ts` | GR-033 |
| All codes have catalog entry | `packages/shared-types/test/job-error-messages.spec.ts` | GR-043 |

---

## Risks

| Risk | Mitigation |
|------|------------|
| Over-sanitization hides debug info | Log `jobId` + `errorCode` always |
| Catalog drift from worker codes | Single source in shared-types |
| US-036 ships before catalog | API message fallback (NFR-001) |

---

## Out of Scope

- User-initiated retry button
- External observability platforms
