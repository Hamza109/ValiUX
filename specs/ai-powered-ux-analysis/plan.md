# Implementation Plan: AI-Powered UX Design Analysis

**Branch**: `031-ai-powered-ux-analysis` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/ai-powered-ux-analysis/spec.md`

**Prerequisites**: US-015 **COMPLETE**; US-016–US-018 **COMPLETE**; US-035 **COMPLETE**; US-019–US-030 rule findings (US-029/030 implement before or in parallel with AI wiring)

## Summary

Replace `@ux-validator/ai-review` stub with grounded AI orchestration per ADR-006. Extend `runAiReview()` to accept extraction, classification, and rule findings; build dimension-scoped prompts for BRD §7.6; parse provider responses into `AiFinding[]` with `source: 'ai_review'`. Introduce provider-agnostic adapter (OQ-02 TBD). Update worker `AiReviewStage` and `PipelineContext`.

**US-031 vs rule-engine boundary:**

| Concern | Owner | Output |
|---------|-------|--------|
| Deterministic pass/fail rules | `@ux-validator/rule-engine` | `source: rule_engine` |
| Qualitative UX dimension analysis | `@ux-validator/ai-review` | `source: ai_review` |

---

## Technical Context

**Package**: `@ux-validator/ai-review`

**Dependencies**: `@ux-validator/design-extractor`, `@ux-validator/component-classifier`, `@ux-validator/rule-engine` (types only for `RuleFinding`)

**Scale/Scope**: ~15–22 new source files

**Provider**: OQ-02 TBD — adapter interface + mock + one reference implementation (PROPOSED)

---

## Project Structure (PROPOSED)

```text
packages/ai-review/src/
├── index.ts                          # runAiReview export
├── types/
│   ├── ai-finding.types.ts           # extended AiFinding
│   ├── ai-review-input.types.ts
│   └── ai-dimension.types.ts         # BRD §7.6 enum
├── config/
│   └── load-ai-review-config.ts      # env, model, timeouts
├── prompt/
│   ├── prompt-builder.ts             # assembles grounded context
│   ├── extraction-summary.ts         # compress extraction for prompt
│   ├── rule-findings-summary.ts      # format rule findings
│   ├── anti-hallucination.ts         # guardrail instructions
│   └── dimensions/
│       ├── visual-hierarchy.prompt.ts
│       ├── cognitive-load.prompt.ts
│       ├── discoverability.prompt.ts
│       ├── information-architecture.prompt.ts
│       ├── interaction-clarity.prompt.ts
│       ├── user-guidance.prompt.ts
│       ├── cta-effectiveness.prompt.ts
│       ├── content-clarity.prompt.ts
│       ├── error-prevention.prompt.ts
│       └── overall-usability.prompt.ts
├── provider/
│   ├── ai-provider.adapter.ts        # interface
│   ├── mock.provider.ts              # test adapter
│   └── openai-compatible.provider.ts # reference (PROPOSED; OQ-02)
├── parse/
│   └── response-parser.ts            # JSON → AiFinding[]
└── run-ai-review.ts                  # orchestrator
```

**Worker changes:**

```text
apps/worker/src/pipeline/
├── pipeline.types.ts                 # aiFindings on context
└── stages/ai-review.stage.ts         # pass full context
```

---

## Prompt Grounding Contract (ADR-006)

```text
[System] Anti-hallucination guardrails (BRD §10)
[Context] Extraction summary (typography, colors, layout, hierarchy, variables, classification counts)
[Context] Rule-engine findings table (category, ruleId, severity, description)
[Task] Evaluate dimension: {dimension}
[Output] JSON schema for AiFinding[]
```

---

## Config (PROPOSED v1)

Environment variables (`.env` — not committed):

```text
AI_REVIEW_PROVIDER=mock|openai
AI_REVIEW_API_KEY=...
AI_REVIEW_MODEL=...
AI_REVIEW_TIMEOUT_MS=30000
AI_REVIEW_NON_BLOCKING=true
```

---

## Testing Strategy

```bash
npm run test -w @ux-validator/ai-review
npm run test -w @ux-validator/worker -- --testPathPattern=ai-review
```

- Unit: prompt builder snapshots, parser validation, mock provider
- Integration: worker stage with `AI_REVIEW_PROVIDER=mock`
- No live provider calls in CI (mock only)

---

## Risks

| Risk | Mitigation |
|------|------------|
| OQ-02 provider undecided | Adapter interface; mock for CI; one reference adapter |
| Token limits on large files | Extraction summarization; cap detailed nodes |
| AI hallucination | Mandatory grounding + uncertainty instructions (BRD §10, ADR-006) |
| Duplicate rule/AI findings | Dedup heuristic — AI must add insight beyond rule text |
| Provider outage | Non-blocking mode; zero findings + log |
| Cost | Single orchestrated prompt or batched dimensions; configurable |

**Recommended implementation order**: US-031 third (after US-029 and US-030 rule categories complete for full rule context).
