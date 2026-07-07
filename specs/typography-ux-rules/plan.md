# Implementation Plan: Validate Typography UX Rules

**Branch**: `019-validate-typography-ux-rules` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/typography-ux-rules/spec.md`

**Prerequisites**: US-011 **COMPLETE** — `TypographyDataset` in `@ux-validator/design-extractor`; US-035 **COMPLETE** — worker pipeline with stub `rule_validation` stage; US-016–US-018 **COMPLETE** — classification available but **not required** for typography rules

## Summary

Replace the **`@ux-validator/rule-engine` stub** with the **first real rule-engine slice**: deterministic typography UX validators covering all five BRD §7.5 areas (font hierarchy, consistency, minimum font size, line height, font usage). Deliver `runTypographyRules(input)` as the category validator, extend `runRuleValidation()` orchestrator to delegate typography only (other categories remain empty until US-020+), load thresholds from **versioned JSON config** (A-07 MVP; DB deferred), wire worker `RuleValidationStage` to pass `ctx.extraction.typography` + hierarchy, and produce **ADR-013 normalized findings** with `category: 'Typography'`.

**US-019 vs upstream / downstream boundary:**

| Story | Scope | US-019 action |
|-------|-------|---------------|
| US-011 | Typography extraction | **Depends on** — `TypographyDataset`, `TypographyEntry` |
| US-010 | Hierarchy extraction | **Optional input** — role inference for heading/body detection |
| US-016–US-018 | Component classification | **Not required** — epic sequencing only |
| US-019 | Typography UX rules | **Net-new work** — typography validators + orchestrator + worker wire |
| US-020+ | Other rule categories | **Sibling** — orchestrator returns empty for unimplemented categories |
| US-035 | Async worker | **Integration** — replace stub in `rule_validation` stage |
| US-033 | Scoring | **Downstream** — consumes findings; no changes in US-019 |
| US-038 | Report UI | **Out of scope** |

**Technical approach (Option A — confirmed in spec):**

- **Extend `packages/rule-engine`:** Add typography module with five rule validators + shared utilities; JSON config at `src/rule-sets/typography/v1.json`.
- **Primary APIs:** `runTypographyRules(input)` → `TypographyRuleResult`; `runRuleValidation(input)` → delegates typography, merges findings.
- **Validation pipeline:** (1) validate input + subtree scope → (2) load rule config → (3) infer text roles (size/weight clustering + naming heuristics) → (4) run five validators → (5) dedupe findings by `nodeId`+`ruleId` → (6) attach metadata.
- **Worker change:** `RuleValidationStage` maps `ctx.extraction` to extended `RuleValidationInput`.
- **Integration doc:** **Create** `docs/architecture/rule-engine-integration.md`; **update** `validation-pipeline-integration.md` and `design-extraction-integration.md` cross-links.
- **No DB migrations** — findings in-memory through pipeline; `rule_sets` table deferred.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED** (`package.json` engines, monorepo pattern)

**Primary Dependencies**: `@ux-validator/design-extractor` (`TypographyDataset`, `DesignHierarchy`) — **CONFIRMED**; `@ux-validator/rule-engine` (existing stub package) — **CONFIRMED**

**Storage**: None — in-memory findings; JSON rule config in package — **CONFIRMED** (A-02)

**Testing**: Jest unit tests with labeled fixtures — **CONFIRMED** (GR-040)

**Target Platform**: Node.js domain package + worker stage touch — **CONFIRMED**

**Project Type**: Monorepo — extend `packages/rule-engine`; touch `apps/worker` stage only — **CONFIRMED**

**Performance Goals**: Typography rules &lt; 2 seconds per frame subtree — **ASSUMPTION** (NFR-001; supports 30s pipeline budget)

**Constraints**: Deterministic rules only (no AI); no `apps/api` or `apps/web` changes; no circular deps (GR-004); scope limited to frame subtree (`TypographyDataset.rootNodeId`)

**Scale/Scope**: ~25–30 new source files in `rule-engine`; 1 worker stage update; 1 new architecture doc; zero DB migrations

---

## Constitution Check

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic in domain package | GR-001 | **Pass** (planned) | Rules in `rule-engine` | No UI |
| Single responsibility | GR-002 | **Pass** (planned) | Rule engine owns findings only; no extraction | FR-033 |
| Reuse before creation | GR-003 | **Pass** (planned) | Import typography types; no duplicate model | FR-020 |
| No circular deps | GR-004 | **Pass** (planned) | `rule-engine` → `design-extractor` one-way | CF-011 |
| Meaningful errors | GR-012 | **Pass** (planned) | Structured `RuleValidationError` | FR-013 |
| Unit tests | GR-040 | **Pass** (planned) | Fixture unit tests ≥80% coverage | FR-022, SC-006 |
| Integration tests | GR-041 | **Pass** (planned) | Worker stage integration test | FR-024 |
| No secrets in output | GR-032 | **Pass** (planned) | No token handling | NFR-002 |
| Anti-hallucination | GR-093 | **Pass** | Stub state explicit; dependencies verified | CF-004–CF-006 |
| Evidence traceability | GR-094 | **Pass** | Requirement coverage matrix | — |
| Documentation on behavior change | GR-073 | **Pass** (planned) | New integration doc + cross-links | FR-025, FR-026 |

**Post-design re-check:** No violations. GR-010–GR-014, GR-020–GR-021 not applicable (no HTTP/UI). GR-042 E2E deferred — pipeline integration test sufficient.

---

## Project Structure

### Documentation (this feature)

```text
specs/typography-ux-rules/
├── spec.md
├── plan.md              # This file
├── tasks.md             # Phase 2 — task generator output
└── validation-report.md # Phase 3 — test validation agent output
```

### Source Code — extend rule-engine (PROPOSED)

```text
packages/rule-engine/
├── package.json                          # UPDATE — add design-extractor dependency
├── jest.config.js                        # NEW or UPDATE — coverage on validators/
├── src/
│   ├── index.ts                          # UPDATE — exports + runRuleValidation orchestrator
│   ├── types/
│   │   ├── rule-finding.types.ts         # NEW — ADR-013 RuleFinding, severity enum
│   │   ├── rule-validation.types.ts      # UPDATE — extended input/result union
│   │   ├── typography-rule.types.ts      # NEW — TypographyRuleInput, config types
│   │   └── rule-error.codes.ts           # NEW — RULE_TYPOGRAPHY_MISSING, etc.
│   ├── rule-sets/
│   │   └── typography/
│   │       └── v1.json                   # NEW — versioned thresholds (A-07)
│   ├── config/
│   │   └── load-typography-config.ts     # NEW — load + validate JSON config
│   ├── utils/
│   │   ├── role-inference.ts             # NEW — heading/body/caption clustering
│   │   ├── naming-heuristics.ts          # NEW — node name role signals
│   │   └── finding-factory.ts            # NEW — build normalized RuleFinding
│   ├── validators/
│   │   └── typography/
│   │       ├── typography.validator.ts   # NEW — runTypographyRules orchestrator
│   │       ├── hierarchy.rule.ts         # NEW — font hierarchy
│   │       ├── consistency.rule.ts       # NEW — font consistency
│   │       ├── min-font-size.rule.ts     # NEW — minimum font size
│   │       ├── line-height.rule.ts       # NEW — line height
│   │       └── font-usage.rule.ts        # NEW — display font on body
│   └── orchestrator/
│       └── run-rule-validation.ts          # NEW — plugin registry (typography only)
├── test/
│   ├── fixtures/
│   │   ├── labeled/
│   │   │   ├── hierarchy-violation.manifest.json
│   │   │   ├── consistency-violation.manifest.json
│   │   │   ├── min-size-violation.manifest.json
│   │   │   ├── line-height-violation.manifest.json
│   │   │   ├── font-usage-violation.manifest.json
│   │   │   └── clean-typography.manifest.json
│   │   ├── hierarchy-flat-sizes.json
│   │   ├── body-too-small.json
│   │   ├── inconsistent-label-fonts.json
│   │   ├── tight-line-height.json
│   │   ├── display-font-body.json
│   │   ├── clean-typography-scale.json
│   │   └── empty-typography.json
│   ├── typography.validator.spec.ts
│   ├── hierarchy.rule.spec.ts
│   ├── consistency.rule.spec.ts
│   ├── min-font-size.rule.spec.ts
│   ├── line-height.rule.spec.ts
│   ├── font-usage.rule.spec.ts
│   ├── run-rule-validation.spec.ts
│   └── role-inference.spec.ts
```

### Worker touch (CONFIRMED path)

```text
apps/worker/src/pipeline/stages/rule-validation.stage.ts   # UPDATE — pass typography + hierarchy
apps/worker/test/rule-validation.stage.spec.ts             # NEW or UPDATE — integration test
```

### Architecture docs

```text
docs/architecture/rule-engine-integration.md               # NEW
docs/architecture/validation-pipeline-integration.md       # UPDATE — rule_validation no longer stub for typography
docs/architecture/design-extraction-integration.md         # UPDATE — US-019 consumer cross-link
```

---

## Data Model

### RuleFinding (extends stub — ADR-013)

```typescript
type FindingSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

interface ComponentRef {
  nodeId: string;
  name?: string;
}

interface RuleFinding {
  id: string;                    // stable UUID or deterministic hash
  source: 'rule_engine';
  category: 'Typography';        // literal for US-019
  severity: FindingSeverity;
  title: string;
  description: string;
  reason: string;
  recommendation: string;
  impact: string;
  ruleId: string;                // e.g. 'typography.hierarchy.flat_scale'
  ruleSetVersion: string;        // e.g. 'typography/v1'
  componentRef: ComponentRef;
}
```

### TypographyRuleConfig (v1 defaults — resolves OQ-02)

| Field | Default | Rationale |
|-------|---------|-----------|
| `minimumBodyFontSizePx` | 12 | WCAG-adjacent body minimum; PROPOSED |
| `minimumCaptionFontSizePx` | 10 | Captions may be smaller |
| `minimumLineHeightRatio` | 1.5 | Readability best practice |
| `maxFontFamiliesPerRoleGroup` | 1 | Consistency — one family per role cluster |
| `hierarchyMinSizeSteps` | 2 | Minimum px difference between heading levels |
| `displayFontFamilies` | `["Pacifico", "Lobster", "Brush Script MT"]` | Heuristic list — configurable |

### RuleValidationInput (extended)

```typescript
interface RuleValidationInput {
  jobId: string;
  typography: TypographyDataset;
  hierarchy?: DesignHierarchy;
  classifiedComponentCount?: number;  // retained; unused by US-019
}
```

---

## Technical Approach

### 1. Role inference (OQ-01 resolution)

**Combine naming heuristics + size/weight clustering:**

1. **Naming pass:** If `TypographyEntry.name` matches `/heading|title|h[1-6]|subtitle|caption|label|body/i` → assign role with high confidence.
2. **Clustering pass:** Group entries by `fontSize` descending; top cluster → `heading`, middle → `body`, smallest → `caption` when ≥3 distinct sizes exist.
3. **Weight pass:** Within same `fontSize`, higher `fontWeight` → heading signal.

Output: `Map<nodeId, InferredRole>` used by all five validators.

### 2. Validator rules

| Rule ID | Validator | Violation condition |
|---------|-----------|---------------------|
| `typography.hierarchy.flat_scale` | `hierarchy.rule.ts` | ≥2 inferred heading/body roles share same `fontSize` |
| `typography.hierarchy.inverted_weight` | `hierarchy.rule.ts` | Body weight ≥ heading weight at same or larger size |
| `typography.consistency.mixed_families` | `consistency.rule.ts` | Same inferred role group has &gt;1 `fontFamily` |
| `typography.min_size.body_below_threshold` | `min-font-size.rule.ts` | Body role `fontSize` &lt; `minimumBodyFontSizePx` |
| `typography.line_height.below_minimum` | `line-height.rule.ts` | `lineHeight` ratio &lt; `minimumLineHeightRatio` for body |
| `typography.font_usage.display_on_body` | `font-usage.rule.ts` | Body role uses `displayFontFamilies` entry OR `characters.length` &gt; 80 with display font |

### 3. Orchestrator plugin pattern (ADR-005)

```typescript
// orchestrator/run-rule-validation.ts
const CATEGORY_VALIDATORS = [
  { category: 'Typography', run: runTypographyRules },
  // US-020+: { category: 'Colors', run: runColorRules },
];

export function runRuleValidation(input: RuleValidationInput): RuleValidationResult {
  validateTypographyPresent(input);
  const typographyResult = runTypographyRules({ typography: input.typography, hierarchy: input.hierarchy });
  if (!typographyResult.success) return typographyResult;
  return { success: true, findings: typographyResult.findings, ruleSetVersion: typographyResult.ruleSetVersion };
}
```

### 4. Worker integration

```typescript
// rule-validation.stage.ts (conceptual)
const result = runRuleValidation({
  jobId: ctx.jobId,
  typography: ctx.extraction!.typography,
  hierarchy: ctx.extraction!.hierarchy,
  classifiedComponentCount: ctx.classification?.dataset.interactive.classifiedComponents.length ?? 0,
});
if (!result.success) return { ok: false, errorCode: 'RULE_VALIDATION_FAILED', message: result.error.message };
ctx.ruleFindings = result.findings;  // PROPOSED — store findings on context for downstream stages
ctx.ruleFindingCount = result.findings.length;
```

**Note:** Verify whether `PipelineContext` already has `ruleFindings` field — if not, add minimal field for AI/scoring handoff (in-memory only).

### 5. Empty dataset posture

`TypographyDataset.entries.length === 0` → `{ success: true, findings: [] }` immediately — no validator invocation.

---

## Components

| # | Component | Type | Path |
|---|-----------|------|------|
| 1 | Rule finding types | Types | `packages/rule-engine/src/types/rule-finding.types.ts` |
| 2 | Typography rule types | Types | `packages/rule-engine/src/types/typography-rule.types.ts` |
| 3 | Rule error codes | Types | `packages/rule-engine/src/types/rule-error.codes.ts` |
| 4 | Typography config v1 | Config | `packages/rule-engine/src/rule-sets/typography/v1.json` |
| 5 | Config loader | Util | `packages/rule-engine/src/config/load-typography-config.ts` |
| 6 | Role inference | Util | `packages/rule-engine/src/utils/role-inference.ts` |
| 7 | Finding factory | Util | `packages/rule-engine/src/utils/finding-factory.ts` |
| 8 | Typography orchestrator | Validator | `packages/rule-engine/src/validators/typography/typography.validator.ts` |
| 9 | Hierarchy rule | Validator | `packages/rule-engine/src/validators/typography/hierarchy.rule.ts` |
| 10 | Consistency rule | Validator | `packages/rule-engine/src/validators/typography/consistency.rule.ts` |
| 11 | Min font size rule | Validator | `packages/rule-engine/src/validators/typography/min-font-size.rule.ts` |
| 12 | Line height rule | Validator | `packages/rule-engine/src/validators/typography/line-height.rule.ts` |
| 13 | Font usage rule | Validator | `packages/rule-engine/src/validators/typography/font-usage.rule.ts` |
| 14 | Rule validation orchestrator | Orchestrator | `packages/rule-engine/src/orchestrator/run-rule-validation.ts` |
| 15 | Public exports | Index | `packages/rule-engine/src/index.ts` |
| 16 | Worker stage update | Integration | `apps/worker/src/pipeline/stages/rule-validation.stage.ts` |
| 17 | Rule engine integration doc | Doc | `docs/architecture/rule-engine-integration.md` |
| 18 | Pipeline doc update | Doc | `docs/architecture/validation-pipeline-integration.md` |
| 19 | Labeled fixtures | Test data | `packages/rule-engine/test/fixtures/labeled/*.manifest.json` |

---

## Requirement Coverage Matrix

| Requirement | Plan section | Tasks (planned) |
|-------------|--------------|-----------------|
| FR-001 | Primary APIs | T008, T020 |
| FR-002 | Validator rules §2 | T021–T022 |
| FR-003 | Validator rules §2 | T023–T024 |
| FR-004 | Validator rules §2 | T025–T026 |
| FR-005 | Validator rules §2 | T027–T028 |
| FR-006 | Validator rules §2 | T029–T030 |
| FR-007–FR-010 | Data model, finding factory | T005–T007, T012 |
| FR-011–FR-015 | Orchestrator §3 | T031–T035 |
| FR-016–FR-018 | Worker §4 | T040–T043 |
| FR-019–FR-021 | Types, boundaries | T001–T004 |
| FR-022–FR-024 | Testing strategy | T044–T052 |
| FR-025–FR-026 | Architecture docs | T053–T055 |
| FR-027–FR-033 | Out of scope | — |
| NFR-001–NFR-005 | Performance, reliability | T052 |
| SC-001–SC-007 | Labeled fixtures + coverage | T044–T052 |

---

## Testing Strategy

| Layer | Scope | Evidence |
|-------|-------|----------|
| Unit — role inference | Clustering + naming heuristics | `role-inference.spec.ts` |
| Unit — per-rule validators | Each BRD §7.5 area | `*.rule.spec.ts` (5 files) |
| Unit — typography orchestrator | Full validator pipeline | `typography.validator.spec.ts` |
| Unit — runRuleValidation | Stub replacement | `run-rule-validation.spec.ts` |
| Integration — worker stage | ctx.extraction → findings | `rule-validation.stage.spec.ts` |
| Labeled fixtures | SC-001–SC-003 gates | `labeled/*.manifest.json` |
| Coverage | ≥80% on validators + utils | jest `collectCoverageFrom` |

**Labeled fixture manifest pattern** (mirror component-classifier):

```json
{
  "fixture": "hierarchy-flat-sizes.json",
  "expectedFindings": [
    { "ruleId": "typography.hierarchy.flat_scale", "category": "Typography", "nodeIds": ["text-heading", "text-body"] }
  ]
}
```

---

## Security Considerations

- **NFR-002 / GR-033:** Finding factory and logs use `nodeId` and `name` only — never log `characters` field at info level.
- **No external input:** Rule config is package-bundled JSON — no injection surface from user input.
- **GR-032:** No secrets in rule engine package.

---

## Performance Considerations

- **O(n)** per validator pass over `entries` — five passes ≈ O(5n); acceptable for n &lt; 500.
- **Early exit:** Empty dataset returns immediately.
- **No async I/O:** Config loaded synchronously at module init or first call (cached).

---

## Risks

| ID | Risk | Likelihood | Impact | Mitigation |
|----|------|------------|--------|------------|
| R-01 | Role inference false positives on unconventional naming | Medium | Medium | Naming heuristics + clustering; labeled fixtures tune thresholds |
| R-02 | `PipelineContext` lacks `ruleFindings` field for downstream | Medium | Low | Add minimal field in worker types; findings count already exists |
| R-03 | Stub `RuleFinding` shape breaking change | Low | Medium | Extend types in place; worker only uses count today |
| R-04 | Line height unit normalization edge cases | Medium | Low | Reuse US-011 `NormalizedLineHeight`; skip entries without lineHeight |
| R-05 | Over-engineering plugin registry before US-020 | Low | Low | Simple array registry; document extension point only |
| R-06 | Default thresholds (12px, 1.5 ratio) too strict/loose | Medium | Low | JSON config — tune without code change; document in integration doc |

---

## Open Questions — Resolutions

| ID | Question | Resolution |
|----|----------|------------|
| OQ-01 | Hierarchy role inference approach | **Resolved:** naming heuristics + size/weight clustering (§ Technical Approach 1) |
| OQ-02 | Default threshold values | **Resolved:** 12px body min, 1.5 line height ratio — `v1.json` |
| OQ-03 | Incomplete entries handling | **Resolved:** silent skip for MVP; debug log only |

---

## Planning Assumptions

- **PA-001**: `packages/rule-engine` package exists with stub — extend in place, no new package.
- **PA-002**: `ctx.extraction` is always populated when `rule_validation` stage runs (prior stages succeed).
- **PA-003**: Worker `PipelineContext` can be extended with `ruleFindings?: RuleFinding[]` if not present.
- **PA-004**: Scoring and AI stages continue to work with `ruleFindingCount` alone until US-033/US-031 consume full findings.
- **PA-005**: `design-extractor` is already a transitive dependency of worker — adding explicit `rule-engine` → `design-extractor` dep is safe.
- **PA-006**: Jest config may need creation if `rule-engine` has no tests today.

---

## Implementation Phases

| Phase | Goal | User stories | Priority |
|-------|------|--------------|----------|
| 1 | Types, config, package deps | US4, US8 | P1 |
| 2 | Role inference + finding factory | US1, US2 | P1 |
| 3 | Five typography validators | US1, US2 | P1 |
| 4 | Typography orchestrator + runTypographyRules | US1–US3 | P1 |
| 5 | runRuleValidation orchestrator (stub replacement) | US5 | P1 |
| 6 | Worker stage wiring | US6 | P1 |
| 7 | Labeled fixtures + coverage gate | US1–US3, US7 | P1–P2 |
| 8 | Architecture docs + cross-links | — | P2 |

---

## Evidence

| Claim | Evidence |
|-------|----------|
| Rule engine stub | `packages/rule-engine/src/index.ts` — returns empty findings |
| Worker stub input | `apps/worker/src/pipeline/stages/rule-validation.stage.ts` — only `jobId` + `classifiedComponentCount` |
| Typography types exist | `packages/design-extractor/src/types/typography.types.ts` |
| US-011 complete | design-typography-extraction specs + 101+ tests per PM mandate |
| Pipeline stage table | `docs/architecture/validation-pipeline-integration.md` |
| ADR-005 plugin pattern | `docs/architecture/architecture-decisions.md` |
| Module boundary | `docs/architecture/implementation-guidelines.md` |
