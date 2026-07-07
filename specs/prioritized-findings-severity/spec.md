# Feature Specification: Produce Prioritized Findings with Severity

**Feature Branch**: `034-prioritized-findings-severity`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions**:

- **ADR-013**: Findings are first-class persisted entities in `findings` table — not only JSONB blobs.
- **Current gap**: `ctx.ruleFindings` and `ctx.aiFindings` computed in pipeline but **not persisted** and **not exposed** via report API or report-builder payload.
- **Severity mapping**: Runtime types use `info`; database ENUM uses `informational` — normalization layer required at persistence boundary.
- **Sources**: Both `rule_engine` and `ai_review` per architecture and backlog notes.

**Input**: User description: "As a UX Designer, I want every validation finding to include severity and actionable details so that I can prioritize fixes based on impact."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Complete Finding Record (Priority: P1)

Given rule-engine or AI review produces a finding, the persisted record includes all BRD §7.8 fields.

**Why this priority**: US-034 AC1; ADR-013.

**Independent Test**: Run pipeline with fixture producing rule + AI findings; query `findings` table; assert each row has category, severity, description, reason, recommendation, impact, component ref.

**Acceptance Scenarios**:

1. **Given** rule-engine finding, **When** persisted, **Then** row includes `source: rule_engine`, `category`, `severity`, `title`, `description`, `reason`, `recommendation`, `impact`, `affected_component_ref`, `rule_id` (US-034 AC1; BRD §7.8; ADR-013).
2. **Given** AI finding, **When** persisted, **Then** row includes `source: ai_review` with same required text fields; `affected_component_ref` from `nodeId`; `rule_id` null (US-034 AC1).
3. **Given** AI finding missing optional field at pipeline boundary, **When** normalized, **Then** US-032 completeness rules apply — incomplete AI findings rejected before persist (dependency on US-032).

---

### User Story 2 — Valid Severity Levels (Priority: P1)

Given a finding severity assignment, it is one of the five BRD §7.8 levels.

**Why this priority**: US-034 AC2.

**Independent Test**: Unit test severity normalizer maps all runtime values to DB enum; reject invalid values.

**Acceptance Scenarios**:

1. **Given** severity set on finding, **When** persisted, **Then** value is `critical`, `high`, `medium`, `low`, or `informational` (US-034 AC2; BRD §7.8).
2. **Given** runtime severity `info`, **When** normalized, **Then** stored as `informational` (PROPOSED mapping).
3. **Given** invalid severity from provider, **When** normalized, **Then** finding rejected with logged warning (GR-022).

---

### User Story 3 — Order and Filter by Severity (Priority: P1)

Given multiple findings with varying severity, findings are ordered for prioritization and support severity filtering.

**Why this priority**: US-034 AC3.

**Independent Test**: Query findings by `report_id` ordered by severity rank; assert critical first. API/query supports `?severity=critical,high` filter (PROPOSED).

**Acceptance Scenarios**:

1. **Given** findings with mixed severity, **When** loaded for report, **Then** default order is critical → high → medium → low → informational (US-034 AC3).
2. **Given** severity filter parameter, **When** applied, **Then** only matching findings returned (PROPOSED API for US-038).
3. **Given** same severity, **When** ordered, **Then** secondary sort by `created_at` or `category` (PROPOSED stable ordering).

---

### User Story 4 — Merge Rule and AI Sources (Priority: P1)

Given pipeline completes with both rule and AI findings, report includes unified findings list from both sources without inappropriate duplicates.

**Why this priority**: Backlog notes; BRD §7.8.

**Independent Test**: Pipeline fixture with rule + AI findings; assert `findings` table contains rows from both sources; deduped AI findings per US-031 rules not duplicated.

**Acceptance Scenarios**:

1. **Given** rule and AI findings in context, **When** report generated, **Then** both sources persisted (US-034 notes).
2. **Given** AI finding deduplicated against rule finding by US-031, **When** persisted, **Then** only distinct findings stored (ADR-006 dedup carry-forward).
3. **Given** report payload, **When** `buildReport()` called, **Then** includes `findings` array with normalized shape (PROPOSED extension).

---

### User Story 5 — Component Reference (Priority: P1)

Given a finding affects a specific design element, the record references the affected component.

**Why this priority**: US-034 AC1; BRD §7.8.

**Independent Test**: Rule finding with `componentRef.nodeId`; assert `affected_component_ref` matches. AI finding with `nodeId` maps equivalently.

**Acceptance Scenarios**:

1. **Given** rule finding, **When** normalized, **Then** `affected_component_ref` = `componentRef.nodeId` (ADR-013).
2. **Given** AI finding with `nodeId`, **When** normalized, **Then** `affected_component_ref` = `nodeId` (PROPOSED).
3. **Given** finding without node scope (holistic AI dimension), **When** persisted, **Then** `affected_component_ref` is NULL (PROPOSED allowed).

---

### Edge Cases

- **Zero findings**: Empty `findings` set; report still created.
- **Large finding count (100+)**: Batch insert; paginated API load (US-038).
- **Severity case mismatch**: Normalizer lowercases input.
- **Long text fields**: TEXT columns — no truncation at persistence (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Normalization**

- **FR-001**: System MUST define `ReportFinding` normalized type with all BRD §7.8 fields (ADR-013).
- **FR-002**: System MUST implement `normalizeRuleFinding(finding): ReportFinding` (US-034).
- **FR-003**: System MUST implement `normalizeAiFinding(finding): ReportFinding` (US-034).
- **FR-004**: System MUST implement `mergeFindings(ruleFindings, aiFindings): ReportFinding[]` (US-034 notes).
- **FR-005**: System MUST map runtime `info` → `informational` at persistence (database schema).
- **FR-006**: System MUST implement `sortFindingsBySeverity(findings): ReportFinding[]` (US-034 AC3).

**Persistence**

- **FR-007**: System MUST create `Finding` TypeORM entity matching `findings` table (database schema; ADR-013).
- **FR-008**: System MUST create `FindingRepository` with `createMany(reportId, findings)` batch insert (GR-052).
- **FR-009**: System MUST persist findings in `ReportGenerationStage` after report row created (US-035).
- **FR-010**: System MUST index `report_id` + `severity` per schema (database schema).

**Report builder**

- **FR-011**: System MUST extend `BuildReportInput` with `findings: ReportFinding[]` (PROPOSED).
- **FR-012**: System MUST extend `ReportPayload` with `findings` array sorted by severity (US-034 AC3).
- **FR-013**: System MUST populate `improvementAreas` and `recommendations` from high-severity findings (PROPOSED summary derivation).

**API (foundation for US-038)**

- **FR-014**: System SHOULD extend report detail response type with `findings[]` and optional `severity` query filter (PROPOSED).
- **FR-015**: System MUST enforce user ownership on findings via report → job → user chain (GR-031).

**Testing**

- **FR-016**: Unit tests for normalizers, severity sort, info→informational mapping (GR-040).
- **FR-017**: Integration test — pipeline persists N findings with correct fields (GR-041).
- **FR-018**: Integration test — severity-ordered query returns critical first (US-034 AC3).

**Boundaries**

- **FR-019**: System MUST NOT change rule-engine or ai-review finding production — consumes outputs.
- **FR-020**: System MUST NOT implement interactive report UI — US-038 scope.

### Key Entities

- **ReportFinding** (normalized):

```typescript
interface ReportFinding {
  source: 'rule_engine' | 'ai_review';
  category: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'informational';
  title: string;
  description: string;
  reason: string;
  recommendation: string;
  impact: string;
  affectedComponentRef: string | null;
  ruleId: string | null;
}
```

- **Finding** (entity): Maps to `findings` table columns.
- **SeverityRank**: For sort ordering.

### PROPOSED Severity Sort Order

| Severity | Rank |
|----------|------|
| `critical` | 5 |
| `high` | 4 |
| `medium` | 3 |
| `low` | 2 |
| `informational` | 1 |

## Success Criteria

- **SC-001**: 100% persisted findings have all seven BRD §7.8 text/ref fields populated (US-034 AC1).
- **SC-002**: Severity values match BRD enum including `informational` (US-034 AC2).
- **SC-003**: Default load order is severity-descending (US-034 AC3).
- **SC-004**: Both `rule_engine` and `ai_review` sources present when pipeline produces both (US-034 notes).
- **SC-005**: ≥80% coverage on findings normalization module (GR-040).

## Confirmed Facts

- **CF-001**: `RuleFinding` has all required ADR-013 fields including `componentRef` — **Verified**.
- **CF-002**: `AiFinding` has optional `reason`, `recommendation`, `impact`, `nodeId` — **Verified** (US-032 will harden).
- **CF-003**: `findings` table defined in database schema — **Verified**; no TypeORM entity yet.
- **CF-004**: `ReportRepository.createFromPayload` does not insert findings — **Verified**.
- **CF-005**: `buildReport()` returns empty `improvementAreas`, `recommendations` — **Verified** (stub).
- **CF-006**: Pipeline sets `ctx.ruleFindings` and `ctx.aiFindings` — **Verified**.
- **CF-007**: Database severity ENUM uses `informational` not `info` — **Verified** (schema doc).
- **CF-008**: Indexes on `report_id`, `severity`, `category` — **Verified** (schema doc).

## Dependencies

| Dependency | Status |
|------------|--------|
| US-019–US-030 | **COMPLETE** — rule findings |
| US-031 | **COMPLETE** — AI findings |
| US-032 | Recommended — ensures AI field completeness before persist |
| US-035 | **COMPLETE** — pipeline orchestration |
| US-033 | Parallel — shares report persistence touchpoints |

## Assumptions

- **A-034-01 (PROPOSED)**: Findings persisted in same transaction as report row (or report first, then findings with FK).
- **A-034-02 (PROPOSED)**: `ReportFinding` lives in `@ux-validator/shared-types` or `@ux-validator/report-builder`.
- **A-034-03 (PROPOSED)**: v1 API returns all findings unpaginated for reports with < 200 findings; pagination deferred to US-038 if needed.

## Out Of Scope

- Interactive report UI with severity filter chips (US-038)
- PDF findings section layout (US-039)
- Scoring computation (US-033)
- New rule or AI finding types

## Requirement Traceability

| Requirement ID | Source |
| -------------- | ------ |
| FR-001–FR-006 | US-034 AC1–AC3; BRD §7.8; ADR-013 |
| FR-007–FR-010 | database schema; US-035 |
| FR-011–FR-015 | report-builder; GR-031 |
| FR-016–FR-018 | GR-040, GR-041, GR-043 |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-032 | Upstream — AI finding completeness |
| US-033 | Parallel — shares report persistence |
| US-038 | Downstream — displays findings in UI |
| US-041 | Downstream — score-to-findings navigation |
