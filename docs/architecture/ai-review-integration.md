# AI review integration

**Status**: Active  
**Feature**: US-031 — AI-Powered UX Design Analysis  
**Date**: July 6, 2026

## Overview

`@ux-validator/ai-review` performs qualitative UX analysis across the ten BRD §7.6 dimensions. Findings are grounded on design extraction and rule-engine output per ADR-006 and always use `source: 'ai_review'`.

Deterministic thresholds remain in `@ux-validator/rule-engine`.

## Public API

```typescript
import { runAiReview } from '@ux-validator/ai-review';

const result = await runAiReview({
  jobId: ctx.jobId,
  extraction: ctx.extraction,
  classification: ctx.classification?.dataset,
  ruleFindings: ctx.ruleFindings ?? [],
});
```

## Dimensions (BRD §7.6)

| Dimension key | Category label |
|---------------|----------------|
| `visual_hierarchy` | Visual Hierarchy |
| `cognitive_load` | Cognitive Load |
| `discoverability` | Discoverability |
| `information_architecture` | Information Architecture |
| `interaction_clarity` | Interaction Clarity |
| `user_guidance` | User Guidance |
| `cta_effectiveness` | CTA Effectiveness |
| `content_clarity` | Content Clarity |
| `error_prevention` | Error Prevention |
| `overall_usability` | Overall Usability |

## Prompt grounding contract

```text
[System] Anti-hallucination guardrails (BRD §10)
[Context] Extraction summary (typography, colors, layout, hierarchy, variables, classification counts)
[Context] Rule-engine findings table (category, ruleId, severity, description)
[Task] Evaluate each BRD §7.6 dimension
[Output] JSON schema for AiFinding[]
```

When extraction is sparse (`SPARSE_DATA: true`), prompts instruct the model to express uncertainty and use `confidence: low`.

## Provider adapter (OQ-02)

| Provider | Env value | Notes |
|----------|-----------|-------|
| Mock | `mock` (default) | Used in CI/tests; returns one finding per dimension |
| Gemini | `gemini` | Google Gemini via `generateContent` API (recommended) |
| OpenAI-compatible | `openai` | Optional chat completions adapter |

```text
AI_REVIEW_PROVIDER=mock|gemini|openai
AI_REVIEW_API_KEY=...
AI_REVIEW_MODEL=gemini-2.0-flash
AI_REVIEW_API_BASE_URL=...
AI_REVIEW_TIMEOUT_MS=30000
AI_REVIEW_NON_BLOCKING=true
AI_REVIEW_MAX_RETRIES=1
```

Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

When `AI_REVIEW_PROVIDER=gemini`, set in `.env`:

```text
AI_REVIEW_PROVIDER=gemini
AI_REVIEW_API_KEY=your-gemini-api-key
AI_REVIEW_MODEL=gemini-2.0-flash
AI_REVIEW_STRICT_COMPLETENESS=true
```

## US-032 completeness contract

`runAiReview()` filters findings missing `description`, `recommendation`, `reason`, or `impact` (min 10 chars) when `AI_REVIEW_STRICT_COMPLETENESS=true` (default). Results are sorted by severity then confidence via `sortAiFindingsBySignificance()`.

When `AI_REVIEW_NON_BLOCKING=true`, provider failures return `{ success: true, findings: [] }` so scoring/report stages can continue.

## Worker integration

`AiReviewStage` passes `ctx.extraction`, `ctx.classification?.dataset`, and `ctx.ruleFindings` to `runAiReview()`. On success it sets:

- `ctx.aiFindings`
- `ctx.aiFindingCount`

## Error codes

| Code | Meaning |
|------|---------|
| `AI_REVIEW_CONFIG_LOAD_FAILED` | Invalid provider configuration |
| `AI_REVIEW_PROVIDER_UNAVAILABLE` | Provider selected but credentials missing (blocking mode) |
| `AI_REVIEW_PARSE_FAILED` | Provider JSON could not be parsed |
| `AI_REVIEW_TIMEOUT` | Provider request timed out (blocking mode) |
| `AI_REVIEW_PROVIDER_ERROR` | Other provider failure (blocking mode) |

## Tests

```bash
npm run test -w @ux-validator/ai-review
npm run test -w @ux-validator/worker -- --testPathPattern=ai-review
```

## Related docs

- [validation-pipeline-integration.md](./validation-pipeline-integration.md)
- [rule-engine-integration.md](./rule-engine-integration.md)
- [design-extraction-integration.md](./design-extraction-integration.md)
