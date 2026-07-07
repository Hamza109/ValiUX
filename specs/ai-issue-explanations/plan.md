# Implementation Plan: AI Issue Explanations and Recommendations

**Branch**: `032-ai-issue-explanations` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/ai-issue-explanations/spec.md`

**Prerequisites**: US-031 **COMPLETE** (`@ux-validator/ai-review` with mock + Gemini, worker `AiReviewStage` wired)

## Summary

Harden US-031 AI findings into US-032 completeness contract: require `description`, `recommendation`, `reason`, `impact` on every returned finding; sort by significance; strengthen prompts for contextual reasoning; enforce strict parser validation. **No new pipeline stages** — incremental changes within `@ux-validator/ai-review`.

**US-032 vs US-031 incremental delta:**

| Area | US-031 (done) | US-032 (this plan) |
|------|---------------|-------------------|
| Types | Optional extended fields | Required at API boundary |
| Parser | Skips incomplete findings silently | Strict validation + reject |
| Return order | Unsorted | `sortAiFindingsBySignificance()` |
| Prompts | Schema lists required fields | Explicit reasoning instructions |
| Post-process | Dedup only | Dedup + completeness guard |
| Persistence | N/A | US-034 |

---

## Technical Context

**Package**: `@ux-validator/ai-review` (only package touched)

**Dependencies**: None new — consumes existing types from `@ux-validator/rule-engine`

**Scale/Scope**: ~6–10 file modifications, ~4 new test files

---

## Project Structure (changes only)

```text
packages/ai-review/src/
├── types/
│   └── ai-finding.types.ts           # Required fields; export Completeness types
├── parse/
│   ├── response-parser.ts            # Strict validation
│   └── finding-completeness.ts       # NEW — validateAiFindingCompleteness
├── sort/
│   └── significance-sort.ts          # NEW — sortAiFindingsBySignificance
├── prompt/
│   ├── prompt-builder.ts             # Strengthen reasoning instructions
│   └── anti-hallucination.ts         # Add impact/reason requirements
├── run-ai-review.ts                  # Apply sort + completeness filter
└── index.ts                          # Export new functions

packages/ai-review/test/
├── finding-completeness.spec.ts      # NEW
├── significance-sort.spec.ts         # NEW
└── response-parser.spec.ts           # Extend strict mode tests
```

**Worker**: No changes required — `AiReviewStage` already stores `ctx.aiFindings`.

---

## Completeness Contract

```typescript
// Required on every AiFinding returned from runAiReview()
interface AiFindingRequiredFields {
  description: string;      // min length 10
  recommendation: string;     // min length 10
  reason: string;           // min length 10 — must reference context
  impact: string;           // min length 10 — user/task consequence
}
```

**Post-processing pipeline in `runAiReview()`:**

```text
parseProviderResponse()
  → deduplicateAgainstRuleFindings()
  → filter(validateAiFindingCompleteness)
  → sortAiFindingsBySignificance()
  → return
```

---

## Significance Sort Algorithm

```typescript
const SEVERITY_RANK = { critical: 5, high: 4, medium: 3, low: 2, info: 1 };
const CONFIDENCE_RANK = { high: 3, medium: 2, low: 1 };

// Sort: severity DESC, confidence DESC, dimension ASC (stable)
```

---

## Prompt Changes

Add to `ANTI_HALLUCINATION_INSTRUCTIONS` and output schema:

- `reason` MUST cite specific extraction data or rule finding IDs when available
- `impact` MUST describe effect on user task completion or error risk
- `recommendation` MUST be actionable (verb-led: "Increase…", "Add…", "Verify…")
- Findings without sufficient evidence MUST use low confidence and verification recommendations

---

## Config

No new env vars. Existing:

```text
AI_REVIEW_PROVIDER=mock|gemini|openai
AI_REVIEW_STRICT_COMPLETENESS=true   # NEW (PROPOSED, default true)
```

---

## Testing Strategy

```bash
npm run test -w @ux-validator/ai-review
npm run test -w @ux-validator/worker -- --testPathPattern=ai-review
```

| Test | Coverage |
|------|----------|
| `finding-completeness.spec.ts` | All required fields, min length |
| `significance-sort.spec.ts` | Severity order, tie-breaks |
| `response-parser.spec.ts` | Rejects missing recommendation/reason/impact |
| `run-ai-review.spec.ts` | End-to-end sorted complete findings |
| `ai-review.stage.spec.ts` | Worker receives sorted findings |

No live Gemini calls in CI — mock provider only.

---

## Risks

| Risk | Mitigation |
|------|------------|
| Gemini returns incomplete JSON | Strict parser drops incomplete; log count; non-blocking mode |
| Breaking change to optional types | TypeScript required fields; downstream US-034 normalizer handles |
| Fewer findings after strict filter | Log dropped count; monitor in worker logs |
| Overlap with US-031 spec User Story 8 | US-032 supersedes P2 story — mark US-031 story 8 as delivered by US-032 |

---

## Documentation

Update `docs/architecture/ai-review-integration.md`:

- OQ-02 resolved: Gemini primary live provider
- US-032 completeness contract
- Significance sort behavior
- `AI_REVIEW_STRICT_COMPLETENESS` flag

---

## Implementation Order

1. Types + completeness validator + sort utility
2. Parser strict mode + tests
3. Prompt strengthening
4. `runAiReview()` integration
5. Documentation update
6. Worker regression tests (no stage changes)

**Estimated effort**: Small — 1–2 days (incremental on US-031)
