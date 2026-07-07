# Implementation Plan: Generate Six Category UX Scores

**Branch**: `033-ux-category-scores` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/ux-category-scores/spec.md`

**Prerequisites**: US-019–US-030 **COMPLETE**; US-031 **COMPLETE**; US-035 **COMPLETE**; US-032 recommended for AI signal quality

## Summary

Replace `@ux-validator/scoring` stub with severity-weighted category scoring per ADR-007 and A-07. Extend `ScoringInput` to accept full `ruleFindings` and `aiFindings`. Persist six `report_scores` rows via new TypeORM entity. Update worker `ScoringStage` and `ReportRepository`.

**Current vs target:**

| Component | Current | Target |
|-----------|---------|--------|
| `computeScores()` | Always returns 100 | Severity-weighted deduction |
| `ScoringInput` | Counts only | Full findings arrays |
| `report_scores` table | Not used | Six rows per report |
| `ReportRepository` | JSON embed only | Normalized score rows + JSON compat |

---

## Technical Context

**Packages**: `@ux-validator/scoring` (primary), `apps/api` (entity + repository), `apps/worker` (stage wiring)

**Dependencies**: `@ux-validator/rule-engine`, `@ux-validator/ai-review`, `@ux-validator/report-builder`

**Scale/Scope**: ~12–18 new/modified files

---

## Project Structure (PROPOSED)

```text
packages/scoring/src/
├── index.ts
├── types/
│   └── scoring.types.ts              # Extended ScoringInput
├── config/
│   └── scoring-weights.v1.json       # Severity deductions + category map
├── mapping/
│   ├── category-to-score.ts          # Rule category → ScoreType
│   └── dimension-to-score.ts         # AI dimension → ScoreType
├── compute/
│   ├── severity-deduction.ts         # Per-finding deduction
│   ├── category-score.ts             # Per ScoreType aggregation
│   └── overall-score.ts              # Composite overall_ux
└── compute-scores.ts                 # Orchestrator (replaces index stub)

packages/scoring/test/
├── category-score.spec.ts
├── overall-score.spec.ts
├── dedup.spec.ts
└── integration-fixtures.spec.ts

apps/api/src/infrastructure/database/
├── entities/
│   └── report-score.entity.ts        # NEW
└── repositories/
    └── report.repository.ts          # Insert six score rows

apps/worker/src/pipeline/stages/
└── scoring.stage.ts                  # Pass full findings

docs/architecture/
└── scoring-integration.md            # NEW
```

---

## Scoring Algorithm (PROPOSED v1)

### Step 1 — Map findings to score buckets

```text
RuleFinding.category → ScoreType (see spec mapping table)
AiFinding.dimension → ScoreType (see spec mapping table)
```

### Step 2 — Deduplicate

```text
Dedup key: `${source}:${nodeId || 'global'}:${ruleId || dimension}`
Prefer rule_engine over ai_review when same issue
```

### Step 3 — Compute per-category score

```typescript
function categoryScore(findings: MappedFinding[]): number {
  const deduction = findings.reduce((sum, f) => sum + SEVERITY_WEIGHTS[f.severity], 0);
  return Math.max(0, Math.round(100 - Math.min(deduction, 100)));
}
```

### Step 4 — Compute overall_ux

```typescript
function overallUx(scores: Omit<ScoreMap, 'overall_ux'>): number {
  const values = [scores.accessibility, scores.visual_design, scores.consistency,
                  scores.content, scores.heuristic];
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}
```

### Severity weights (from `scoring-weights.v1.json`)

| Severity | Deduction |
|----------|-----------|
| critical | 25 |
| high | 15 |
| medium | 8 |
| low | 3 |
| info | 1 |

---

## Persistence Flow

```text
ScoringStage → ctx.scores
ReportGenerationStage → ReportRepository.createFromPayload()
  → INSERT reports (existing)
  → INSERT report_scores × 6 (NEW)
  → validation_summary.scores retained for backward compat (PROPOSED)
```

### ReportScore entity

```typescript
@Entity('report_scores')
export class ReportScore {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('uuid') reportId: string;
  @Column({ type: 'varchar', length: 32 }) scoreType: ScoreType;
  @Column({ type: 'smallint' }) scoreValue: number;
}
```

---

## Worker Changes

```typescript
// scoring.stage.ts — BEFORE
computeScores({ jobId, ruleFindingCount, aiFindingCount })

// scoring.stage.ts — AFTER
computeScores({
  jobId,
  ruleFindings: ctx.ruleFindings ?? [],
  aiFindings: ctx.aiFindings ?? [],
})
```

---

## Testing Strategy

```bash
npm run test -w @ux-validator/scoring
npm run test -w @ux-validator/worker -- --testPathPattern=scoring
npm run test -w @ux-validator/api -- --testPathPattern=report-score
```

| Fixture | Expected |
|---------|----------|
| Zero findings | All scores 100 |
| 1 critical accessibility | accessibility ≈ 75, others 100 |
| Mixed rule + AI content | content score < 100 |
| 10+ critical in one category | category floors at 0 |

---

## Risks

| Risk | Mitigation |
|------|------------|
| Formula not BRD-defined | Document as PROPOSED; tunable JSON weights |
| Double-counting rule+AI | Dedup key before deduction |
| Migration for report_scores | TypeORM migration; idempotent insert |
| Performance with many findings | O(n) single pass; no N+1 DB |
| US-034 parallel changes | Coordinate report repository interface |

---

## Documentation

Create `docs/architecture/scoring-integration.md`:

- Public API `computeScores(input)`
- Category mapping tables
- Weight configuration
- Persistence contract
- Relationship to US-033/US-034

Update `validation-pipeline-integration.md` — scoring no longer stub.

---

## Implementation Order

1. Scoring algorithm + unit tests (no DB)
2. Extended `ScoringInput` + worker stage
3. `ReportScore` entity + migration
4. `ReportRepository` score persistence
5. Integration tests
6. Architecture doc

**Recommended sequence with US-034**: US-033 scoring algorithm first (pure function); persistence can proceed in parallel with US-034 findings entity work — coordinate `ReportRepository` changes.

**Estimated effort**: Medium — 3–5 days
