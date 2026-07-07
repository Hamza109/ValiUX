# Implementation Guidelines — AI UX Validator Platform (Phase 1)

**Version:** 1.0  
**Date:** July 3, 2026  
**Status:** Proposed  
**Evidence:** `docs/ux-validator-brd.md`, `.specify/memory/constitution.md`, `docs/architecture/*`

> **PROPOSED** folder structure and conventions. The BRD does not specify repository layout.

---

## Evidence Classification

| Label | Meaning |
|-------|---------|
| **CONFIRMED** | Mandated by BRD or constitution |
| **PROPOSED** | Recommended implementation approach |
| **NOT EVIDENCED** | Requires stakeholder input |

---

## Repository Structure (PROPOSED — Monorepo)

```
ux-validator/
├── apps/
│   ├── web/                    # Next.js frontend
│   └── api/                    # NestJS backend + worker entrypoints
├── packages/
│   ├── shared-types/           # DTOs, enums shared across apps
│   ├── figma-connector/        # Figma adapter (BRD §12)
│   ├── design-extractor/       # BRD §7.3
│   ├── component-classifier/   # BRD §7.4
│   ├── rule-engine/            # Modular validators (BRD §7.5, §9)
│   ├── ai-review/              # AI orchestration (BRD §7.6, §10)
│   ├── scoring/                # Scoring engine (BRD §7.7)
│   └── report-builder/         # Report assembly (BRD §7.9)
├── docs/
│   ├── architecture/           # This documentation set
│   └── ux-validator-brd.md
├── specs/                      # Spec Kit feature artifacts (GR-060–062)
├── infra/                      # Docker, K8s, Terraform (PROPOSED)
├── .github/workflows/          # CI/CD (GR-070–072)
└── package.json
```

---

## Frontend Structure (`apps/web/`) — PROPOSED

```
apps/web/
├── app/                        # Next.js App Router pages
│   ├── (auth)/login/
│   ├── (protected)/dashboard/
│   ├── (protected)/validations/[jobId]/
│   ├── (protected)/reports/[reportId]/
│   └── (protected)/settings/
├── components/
│   ├── ui/                     # shadcn primitives
│   ├── layout/
│   ├── auth/
│   ├── validation/
│   └── report/
├── hooks/                      # TanStack Query hooks (GR-001)
├── services/                   # API clients only — no UI logic (GR-001)
├── lib/
├── types/
└── tests/
```

### Frontend Layer Responsibilities

| Layer | Responsibility | Governance |
|-------|----------------|------------|
| `app/` pages | Routing, layout composition | GR-005 |
| `components/` | Presentational UI, local UI state | GR-001 — no business logic |
| `hooks/` | Data fetching, mutation orchestration | GR-001 |
| `services/` | HTTP calls to backend API | GR-001 |

**CONFIRMED UI requirements**

- Loading states for async operations (GR-011)
- Meaningful error messages (GR-012, BRD §7.2)
- Empty states with guidance (GR-013)
- Responsive layouts (GR-010)
- WCAG AA accessibility (GR-014)

---

## Backend Structure (`apps/api/`) — PROPOSED

```
apps/api/
├── src/
│   ├── main.ts                 # API bootstrap
│   ├── worker.ts               # Worker bootstrap
│   ├── modules/
│   │   ├── auth/
│   │   ├── figma/
│   │   ├── validation/
│   │   ├── report/
│   │   ├── export/
│   │   └── health/
│   ├── common/
│   │   ├── guards/
│   │   ├── filters/            # Exception mapping (GR-022)
│   │   ├── interceptors/       # Response envelope (GR-021)
│   │   ├── pipes/              # Input validation (GR-020)
│   │   └── decorators/
│   └── infrastructure/
│       ├── database/
│       ├── queue/
│       ├── storage/
│       ├── secrets/
│       └── logging/
└── test/
    ├── unit/
    ├── integration/
    └── e2e/
```

### Backend Layer Responsibilities

| Layer | Responsibility | Governance |
|-------|----------------|------------|
| Controllers | HTTP mapping, auth guards, DTO binding | GR-020, GR-030 |
| Use Cases / Services | Application orchestration | GR-001, GR-002 |
| Domain packages | Business rules, validators, scoring | GR-002, BRD §8 Maintainability |
| Infrastructure | DB, queue, external APIs, secrets | GR-032, GR-033 |
| Worker | Async pipeline execution | BRD §8 Performance |

**Dependency rule (PROPOSED):** `modules → domain packages → infrastructure abstractions`. No circular dependencies (GR-004).

---

## Domain Package Structure (Example: `packages/rule-engine/`) — PROPOSED

```
packages/rule-engine/
├── src/
│   ├── index.ts
│   ├── orchestrator/
│   ├── validators/
│   │   ├── typography.validator.ts
│   │   ├── layout.validator.ts
│   │   ├── color.validator.ts
│   │   ├── button.validator.ts
│   │   ├── form.validator.ts
│   │   ├── navigation.validator.ts
│   │   ├── accessibility.validator.ts
│   │   ├── spacing.validator.ts
│   │   ├── consistency.validator.ts
│   │   ├── content.validator.ts
│   │   └── heuristic.validator.ts
│   ├── types/
│   └── rules/                  # Versioned rule definitions
└── test/
```

Each validator maps to BRD §7.5 and §9 categories.

---

## Naming Conventions (PROPOSED)

| Artifact | Convention | Example |
|----------|------------|---------|
| Files (TS) | kebab-case | `figma-url.parser.ts` |
| Classes | PascalCase | `FigmaUrlParser` |
| Interfaces | PascalCase, no `I` prefix | `ValidationJob` |
| Enums | PascalCase type, SCREAMING_SNAKE values | `Severity.CRITICAL` |
| API routes | kebab-case, plural nouns | `/validations`, `/reports` |
| DB tables | snake_case, plural | `validation_jobs` |
| DB columns | snake_case | `figma_file_id` |
| ENV variables | SCREAMING_SNAKE | `FIGMA_API_BASE_URL` |
| React components | PascalCase | `ScoreOverview.tsx` |
| Hooks | camelCase with `use` prefix | `useValidationStatus` |

---

## Coding Standards (PROPOSED)

| Standard | Detail | Governance |
|----------|--------|------------|
| Language | TypeScript strict mode | — |
| Linting | ESLint + Prettier | GR-071 |
| API input validation | class-validator / Zod at boundary | GR-020 |
| Error handling | Global exception filter; no unhandled exceptions | GR-022 |
| Logging | Structured JSON; correlation ID per request | GR-033 |
| Secrets | Never in code or logs | GR-032, GR-033 |
| Tests | 80% coverage target for business logic | GR-040 |

---

## Module Boundaries

| Module | Owns | Must Not Own |
|--------|------|--------------|
| `figma-connector` | URL parsing, Figma API calls, connector adapter | UX rules, scoring |
| `design-extractor` | Normalized design model from Figma JSON | Classification logic |
| `component-classifier` | UI component type assignment | Rule validation |
| `rule-engine` | Deterministic UX rule findings | AI prompts |
| `ai-review` | AI findings, explanations, prioritization | Rule threshold definitions |
| `scoring` | Score calculation 0–100 | Report rendering |
| `report-builder` | Report aggregate structure | PDF rendering |
| `export` (API module) | PDF/JSON serialization | Validation pipeline |

**CONFIRMED:** Modular validators and independent AI updates (BRD §8 Maintainability).

---

## Validation Pipeline Stages (PROPOSED)

Align worker `current_stage` with BRD §14:

1. `url_validation`
2. `figma_fetch`
3. `design_extraction`
4. `component_classification`
5. `rule_validation`
6. `ai_review`
7. `scoring`
8. `report_generation`

---

## API Integration Pattern (PROPOSED)

1. Frontend calls service function in `services/`.
2. Service uses shared API client with auth interceptor.
3. Hook wraps TanStack Query `useQuery` / `useMutation`.
4. Component consumes hook; renders loading/error/empty/success states.

**CONFIRMED:** No API calls inside UI components with embedded business logic (GR-001).

---

## Figma Connector Guidelines

**CONFIRMED (BRD §7.2, §12):**

- Parse and validate Figma URLs; extract file ID and node ID.
- Handle authentication failures gracefully with meaningful messages.
- Abstract all Figma REST calls behind `FigmaConnector` interface.
- Implement retry with backoff for transient failures (BRD §8 Reliability).

**PROPOSED:**

```typescript
// Interface sketch — not implementation code for production
interface FigmaConnector {
  parseUrl(url: string): ParsedFigmaUrl;
  fetchNode(fileId: string, nodeId: string): Promise<FigmaNodePayload>;
  verifyConnection(): Promise<boolean>;
}
```

---

## AI Review Guidelines

**CONFIRMED (BRD §10, §12):**

- Ground prompts with extracted design data and rule-engine findings.
- Explain issues, recommend improvements, prioritize findings.
- Avoid unsupported assumptions when design intent is unclear.

**PROPOSED:**

- AI adapter interface separate from provider SDK.
- Store `source: ai_review` on findings for traceability.

---

## Scoring Guidelines

**CONFIRMED (BRD §7.7):**

- Six scores: Overall UX, Accessibility, Visual Design, Consistency, Content, Heuristic.
- Each score 0–100.

**PROPOSED:**

- Weighted aggregation from rule pass/fail rates and AI severity signals.
- Document weight configuration in `rule_sets` / scoring config (versioned).

**NOT EVIDENCED:** Exact scoring formula in BRD.

---

## Security Implementation

| Requirement | Implementation Guidance | Evidence |
|-------------|------------------------|----------|
| Secure authentication | Auth guard on all protected routes | BRD §7.1, GR-030 |
| RBAC | Role guard decorator; permissions matrix TBD | BRD §8, OQ-05 |
| Token management | Vault reference only in DB | BRD §8, GR-032 |
| No secrets in logs | Redact authorization headers | GR-033 |
| Encrypted communication | TLS everywhere | BRD §8 |
| Consent for Figma storage | `retention_policy` flag on snapshots | BRD §8, OQ-06 |

---

## Performance Implementation

| Target | Approach | Evidence |
|--------|----------|----------|
| Validation < 30s | Async worker; process selected frame only | BRD §8, §12 |
| Report load < 5s | Indexed DB queries; paginated findings; optional cache | BRD §8 |
| API < 500ms avg | Lightweight controllers; offload heavy work to worker | GR-051 |
| No N+1 queries | Batch load findings/scores | GR-052 |

---

## Testing Strategy (PROPOSED)

| Type | Scope | Governance |
|------|-------|------------|
| Unit | Validators, scoring, URL parser, classifier | GR-040 |
| Integration | API + DB + queue; Figma connector mocked | GR-041 |
| E2E | Login → paste URL → report → export JSON/PDF | GR-042 |
| Contract | OpenAPI response schemas | GR-023 |

**CONFIRMED critical journey (BRD §6):** Must have E2E coverage (GR-042).

---

## Environment Configuration (PROPOSED)

| Environment | Purpose |
|-------------|---------|
| `local` | Developer machines, Docker Compose |
| `dev` | Shared integration environment |
| `staging` | Pre-production validation |
| `production` | Live users |

**NOT EVIDENCED:** Environment count and naming in BRD.

---

## Feature Development Workflow

Per constitution and Spec Kit:

1. `spec.md` (GR-060)
2. `plan.md` (GR-061)
3. `tasks.md` (GR-062)
4. Implementation following this architecture
5. `validation-report.md` and `review-report.md` (GR-063, GR-092)

---

## Open Questions for Implementers

| ID | Topic | Action |
|----|-------|--------|
| OQ-01 | Auth provider | Implement auth adapter interface first |
| OQ-04 | Figma token model | Block settings UI finalization |
| OQ-05 | RBAC roles | Use minimal `user` role until defined |
| OQ-06 | Consent workflow | Default ephemeral retention only |
| OQ-07 | Frame selection | Add frame picker endpoint when UX defined |

---

## PlantUML Diagram Rendering

Component, deployment, and ER diagrams require **Graphviz** (`dot`). Sequence diagrams (e.g. `application-flow.puml`) render without it.

**Setup (macOS):**

```bash
brew install graphviz
```

Workspace settings in `.vscode/settings.json` point PlantUML to Homebrew Graphviz:

```json
{
  "plantuml.jarArgs": ["-DGRAPHVIZ_DOT=/opt/homebrew/bin/dot"]
}
```

If preview still fails, reload the Cursor window after installing Graphviz. Avoid hyphens in unquoted PlantUML node references (use aliases instead).

---

## Governance Traceability

- **GR-001:** Business logic in services/domain packages, not UI.
- **GR-004:** Enforced module dependency direction.
- **GR-093 / GR-094:** PROPOSED vs CONFIRMED labeled throughout.
- **GR-095:** Scoring formula and retention periods marked as assumptions.
