# Feature Specification: AI-Powered UX Design Analysis

**Feature Branch**: `031-ai-powered-ux-analysis`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- AI review evaluates BRD §7.6 usability dimensions beyond deterministic rule-engine coverage, grounded on extracted design data and rule-engine findings per ADR-006 and BRD §12.
- **Open question acknowledged (OQ-02)**: AI model/provider TBD — v1 defines provider-agnostic adapter interface; implementation uses configurable provider behind adapter.
- **US-031 vs rule-engine boundary**: Deterministic thresholds and pass/fail rules remain in `@ux-validator/rule-engine`. AI produces qualitative insights, explanations, and recommendations with `source: 'ai_review'` — distinct from `rule_engine` findings (BRD §12; database schema).
- **Anti-hallucination (BRD §10)**: When design intent is unclear, AI outputs MUST express uncertainty, cite missing evidence, and avoid unsupported assumptions.

**Input**: User description: "As a UX Designer, I want the system to perform AI-powered UX analysis on my design so that I receive insights on usability dimensions beyond deterministic rules."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Evaluate BRD §7.6 Usability Dimensions (Priority: P1)

Given extracted design data and rule-engine findings, the AI review evaluates all ten BRD §7.6 dimensions and produces structured findings.

**Why this priority**: US-031 AC1; core business differentiator.

**Independent Test**: Provide fixture extraction + rule findings; run `runAiReview()`; verify findings cover BRD §7.6 dimensions with `source: 'ai_review'`.

**Acceptance Scenarios**:

1. **Given** extracted design data and rule-engine findings, **When** AI review executes, **Then** findings address visual hierarchy, cognitive load, discoverability, information architecture, interaction clarity, user guidance, CTA effectiveness, content clarity, error prevention, and overall usability (US-031 AC1; BRD §7.6).
2. **Given** AI review completes, **When** findings are inspected, **Then** each finding includes `source: 'ai_review'` (architecture contract).
3. **Given** a dimension with no rule-engine signal and sparse extraction data, **When** AI review completes, **Then** finding expresses limited confidence or defers judgment per BRD §10 (US-031 AC3; PROPOSED).

---

### User Story 2 — Ground Prompts with Extraction and Rule Findings (Priority: P1)

Given pipeline context with extraction and rule validation complete, prompt construction includes mandatory structured context from design extraction and rule-engine findings.

**Why this priority**: US-031 AC2; ADR-006; BRD §12 hallucination mitigation.

**Independent Test**: Inspect prompt builder output (unit test with snapshot); verify extraction summary and rule findings sections present.

**Acceptance Scenarios**:

1. **Given** `DesignExtractionResult` success payload, **When** prompts are constructed, **Then** typography, colors, layout, hierarchy, variables/components, and classification summaries are included (US-031 AC2; ADR-006).
2. **Given** `RuleFinding[]` from rule engine, **When** prompts are constructed, **Then** rule findings with category, severity, ruleId, and description are included as mandatory context (US-031 AC2; BRD §12).
3. **Given** zero rule findings, **When** prompts are constructed, **Then** explicit "no rule violations" context included — AI still evaluates holistically (PROPOSED).

---

### User Story 3 — Avoid Unsupported Assumptions (Priority: P1)

When design intent cannot be inferred from available data, AI outputs express uncertainty rather than inventing user flows, business rules, or missing UI states.

**Why this priority**: US-031 AC3; BRD §10.

**Independent Test**: Provide sparse extraction fixture; run AI review; verify findings include uncertainty qualifiers and no fabricated screen names or flows.

**Acceptance Scenarios**:

1. **Given** design intent unclear from extraction (e.g., icon-only controls without labels), **When** AI review completes, **Then** output states uncertainty and recommends verification — not definitive false claims (US-031 AC3; BRD §10).
2. **Given** AI finding, **When** confidence is below threshold, **Then** finding includes `confidence: 'low'` or equivalent metadata (PROPOSED).
3. **Given** prompt instructions, **When** reviewed, **Then** anti-hallucination guardrails present per BRD §10 and GR-093 (PROPOSED).

---

### User Story 4 — Produce Normalized AI Findings (Priority: P1)

AI findings conform to `AiFinding` contract with ADR-013-aligned fields adapted for AI source.

**Independent Test**: Run AI review with mock provider; verify finding shape.

**Acceptance Scenarios**:

1. **Given** AI provider response, **When** parsed, **Then** findings include `id`, `source: 'ai_review'`, `category`, `severity`, `title`, `description` (existing `AiFinding` contract).
2. **Given** AI finding, **When** stored, **Then** `category` maps to BRD §7.6 dimension or consolidated UX theme (PROPOSED dimension enum).
3. **Given** AI finding, **When** applicable, **Then** `recommendation`, `reason`, `impact`, and `nodeId` references included when evidence supports them (BRD §7.8; PROPOSED extension).

---

### User Story 5 — Provider-Agnostic AI Adapter (Priority: P1)

AI review uses adapter interface separating orchestration from provider SDK, enabling OQ-02 provider swap without worker changes.

**Acceptance Scenarios**:

1. **Given** `AiProviderAdapter` interface, **When** implemented, **Then** `complete(prompt, options)` returns structured JSON findings (PROPOSED; OQ-02).
2. **Given** missing API key or provider config, **When** AI review executes, **Then** graceful failure with `AI_REVIEW_PROVIDER_UNAVAILABLE` — job MAY continue with zero AI findings (PROPOSED).
3. **Given** provider timeout, **When** AI review executes, **Then** retry once with backoff; fail gracefully on persistent timeout (PROPOSED).

---

### User Story 6 — Wire Worker AI Review Stage (Priority: P1)

Worker `ai_review` stage passes extraction, classification, and rule findings to `runAiReview()` replacing current stub.

**Why this priority**: US-035 pipeline integration; BRD §6 step 8.

**Independent Test**: Run worker pipeline with mock AI adapter; verify `ctx.aiFindingCount > 0` and stage completes.

**Acceptance Scenarios**:

1. **Given** `ctx.extraction`, `ctx.classification`, and `ctx.ruleFindings`, **When** `AiReviewStage` executes, **Then** all passed to `runAiReview()` (US-035; replaces stub).
2. **Given** successful AI review, **When** stage completes, **Then** `ctx.aiFindings` populated and `ctx.aiFindingCount` set (PROPOSED context extension).
3. **Given** AI review provider failure (non-blocking mode), **When** stage completes, **Then** job continues with zero AI findings and logged warning (PROPOSED).

---

### User Story 7 — Dimension-Scoped Prompt Modules (Priority: P2)

AI review uses dimension-scoped prompt templates for each BRD §7.6 area, composed into a single orchestrated review or parallel sub-prompts.

**Acceptance Scenarios**:

1. **Given** dimension module `visual-hierarchy.prompt.ts`, **When** composed, **Then** includes dimension-specific evaluation criteria and references rule findings in that area (PROPOSED).
2. **Given** ten dimension modules, **When** orchestrated, **Then** merged deduplicated findings returned (PROPOSED).

---

### User Story 8 — Explain and Prioritize (Priority: P2)

AI findings explain detected issues, recommend improvements, and assign severity per BRD §10 capabilities.

**Acceptance Scenarios**:

1. **Given** AI finding, **When** inspected, **Then** includes actionable recommendation (BRD §10).
2. **Given** multiple AI findings, **When** returned, **Then** severity assigned (critical/high/medium/low) per BRD §7.8 levels (PROPOSED).

---

### Edge Cases

- **Large designs**: Summarize extraction — cap node detail in prompt; reference aggregates (PROPOSED).
- **Rule-engine failure**: AI review MAY still run on extraction-only context with explicit note that rule context missing (PROPOSED).
- **Provider JSON parse failure**: Return structured error; no partial corrupt findings (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**AI review core**

- **FR-001**: System MUST expose `runAiReview(input)` accepting jobId, extraction, classification, rule findings, and optional config.
- **FR-002**: System MUST evaluate all ten BRD §7.6 dimensions (US-031 AC1).
- **FR-003**: System MUST set `source: 'ai_review'` on every AI finding (architecture contract).
- **FR-004**: System MUST include extraction summary in prompt context (US-031 AC2; ADR-006).
- **FR-005**: System MUST include rule-engine findings in prompt context (US-031 AC2; BRD §12).
- **FR-006**: System MUST instruct model to avoid unsupported assumptions (US-031 AC3; BRD §10).
- **FR-007**: System MUST express uncertainty when evidence insufficient (US-031 AC3; PROPOSED).
- **FR-008**: System MUST define `AiProviderAdapter` interface (OQ-02; PROPOSED).
- **FR-009**: System MUST provide mock/stub adapter for tests (GR-040).
- **FR-010**: System MUST parse provider JSON into `AiFinding[]` with validation (GR-020).

**Extended finding contract (PROPOSED)**

- **FR-011**: System SHOULD extend `AiFinding` with optional `recommendation`, `reason`, `impact`, `nodeId`, `confidence`, `dimension` fields.
- **FR-012**: System MUST map `dimension` to BRD §7.6 enum values.

**Worker**

- **FR-013**: System MUST update `AiReviewStage` to pass full context (US-035).
- **FR-014**: System MUST extend `PipelineContext` with `aiFindings?: AiFinding[]` (PROPOSED).
- **FR-015**: System MUST handle provider failures without blocking pipeline when configured non-blocking (PROPOSED).

**Security**

- **FR-016**: System MUST NOT log API keys or full prompts with secrets (GR-033).
- **FR-017**: System MUST load provider credentials from environment only (GR-032).

**Testing & Docs**

- **FR-018**: Unit tests for prompt builder, parser, adapter mock (GR-040).
- **FR-019**: Integration test for worker stage with mock provider (GR-041).
- **FR-020**: Create `docs/architecture/ai-review-integration.md` (GR-073).

**Boundaries**

- **FR-021**: System MUST NOT define deterministic rule thresholds in ai-review — rule-engine owns thresholds.
- **FR-022**: System MUST NOT duplicate rule-engine findings as AI findings without added insight (PROPOSED dedup).
- **FR-023**: System MUST NOT block scoring/report when AI unavailable — degrade gracefully (PROPOSED).

### Key Entities

- **AiReviewInput**: `jobId`, `extraction`, `classification?`, `ruleFindings`, `config?` (PROPOSED extension of current stub).
- **AiFinding**: `id`, `source: 'ai_review'`, `category`, `severity`, `title`, `description`, optional extended fields.
- **AiReviewDimension** (PROPOSED): `visual_hierarchy` | `cognitive_load` | `discoverability` | `information_architecture` | `interaction_clarity` | `user_guidance` | `cta_effectiveness` | `content_clarity` | `error_prevention` | `overall_usability`.
- **AiProviderAdapter**: `complete(request): Promise<AiProviderResponse>`.

### PROPOSED v1 Capabilities

| Capability | BRD §7.6 dimension | Notes |
|------------|-------------------|-------|
| Visual hierarchy assessment | Visual hierarchy | Complements US-027; AI evaluates holistic emphasis |
| Cognitive load assessment | Cognitive load | Density, grouping, scan path |
| Discoverability assessment | Discoverability | Feature/ action findability |
| IA assessment | Information architecture | Labeling, grouping, navigation structure |
| Interaction clarity | Interaction clarity | Affordance clarity beyond heuristics |
| User guidance | User guidance | Onboarding hints, helper text quality |
| CTA effectiveness | CTA effectiveness | Action framing and placement judgment |
| Content clarity | Content clarity | Complements US-028; tone and comprehension |
| Error prevention | Error prevention | Flow-level risk beyond deterministic rules |
| Overall usability | Overall usability | Synthesis finding when supported |

## Success Criteria

- **SC-001**: Mock provider returns findings for all ten dimensions (US-031 AC1).
- **SC-002**: Prompt builder includes extraction + rule findings sections (US-031 AC2).
- **SC-003**: Sparse fixture produces uncertainty-qualified output (US-031 AC3).
- **SC-004**: 100% `source: 'ai_review'` on AI findings.
- **SC-005**: Worker integration test with mock adapter passes (US-035).
- **SC-006**: ≥80% coverage on ai-review modules (GR-040).

## Confirmed Facts

- **CF-001**: `@ux-validator/ai-review` exists — **Verified** stub returning empty findings.
- **CF-002**: `AiReviewStage` in worker — **Verified** passes only `jobId` and `ruleFindingCount`.
- **CF-003**: ADR-006 — AI grounded on extraction + rule findings — **CONFIRMED**.
- **CF-004**: BRD §7.6 — ten evaluation dimensions — **CONFIRMED**.
- **CF-005**: BRD §10 — explain, recommend, prioritize, avoid unsupported assumptions — **CONFIRMED**.
- **CF-006**: Database schema — `source` ENUM includes `ai_review` — **Verified**.
- **CF-007**: US-019–US-030 dependencies — required for full rule context; US-029/US-030 may be in progress at implementation time.

## Dependencies

| Dependency | Status |
|------------|--------|
| US-015 | **COMPLETE** — extraction |
| US-016–US-018 | **COMPLETE** — classification |
| US-019–US-030 | **Required** — rule findings context (US-029/030 planning complete) |
| US-035 | **COMPLETE** — worker pipeline |
| OQ-02 | **OPEN** — AI provider TBD |

## Assumptions

- **A-AI-01 (PROPOSED)**: v1 ships with mock adapter + one reference provider adapter (e.g., OpenAI-compatible) behind env flag.
- **A-AI-02 (PROPOSED)**: AI review non-blocking on provider failure for MVP pipeline continuity.
- **A-AI-03 (PROPOSED)**: Prompt token budget managed via extraction summarization — exact limits set at implementation.

## Out Of Scope

- AI model training or fine-tuning
- Screenshot/vision-based analysis (BRD §13 future)
- Replacing deterministic rule engine
- US-032 comparative/historical AI analysis (if separate backlog item)
- Scoring formula changes (US-033 owns scoring weights)

## Requirement Traceability

| Requirement ID | Source |
| -------------- | ------ |
| FR-001–FR-010 | US-031 AC1–AC3; BRD §7.6, §10, §12; ADR-006 |
| FR-011–FR-023 | Architecture; GR-032, GR-033; boundaries |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-019–US-030 | Upstream — rule findings mandatory context |
| US-033 | Downstream — scoring consumes AI signals |
| US-034 | Downstream — report merges AI findings |
