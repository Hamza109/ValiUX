# Feature Specification: Generate Six Category UX Scores

**Feature Branch**: `033-ux-category-scores`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions**:

- **ADR-007**: Scoring is a dedicated `@ux-validator/scoring` module — separate from report-builder (GR-002).
- **A-07 (PROPOSED)**: Weighted aggregation from rule and AI outcomes — severity-weighted deduction from baseline 100 per category. Exact weights are PROPOSED, not BRD-specified.
- **Persistence gap**: Scores currently embedded in `reports.validation_summary` JSON only; US-033 MUST persist exactly six rows in `report_scores` per database schema (BRD §7.7).
- **Stub replacement**: `computeScores()` currently returns 100 for all types regardless of findings — US-033 replaces with real computation.

**Input**: User description: "As a Design Manager, I want to see six standardized UX scores for my design so that I can quickly assess overall design quality across key dimensions."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Generate Six BRD Scores (Priority: P1)

Given completed rule validation and AI review, scoring produces all six BRD §7.7 category scores.

**Why this priority**: US-033 AC1; core governance metric.

**Independent Test**: Call `computeScores()` with fixture containing mixed-severity rule and AI findings; assert all six `ScoreType` keys present.

**Acceptance Scenarios**:

1. **Given** rule validation and AI review complete, **When** scoring executes, **Then** scores include `overall_ux`, `accessibility`, `visual_design`, `consistency`, `content`, `heuristic` (US-033 AC1; BRD §7.7).
2. **Given** zero findings, **When** scoring executes, **Then** all scores return 100 (perfect baseline) (PROPOSED).
3. **Given** scoring completes, **When** scores inspected, **Then** exactly six score types — no more, no less (US-033 AC3).

---

### User Story 2 — Integer Scores 0–100 (Priority: P1)

Given any generated score, the value is an integer from 0 to 100 inclusive.

**Why this priority**: US-033 AC2; BRD §7.7.

**Independent Test**: Property-style test with varied finding fixtures; assert `0 <= score <= 100` and `Number.isInteger(score)`.

**Acceptance Scenarios**:

1. **Given** any score output, **When** inspected, **Then** value is integer 0–100 inclusive (US-033 AC2).
2. **Given** many critical findings in one category, **When** scored, **Then** score floors at 0 — never negative (PROPOSED).
3. **Given** rounding from weighted formula, **When** score computed, **Then** result is `Math.round()` or `Math.floor()` per config — documented (PROPOSED).

---

### User Story 3 — Weighted Rule + AI Aggregation (Priority: P1)

Given rule-engine and AI findings, category scores reflect severity-weighted deductions from both sources.

**Why this priority**: A-07; ADR-007.

**Independent Test**: Provide accessibility rule findings only; assert `accessibility` score drops while unrelated categories remain higher.

**Acceptance Scenarios**:

1. **Given** `accessibility.contrast.below_wcag_aa` critical finding, **When** scored, **Then** `accessibility` score decreases more than `content` score (PROPOSED category mapping).
2. **Given** AI finding with `dimension: content_clarity` and severity `high`, **When** scored, **Then** `content` score reflects AI signal (PROPOSED).
3. **Given** same issue detected by rule and AI, **When** scored, **Then** deduction applied once — no double-counting for same `ruleId`/node (PROPOSED dedup).

---

### User Story 4 — Persist Six Score Rows (Priority: P1)

Given scoring completes in the pipeline, exactly six `report_scores` rows are stored per report.

**Why this priority**: US-033 AC3; database schema; downstream US-038 report view.

**Independent Test**: Run pipeline integration test; query `report_scores` for report; assert six rows with correct `score_type` values.

**Acceptance Scenarios**:

1. **Given** report generation after scoring, **When** report persisted, **Then** six `report_scores` rows exist with `UNIQUE (report_id, score_type)` (US-033 AC3; database schema).
2. **Given** `GET /v1/reports/{id}` (future US-038), **When** scores loaded, **Then** JOIN on `report_scores` returns six values (PROPOSED API contract).
3. **Given** stub pipeline today, **When** US-033 ships, **Then** `reports.validation_summary.scores` remains for backward compat AND normalized rows exist (PROPOSED dual-write during transition).

---

### User Story 5 — Wire Worker Scoring Stage (Priority: P1)

Given pipeline context with `ruleFindings` and `aiFindings`, scoring stage passes full findings to `computeScores()`.

**Why this priority**: Current stage passes only counts — insufficient for real scoring.

**Independent Test**: Worker scoring stage test with fixture findings; assert `ctx.scores` reflects deductions.

**Acceptance Scenarios**:

1. **Given** `ctx.ruleFindings` and `ctx.aiFindings`, **When** `ScoringStage` executes, **Then** both arrays passed to `computeScores()` (replaces count-only input).
2. **Given** scoring success, **When** stage completes, **Then** `ctx.scores` populated with six integers (US-035 carry-forward).

---

### Edge Cases

- **AI unavailable (zero findings)**: Score from rule findings only.
- **Rule engine empty, AI present**: Score from AI signals only.
- **Both empty**: All scores 100.
- **Conflicting severities in category**: Use highest-severity finding weight per node (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Scoring engine**

- **FR-001**: System MUST replace stub `computeScores()` with severity-weighted formula (A-07; ADR-007).
- **FR-002**: System MUST return all six `ScoreType` values on every invocation (US-033 AC1).
- **FR-003**: System MUST clamp scores to integer 0–100 (US-033 AC2).
- **FR-004**: System MUST extend `ScoringInput` with `ruleFindings: RuleFinding[]` and `aiFindings: AiFinding[]` (PROPOSED).
- **FR-005**: System MUST define category-to-score-type mapping (PROPOSED v1 table below).
- **FR-006**: System MUST define severity deduction weights (PROPOSED v1 table below).
- **FR-007**: System MUST compute `overall_ux` as weighted average of five category scores plus heuristic (PROPOSED formula).
- **FR-008**: System MUST avoid double-counting duplicate rule+AI signals on same node+issue (PROPOSED).

**Persistence**

- **FR-009**: System MUST create `ReportScore` TypeORM entity matching `report_scores` schema (database schema).
- **FR-010**: System MUST persist six score rows in `ReportRepository.createFromPayload()` or dedicated `ReportScoreRepository` (US-033 AC3).
- **FR-011**: System MUST enforce `UNIQUE (report_id, score_type)` constraint (database schema).

**Worker integration**

- **FR-012**: System MUST update `ScoringStage` to pass full findings arrays (US-035).
- **FR-013**: System MUST update `ReportGenerationStage` to pass scores to persister that writes `report_scores` (US-035).

**Configuration**

- **FR-014**: System SHOULD load weights from `packages/scoring/config/scoring-weights.v1.json` (A-07 tunable).
- **FR-015**: System MUST document formula in `docs/architecture/scoring-integration.md` (GR-073).

**Testing**

- **FR-016**: Unit tests per score type with fixture findings (GR-040).
- **FR-017**: Integration test — pipeline produces six persisted score rows (GR-041).

**Boundaries**

- **FR-018**: System MUST NOT embed scoring logic in report-builder (ADR-007; GR-002).
- **FR-019**: System MUST NOT define new finding fields — consumes US-034 normalized findings when available.

### PROPOSED v1 Category-to-Score Mapping

| Score type | Rule categories | AI dimensions |
|------------|-----------------|---------------|
| `accessibility` | Accessibility | — |
| `visual_design` | Typography, Colors, Layout, Spacing, Visual Hierarchy | `visual_hierarchy`, `cognitive_load` |
| `consistency` | Consistency | — |
| `content` | Content | `content_clarity`, `user_guidance` |
| `heuristic` | UX Heuristics | `discoverability`, `information_architecture`, `interaction_clarity`, `cta_effectiveness`, `error_prevention`, `overall_usability` |
| `overall_ux` | Derived — weighted composite | Derived |

### PROPOSED v1 Severity Deduction Weights (per finding, capped per category)

| Severity | Deduction points |
|----------|------------------|
| `critical` | 25 |
| `high` | 15 |
| `medium` | 8 |
| `low` | 3 |
| `info` / `informational` | 1 |

**Category score formula (PROPOSED)**: `max(0, round(100 - sum(applicable deductions)))` with per-category cap of 100 total deduction (floor 0).

**Overall UX formula (PROPOSED)**: `round(0.25*accessibility + 0.20*visual_design + 0.15*consistency + 0.15*content + 0.15*heuristic + 0.10*rule_pass_rate_bonus)` where `rule_pass_rate_bonus` is optional 0–100 from rules-without-findings ratio (PROPOSED simplification: equal-weight average of five category scores for v1).

### Key Entities

- **ScoreType**: `'overall_ux' | 'accessibility' | 'visual_design' | 'consistency' | 'content' | 'heuristic'`.
- **ScoreMap**: `Record<ScoreType, number>`.
- **ScoringInput**: Extended with `ruleFindings`, `aiFindings`.
- **ReportScore** (entity): `id`, `reportId`, `scoreType`, `scoreValue`.

## Success Criteria

- **SC-001**: All six scores computed from findings — not stub 100 (US-033 AC1).
- **SC-002**: Scores are integers 0–100 (US-033 AC2).
- **SC-003**: Six `report_scores` rows per report in DB (US-033 AC3).
- **SC-004**: Category isolation — accessibility findings affect accessibility score primarily (PROPOSED).
- **SC-005**: ≥80% coverage on scoring package (GR-040).

## Confirmed Facts

- **CF-001**: `@ux-validator/scoring` stub returns 100 for all types — **Verified**.
- **CF-002**: `ScoringStage` passes only `ruleFindingCount` and `aiFindingCount` — **Verified**.
- **CF-003**: `report_scores` table defined in schema but no TypeORM entity — **Verified** (no entity file).
- **CF-004**: `ReportRepository.createFromPayload` embeds scores in JSON only — **Verified**.
- **CF-005**: US-019–US-030 rule categories **COMPLETE** — **Verified** (rule-engine-integration.md).
- **CF-006**: US-031 AI review **COMPLETE** — **Verified**.
- **CF-007**: US-035 pipeline **COMPLETE** — **Verified**.
- **CF-008**: ADR-007 separate scoring module — **PROPOSED**.
- **CF-009**: BRD does not specify exact formula — **CONFIRMED** (A-07 assumption).

## Dependencies

| Dependency | Status |
|------------|--------|
| US-019–US-030 | **COMPLETE** |
| US-031 | **COMPLETE** |
| US-032 | Recommended — complete AI fields improve AI signal quality |
| US-035 | **COMPLETE** |
| US-034 | Parallel recommended — persistence patterns shared |

## Assumptions

- **A-07**: Weighted severity deduction from baseline 100 (backlog assumption).
- **A-033-01 (PROPOSED)**: v1 overall_ux = rounded average of five non-overall category scores.
- **A-033-02 (PROPOSED)**: Double-counting avoided by nodeId+ruleId dedup key.
- **A-033-03 (PROPOSED)**: Weights tunable via JSON without code change.

## Out Of Scope

- Interactive score drill-down UI (US-038, US-041)
- Historical score comparison (US-F12 future)
- Findings persistence (US-034 — parallel)
- PDF export of scores (US-039)

## Requirement Traceability

| Requirement ID | Source |
| -------------- | ------ |
| FR-001–FR-008 | US-033 AC1–AC2; A-07; ADR-007; BRD §7.7 |
| FR-009–FR-011 | US-033 AC3; database schema |
| FR-012–FR-013 | US-035 pipeline |
| FR-014–FR-017 | GR-040, GR-041, GR-073 |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-034 | Parallel — findings feed scoring input |
| US-038 | Downstream — displays scores in report UI |
| US-032 | Upstream — improves AI finding quality for scoring |
