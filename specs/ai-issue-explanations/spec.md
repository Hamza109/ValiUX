# Feature Specification: AI Issue Explanations and Recommendations

**Feature Branch**: `032-ai-issue-explanations`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions**:

- **US-032 vs US-031 boundary**: US-031 delivers grounded AI review across ten BRD §7.6 dimensions with `source: 'ai_review'`. US-032 is the **quality and completeness layer** — every AI finding MUST include actionable explanation, recommendation, contextual reasoning, and significance-based ordering per BRD §10. US-032 does **not** re-implement dimension coverage, provider adapters, or worker stage wiring (those are US-031 deliverables).
- **OQ-02 resolved (PROPOSED)**: Gemini is the primary live provider (`AI_REVIEW_PROVIDER=gemini`); mock remains CI default.
- **Incremental scope**: Harden optional US-031 fields (`recommendation`, `reason`, `impact`) into required contract; add prioritization sort; strengthen prompts and parser validation; add completeness post-processing and tests.

**Input**: User description: "As a Product Designer, I want AI-generated explanations and improvement recommendations for UX issues so that I understand why issues matter and how to fix them."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Explain Every AI Issue (Priority: P1)

Given AI review has identified usability concerns, each finding includes a human-readable explanation of the issue grounded in extraction and rule context.

**Why this priority**: US-032 AC1; BRD §10 — explain detected UX issues.

**Independent Test**: Run `runAiReview()` with mock provider on fixture with rule findings; assert every returned finding has non-empty `description` and `reason` explaining why the issue matters.

**Acceptance Scenarios**:

1. **Given** AI review produces findings, **When** findings are returned, **Then** each finding includes `description` explaining the detected issue (US-032 AC1; BRD §10).
2. **Given** AI review produces findings, **When** findings are returned, **Then** each finding includes `reason` with contextual reasoning tied to extraction or rule context (US-032 AC4; BRD §10).
3. **Given** sparse extraction (`SPARSE_DATA: true`), **When** AI review completes, **Then** explanations express uncertainty rather than definitive false claims (US-031 AC3 carry-forward; BRD §10).

---

### User Story 2 — Recommend Improvements (Priority: P1)

Given AI review has identified usability concerns, each finding includes a concrete recommended improvement.

**Why this priority**: US-032 AC2; BRD §10 — recommend improvements.

**Independent Test**: Run `runAiReview()`; assert every finding has non-empty `recommendation` with actionable guidance.

**Acceptance Scenarios**:

1. **Given** AI review produces findings, **When** findings are returned, **Then** each finding includes `recommendation` describing how to fix or improve the design (US-032 AC2; BRD §10).
2. **Given** a finding with `confidence: low`, **When** recommendation is present, **Then** it recommends verification steps rather than prescriptive redesign (BRD §10 anti-hallucination).
3. **Given** provider JSON omits `recommendation`, **When** parser processes response, **Then** finding is rejected or enriched with fallback — not returned incomplete (PROPOSED strict mode).

---

### User Story 3 — Prioritize by Significance (Priority: P1)

Given multiple AI findings, findings are ordered by significance so designers address highest-impact issues first.

**Why this priority**: US-032 AC3; BRD §10 — prioritize findings.

**Independent Test**: Provide fixture producing findings with mixed severities; assert `sortAiFindingsBySignificance()` orders critical → high → medium → low → info.

**Acceptance Scenarios**:

1. **Given** multiple AI findings with varying severity, **When** `runAiReview()` returns, **Then** findings are sorted by significance (critical first) (US-032 AC3; BRD §10).
2. **Given** two findings with same severity, **When** sorted, **Then** higher `confidence` ranks before lower within same severity tier (PROPOSED tie-break).
3. **Given** `overall_usability` dimension finding, **When** sorted among peers, **Then** it does not automatically override severity ordering (PROPOSED).

---

### User Story 4 — Identify Usability Risks with Context (Priority: P1)

Given potential usability risks in the design, AI review identifies risks with contextual reasoning referencing design evidence.

**Why this priority**: US-032 AC4; BRD §10.

**Independent Test**: Run AI review on fixture with known usability anti-pattern; verify finding `reason` references specific extraction or rule-finding evidence.

**Acceptance Scenarios**:

1. **Given** rule-engine findings in context, **When** AI review completes, **Then** at least one AI finding synthesizes rule signals with qualitative risk assessment (US-032 AC4; ADR-006).
2. **Given** error-prevention or cognitive-load risks, **When** AI findings are produced, **Then** `impact` field describes user/task consequences (BRD §7.8; PROPOSED required).
3. **Given** AI finding references a node, **When** `nodeId` is set, **Then** it matches a node present in extraction context (GR-093 anti-hallucination).

---

### User Story 5 — Gemini Live Provider Quality (Priority: P1)

Given production configuration with Gemini provider, AI findings meet US-032 completeness contract.

**Why this priority**: OQ-02 resolved; live provider must satisfy same contract as mock.

**Independent Test**: Integration test with recorded Gemini fixture (no live API in CI); assert parsed findings pass completeness validator.

**Acceptance Scenarios**:

1. **Given** `AI_REVIEW_PROVIDER=gemini` with valid credentials, **When** AI review executes, **Then** findings pass completeness validation (OQ-02).
2. **Given** Gemini returns malformed JSON, **When** parser fails, **Then** structured error or non-blocking empty result per config (US-031 carry-forward).

---

### Edge Cases

- **All dimensions low confidence**: Findings still include explanation + recommendation with uncertainty language.
- **Duplicate rule finding**: AI finding removed by dedup unless it adds distinct reasoning (existing US-031 dedup).
- **Zero AI findings** (provider failure): Empty array returned; no completeness violation.
- **Provider returns partial fields**: Post-processor rejects or fills with safe defaults marked low confidence (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Completeness contract (US-032 core)**

- **FR-001**: System MUST require non-empty `description` on every AI finding returned by `runAiReview()` (US-032 AC1).
- **FR-002**: System MUST require non-empty `recommendation` on every AI finding (US-032 AC2).
- **FR-003**: System MUST require non-empty `reason` on every AI finding with contextual reasoning (US-032 AC4).
- **FR-004**: System MUST require non-empty `impact` on every AI finding describing user/task consequence (BRD §7.8; PROPOSED).
- **FR-005**: System MUST sort AI findings by significance before return (US-032 AC3; BRD §10).
- **FR-006**: System MUST define severity rank order: `critical` > `high` > `medium` > `low` > `info` (BRD §7.8 aligned).

**Prompt and parser hardening**

- **FR-007**: System MUST update prompt output schema to mark `recommendation`, `reason`, `impact` as required (US-032).
- **FR-008**: System MUST update `parseProviderResponse()` to reject findings missing required fields (PROPOSED strict validation).
- **FR-009**: System MUST add `validateAiFindingCompleteness(finding)` guard used before return (GR-040).
- **FR-010**: System MUST add `sortAiFindingsBySignificance(findings)` export (US-032 AC3).

**Contextual reasoning**

- **FR-011**: System MUST instruct model to cite extraction or rule-finding evidence in `reason` field (BRD §10; ADR-006).
- **FR-012**: System MUST instruct model to identify usability risks with task-level impact in `impact` field (US-032 AC4).

**Provider**

- **FR-013**: System MUST ensure mock provider populates all required fields (already partial — verify and test).
- **FR-014**: System MUST document Gemini as primary live provider in `ai-review-integration.md` (OQ-02 resolved).

**Boundaries (NOT US-032)**

- **FR-015**: System MUST NOT re-implement BRD §7.6 dimension modules — owned by US-031.
- **FR-016**: System MUST NOT implement scoring or findings persistence — owned by US-033/US-034.
- **FR-017**: System MUST NOT merge AI and rule findings — owned by US-034.

**Testing**

- **FR-018**: Unit tests for completeness validator, sort order, parser strict mode (GR-040).
- **FR-019**: Worker integration test asserting sorted findings with required fields (GR-041).

### Key Entities

- **AiFinding** (extended contract): `description`, `recommendation`, `reason`, `impact` become **required** (not optional) at API boundary for US-032.
- **AiFindingCompleteness**: Validation result `{ valid: boolean; missingFields: string[] }`.
- **SignificanceSortKey**: `{ severityRank: number; confidenceRank: number }`.

### PROPOSED v1 Severity-to-Significance Map

| Severity | Rank | BRD label |
|----------|------|-------------|
| `critical` | 5 | Critical |
| `high` | 4 | High |
| `medium` | 3 | Medium |
| `low` | 2 | Low |
| `info` | 1 | Informational |

## Success Criteria

- **SC-001**: 100% of mock-provider findings include `description`, `recommendation`, `reason`, `impact` (US-032 AC1–AC2, AC4).
- **SC-002**: Findings returned in severity-descending order (US-032 AC3).
- **SC-003**: Parser rejects incomplete provider JSON in strict mode (PROPOSED).
- **SC-004**: ≥80% coverage on new ai-review modules (GR-040).
- **SC-005**: `ai-review-integration.md` documents OQ-02 Gemini resolution.

## Confirmed Facts

- **CF-001**: US-031 **COMPLETE** — `@ux-validator/ai-review` with mock + Gemini providers, ten dimensions, worker `AiReviewStage` wired — **Verified**.
- **CF-002**: `AiFinding` currently has optional `recommendation`, `reason`, `impact` — **Verified** (`packages/ai-review/src/types/ai-finding.types.ts`).
- **CF-003**: Mock provider already populates all four fields — **Verified** (`mock.provider.ts`).
- **CF-004**: Prompt schema lists fields as required strings but parser does not enforce — **Verified** (`prompt-builder.ts`, `response-parser.ts`).
- **CF-005**: `runAiReview()` does not sort findings before return — **Verified**.
- **CF-006**: BRD §10 — explain, recommend, prioritize — **CONFIRMED**.
- **CF-007**: Gemini documented as recommended provider — **Verified** (`ai-review-integration.md`).
- **CF-008**: Findings not persisted to DB — **Verified** (report stage stub; US-034 scope).

## US-031 vs US-032 Incremental Work Matrix

| Capability | US-031 (done) | US-032 (incremental) |
|------------|---------------|---------------------|
| Ten BRD §7.6 dimensions | ✅ | — |
| Provider adapters (mock, Gemini) | ✅ | Verify Gemini completeness |
| Grounded prompts | ✅ | Strengthen reasoning instructions |
| `recommendation`, `reason`, `impact` fields | Optional on type | **Required** + validated |
| Significance ordering | ❌ | **Add sort** |
| Parser strict validation | Partial | **Enforce completeness** |
| DB persistence | ❌ | Out of scope (US-034) |

## Dependencies

| Dependency | Status |
|------------|--------|
| US-031 | **COMPLETE** |
| OQ-02 | **RESOLVED** — Gemini primary live provider (PROPOSED) |
| US-034 | Downstream — consumes complete AI findings for merge/persist |
| US-033 | Downstream — scoring may weight AI severity signals |

## Assumptions

- **A-032-01 (PROPOSED)**: Strict parser mode is default; lenient mode only for migration/testing.
- **A-032-02 (PROPOSED)**: One finding per dimension from mock/Gemini remains US-031 behavior; US-032 does not change count.
- **A-032-03 (PROPOSED)**: `info` severity maps to `informational` at persistence boundary (US-034).

## Out Of Scope

- Scoring formula (US-033)
- Findings DB persistence and report API (US-034, US-038)
- New AI dimensions beyond BRD §7.6
- Re-implementing rule-engine or worker pipeline stages

## Requirement Traceability

| Requirement ID | Source |
| -------------- | ------ |
| FR-001–FR-006 | US-032 AC1–AC4; BRD §10, §7.8 |
| FR-007–FR-014 | OQ-02; ADR-006; existing ai-review code |
| FR-015–FR-017 | US-031 boundary |
| FR-018–FR-019 | GR-040, GR-041 |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-031 | Upstream — provides AI review foundation |
| US-034 | Downstream — merges and persists complete AI findings |
| US-033 | Downstream — may use AI severity in score weights |
