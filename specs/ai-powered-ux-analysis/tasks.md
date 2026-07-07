# Tasks: AI-Powered UX Design Analysis

**Input**: `/specs/ai-powered-ux-analysis/` | **Branch**: `031-ai-powered-ux-analysis` | **Date**: July 6, 2026

**Prerequisites**: US-015, US-016–US-018, US-035 **COMPLETE**; US-019–US-030 rule engine categories (implement US-029/030 before full AI integration)

---

## Phase 1: Types & Contract Extension (P1)

- [ ] T001 Create `types/ai-dimension.types.ts` — BRD §7.6 dimension enum
- [ ] T002 Create `types/ai-review-input.types.ts` — extend stub input with extraction, classification, ruleFindings
- [ ] T003 Extend `types/ai-finding.types.ts` — optional recommendation, reason, impact, nodeId, confidence, dimension
- [ ] T004 Add `AI_REVIEW_*` error codes

---

## Phase 2: Config & Provider Adapter (P1)

- [ ] T005 Create `config/load-ai-review-config.ts` — env-based provider config
- [ ] T006 Create `provider/ai-provider.adapter.ts` — interface
- [ ] T007 Create `provider/mock.provider.ts` — returns fixture findings for all ten dimensions
- [ ] T008 Create `provider/openai-compatible.provider.ts` — reference implementation (PROPOSED; gated by OQ-02)
- [ ] T009 Document env vars in `.env.example` (no secrets)

---

## Phase 3: Prompt Grounding (P1) — US2–US3

- [ ] T010 Create `prompt/extraction-summary.ts` — compress extraction for prompt
- [ ] T011 Create `prompt/rule-findings-summary.ts` — format rule findings table
- [ ] T012 Create `prompt/anti-hallucination.ts` — BRD §10 guardrails
- [ ] T013 Create `prompt/prompt-builder.ts` — assemble full grounded prompt
- [ ] T014 Create `prompt-builder.spec.ts` — assert extraction + rule findings present (US-031 AC2)
- [ ] T015 Create `prompt-builder.spec.ts` sparse fixture — assert uncertainty instructions (US-031 AC3)

---

## Phase 4: Dimension Prompt Modules (P2) — US1, US7

- [ ] T016 Create `prompt/dimensions/visual-hierarchy.prompt.ts`
- [ ] T017 Create `prompt/dimensions/cognitive-load.prompt.ts`
- [ ] T018 Create `prompt/dimensions/discoverability.prompt.ts`
- [ ] T019 Create `prompt/dimensions/information-architecture.prompt.ts`
- [ ] T020 Create `prompt/dimensions/interaction-clarity.prompt.ts`
- [ ] T021 Create `prompt/dimensions/user-guidance.prompt.ts`
- [ ] T022 Create `prompt/dimensions/cta-effectiveness.prompt.ts`
- [ ] T023 Create `prompt/dimensions/content-clarity.prompt.ts`
- [ ] T024 Create `prompt/dimensions/error-prevention.prompt.ts`
- [ ] T025 Create `prompt/dimensions/overall-usability.prompt.ts`

---

## Phase 5: Orchestrator & Parser (P1) — US1, US4

- [ ] T026 Create `parse/response-parser.ts` — validate and map JSON to `AiFinding[]`
- [ ] T027 Create `response-parser.spec.ts`
- [ ] T028 Create `run-ai-review.ts` — orchestrate prompt → provider → parse
- [ ] T029 Update `index.ts` — export extended `runAiReview`
- [ ] T030 Create `run-ai-review.spec.ts` — mock provider; all dimensions; `source: ai_review`

---

## Phase 6: Worker Integration (P1) — US6

- [ ] T031 Extend `PipelineContext` — `aiFindings?: AiFinding[]`
- [ ] T032 Update `ai-review.stage.ts` — pass extraction, classification, ruleFindings
- [ ] T033 Create worker `ai-review.stage.spec.ts` — mock provider integration
- [ ] T034 Update `validation-pipeline-integration.md` — ai_review no longer stub

---

## Phase 7: Docs & Validation (P1)

- [ ] T035 Create `docs/architecture/ai-review-integration.md` — contract, grounding, OQ-02
- [ ] T036 Update `implementation-guidelines.md` AI section if needed
- [ ] T037 Run full test suite

---

## Acceptance Checklist

- [ ] US-031 AC1 — ten BRD §7.6 dimensions evaluated
- [ ] US-031 AC2 — prompts include extraction + rule findings
- [ ] US-031 AC3 — uncertainty on sparse/ambiguous data
- [ ] 100% `source: ai_review`
- [ ] Mock provider only in CI
- [ ] ≥80% coverage (GR-040)
