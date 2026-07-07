# Implementation Plan: Produce Prioritized Findings with Severity

**Branch**: `034-prioritized-findings-severity` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/prioritized-findings-severity/spec.md`

**Prerequisites**: US-019–US-031 **COMPLETE**; US-035 **COMPLETE**; US-032 recommended for AI field completeness

## Summary

Close the persistence gap: normalize `RuleFinding` + `AiFinding` into `ReportFinding`, persist to `findings` table per ADR-013, sort by severity, extend report-builder payload. Wire `ReportGenerationStage` to batch-insert findings after report creation.

**Current vs target:**

| Component | Current | Target |
|-----------|---------|--------|
| `ctx.ruleFindings` / `ctx.aiFindings` | Pipeline memory only | Persisted to DB |
| `findings` table | Schema only | TypeORM entity + repository |
| `buildReport()` | Empty arrays | Populated findings + derived summaries |
| Report API | No findings | Foundation for US-038 |

---

## Technical Context

**Packages**: `@ux-validator/report-builder` (normalization + payload), `apps/api` (entity + repository), `apps/worker` (stage wiring)

**Dependencies**: `@ux-validator/rule-engine`, `@ux-validator/ai-review`, `@ux-validator/scoring` (types only)

**Scale/Scope**: ~15–20 new/modified files

---

## Project Structure (PROPOSED)

```text
packages/report-builder/src/
├── index.ts
├── types/
│   └── report-finding.types.ts       # ReportFinding normalized type
├── normalize/
│   ├── normalize-rule-finding.ts
│   ├── normalize-ai-finding.ts
│   ├── merge-findings.ts
│   └── severity.ts                   # info→informational, sort
├── build-report.ts                   # Accept findings input
└── derive-summaries.ts             # improvementAreas from findings

packages/report-builder/test/
├── normalize-rule-finding.spec.ts
├── normalize-ai-finding.spec.ts
├── merge-findings.spec.ts
└── severity-sort.spec.ts

apps/api/src/infrastructure/database/
├── entities/
│   └── finding.entity.ts             # NEW
└── repositories/
    ├── finding.repository.ts         # NEW — createMany, findByReportId
    └── report.repository.ts          # Orchestrate findings persist

apps/worker/src/
├── pipeline/stages/report-generation.stage.ts  # Pass findings to buildReport
└── services/report-persister.ts                # Delegate to FindingRepository

packages/shared-types/src/
└── report.ts                         # ReportFinding + API response types

docs/architecture/
└── findings-integration.md           # NEW
```

---

## Normalization Contract

### Rule finding → ReportFinding

```typescript
function normalizeRuleFinding(f: RuleFinding): ReportFinding {
  return {
    source: 'rule_engine',
    category: f.category,
    severity: mapSeverity(f.severity),  // info → informational
    title: f.title,
    description: f.description,
    reason: f.reason,
    recommendation: f.recommendation,
    impact: f.impact,
    affectedComponentRef: f.componentRef.nodeId,
    ruleId: f.ruleId,
  };
}
```

### AI finding → ReportFinding

```typescript
function normalizeAiFinding(f: AiFinding): ReportFinding {
  return {
    source: 'ai_review',
    category: f.dimension ?? f.category,
    severity: mapSeverity(f.severity),
    title: f.title,
    description: f.description,
    reason: f.reason!,           // US-032 required
    recommendation: f.recommendation!,
    impact: f.impact!,
    affectedComponentRef: f.nodeId ?? null,
    ruleId: null,
  };
}
```

### Severity mapping

```typescript
function mapSeverity(s: FindingSeverity | AiFindingSeverity): ReportSeverity {
  return s === 'info' ? 'informational' : s;
}
```

---

## Persistence Flow

```text
ReportGenerationStage:
  1. mergeFindings(ctx.ruleFindings, ctx.aiFindings)
  2. sortFindingsBySeverity(merged)
  3. buildReport({ jobId, scores, findings: sorted })
  4. reportPersister.createFromPayload(jobId, userId, payload)
     → INSERT reports
     → INSERT report_scores (US-033)
     → INSERT findings batch (US-034)
  5. ctx.reportId = report.id
```

### Finding entity (maps to schema)

```typescript
@Entity('findings')
export class Finding {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('uuid') reportId: string;
  @Column({ length: 32 }) source: 'rule_engine' | 'ai_review';
  @Column({ length: 64 }) category: string;
  @Column({ length: 32 }) severity: string;
  @Column({ length: 255 }) title: string;
  @Column('text') description: string;
  @Column('text') reason: string;
  @Column('text') recommendation: string;
  @Column('text') impact: string;
  @Column({ length: 255, nullable: true }) affectedComponentRef: string | null;
  @Column({ length: 128, nullable: true }) ruleId: string | null;
}
```

### Batch insert (GR-052)

```typescript
async createMany(reportId: string, findings: ReportFinding[]): Promise<void> {
  const entities = findings.map(f => this.repo.create({ reportId, ...f }));
  await this.repo.insert(entities);  // single INSERT
}
```

---

## Query / Sort for API Foundation

```typescript
async findByReportId(
  reportId: string,
  options?: { severities?: ReportSeverity[] }
): Promise<Finding[]> {
  const qb = this.repo.createQueryBuilder('f')
    .where('f.report_id = :reportId', { reportId })
    .orderBy(`CASE f.severity
      WHEN 'critical' THEN 5 WHEN 'high' THEN 4 WHEN 'medium' THEN 3
      WHEN 'low' THEN 2 WHEN 'informational' THEN 1 END`, 'DESC');
  if (options?.severities?.length) {
    qb.andWhere('f.severity IN (:...severities)', { severities: options.severities });
  }
  return qb.getMany();
}
```

---

## Report Payload Extension

```typescript
interface ReportPayload {
  // existing fields...
  findings: ReportFinding[];
  findingCount: number;
  findingsBySeverity: Record<ReportSeverity, number>;  // PROPOSED summary
}
```

Derive `improvementAreas` from findings with severity `critical` or `high`.

---

## Worker Changes

```typescript
// report-generation.stage.ts
const findings = mergeFindings(ctx.ruleFindings ?? [], ctx.aiFindings ?? []);
const sorted = sortFindingsBySeverity(findings);

const payload = buildReport({
  jobId: ctx.jobId,
  scores: ctx.scores,
  classifiedComponentCount: classifiedCount,
  findings: sorted,
});

const report = await this.reportPersister.createFromPayload(
  ctx.jobId, ctx.userId, payload, sorted  // pass findings for DB insert
);
```

---

## Testing Strategy

```bash
npm run test -w @ux-validator/report-builder
npm run test -w @ux-validator/worker -- --testPathPattern=report-generation
npm run test -w @ux-validator/api -- --testPathPattern=finding
```

| Test | Assert |
|------|--------|
| `normalize-rule-finding.spec.ts` | All fields mapped; componentRef → affectedComponentRef |
| `normalize-ai-finding.spec.ts` | nodeId mapping; info → informational |
| `merge-findings.spec.ts` | Both sources; no duplicate after US-031 dedup |
| `severity-sort.spec.ts` | critical first |
| Pipeline integration | N rows in findings table |

---

## Risks

| Risk | Mitigation |
|------|------------|
| AI incomplete fields (pre-US-032) | Normalizer throws or skips with log; depend on US-032 |
| Large finding batches | `insert()` batch; index on report_id |
| Transaction partial failure | Wrap report + scores + findings in transaction |
| Coordinate with US-033 | Shared ReportRepository changes — implement together or feature flag |
| Severity enum mismatch | Central `mapSeverity()` |

---

## Documentation

Create `docs/architecture/findings-integration.md`:

- `ReportFinding` contract
- Normalization from rule/AI types
- Persistence flow
- Severity sort and filter
- API foundation for US-038

Update `validation-pipeline-integration.md` — findings persisted.

---

## Implementation Order

1. `ReportFinding` types + normalizers + sort (report-builder)
2. `Finding` entity + migration + repository
3. Extend `buildReport()` + derive summaries
4. Wire `ReportGenerationStage` + persister
5. Integration tests
6. Shared types for API response (foundation)

**Recommended sequence**: US-032 → US-034 normalization → US-033/US-034 persistence (can share migration PR)

**Estimated effort**: Medium — 3–5 days
