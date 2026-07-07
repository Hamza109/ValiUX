# Async validation pipeline integration

**Status**: Active  
**Feature**: US-035 — Initiate Async Validation Job  
**Date**: July 6, 2026

## Overview

US-035 delivers the end-to-end async validation pipeline:

1. `POST /v1/validations` creates a `validation_jobs` row (`queued`) and enqueues `{ jobId }` on BullMQ queue `validation-jobs`.
2. `apps/worker` consumes jobs and runs eight pipeline stages.
3. `GET /v1/validations/{jobId}` returns poll status for the owning user.

## Stage table

| Stage | Package / module | Notes |
|-------|------------------|-------|
| `url_validation` | worker | Asserts `figmaFileId` + `figmaNodeId` |
| `figma_fetch` | `@ux-validator/figma-connector` | Node-scoped fetch |
| `design_extraction` | `@ux-validator/design-extractor` | `extractDesignFromFigmaResponse` |
| `component_classification` | `@ux-validator/component-classifier` | `classifyComponents` |
| `rule_validation` | `@ux-validator/rule-engine` | Typography, Color, Layout, Spacing rules active (US-019–US-022) |
| `ai_review` | `@ux-validator/ai-review` | Grounded AI findings across BRD §7.6 dimensions (US-031) |
| `scoring` | `@ux-validator/scoring` | Six category scores from rule + AI findings (US-033) |
| `report_generation` | `@ux-validator/report-builder` | Persists report, scores, and prioritized findings |

See also:

- [design-extraction-integration.md](./design-extraction-integration.md)
- [component-classification-integration.md](./component-classification-integration.md)
- [rule-engine-integration.md](./rule-engine-integration.md)
- [ai-review-integration.md](./ai-review-integration.md)
- [scoring-integration.md](./scoring-integration.md)
- [findings-integration.md](./findings-integration.md)

## Error codes (worker)

| Code | Stage | Meaning | User message source |
|------|-------|---------|---------------------|
| `INVALID_JOB_TARGET` | url_validation | Missing file/node id | `job-error-messages.ts` |
| `FIGMA_AUTH_FAILED` | figma_fetch | PAT unavailable or rejected | `job-error-messages.ts` |
| `FIGMA_FILE_NOT_FOUND` | figma_fetch | File/frame not found | `job-error-messages.ts` |
| `FIGMA_RATE_LIMITED` | figma_fetch | Figma 429 | `job-error-messages.ts` |
| `FIGMA_API_ERROR` | figma_fetch | Other Figma HTTP errors | `job-error-messages.ts` |
| `DESIGN_EXTRACTION_FAILED` | design_extraction | Extractor returned failure | Stage message or catalog |
| `COMPONENT_CLASSIFICATION_FAILED` | component_classification | Classifier returned failure | Stage message or catalog |
| `RULE_VALIDATION_FAILED` | rule_validation | Missing extraction or rule engine error | Catalog |
| `REPORT_GENERATION_FAILED` | report_generation | Report not created | Catalog |
| `PIPELINE_FAILED` | any | Unexpected error | Generic catalog message (no raw stack) |

Figma connector retries transient 5xx/408 up to 3 times; no retry on auth or 429.

## Performance

Typical single-frame benchmark uses `apps/worker/test/fixtures/typical-frame-nodes.json` with `FIGMA_CONNECTOR_MOCK=true`.

```bash
npm run benchmark:pipeline -w @ux-validator/worker
```

Target: **< 30 seconds** wall-clock (BRD §8; US-035 AC3).

## Environment

| Variable | Default | Used by |
|----------|---------|---------|
| `REDIS_URL` | `redis://localhost:6379` | API queue producer, worker consumer |
| `DATABASE_URL` | — | API + worker |
| `FIGMA_TOKEN_ENCRYPTION_KEY` | — | Worker token vault |
| `FIGMA_CONNECTOR_MOCK` | unset | Worker tests / local mock fetch |
| `AI_REVIEW_PROVIDER` | `mock` | AI review adapter (`mock`, `gemini`, or `openai`) |
| `AI_REVIEW_API_KEY` | — | Provider credential (required for `gemini` / `openai`) |
| `AI_REVIEW_NON_BLOCKING` | `true` | Continue pipeline when AI provider fails |

## Out of scope (US-035)

- US-036 progress UI
- US-037 history UI enhancements
- Full rules (US-023–US-030), AI (US-031+), report viewing (US-038)
- Stale `running` job recovery (OQ-035-02)
