# Implementation Plan: Monitor Validation Job Progress

**Branch**: `036-validation-job-progress` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/validation-job-progress/spec.md`

## Summary

Deliver **web progress UI and polling UX** for US-036. The poll API and worker pipeline from US-035 are **CONFIRMED COMPLETE** — this feature implements the missing web layer: typed `getValidationJob`, TanStack Query polling, job progress page components, dashboard navigation after submit, and accessible progress/failure/completed states.

**US-036 vs boundary:**

| Story | Scope | US-036 action |
|-------|-------|---------------|
| US-035 | Poll API, worker stages | **Reuse** — no API changes |
| US-008 | Job creation | **Extend** — navigate to job page |
| US-038 | Report UI | **Link only** — `/reports/{reportId}` |
| US-044 | Error catalog, logging | **Consume** — display API `error.message` |
| US-042 | Ephemeral storage | **Out of scope** |

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED**

**Primary Dependencies**: Next.js App Router (`apps/web`), TanStack Query, Axios — **CONFIRMED**; existing shadcn/ui components — **CONFIRMED**

**Storage**: None — client polls API only

**Testing**: Vitest unit tests (`apps/web/tests/unit/`); Playwright E2E (`apps/web/tests/e2e/`) — **CONFIRMED** patterns

**Target Platform**: `apps/web` only — **CONFIRMED**

**Performance Goals**: Poll every 2s while active; stop on terminal state (GR-050, GR-051)

**Constraints**: No business logic in page components (GR-001); reuse `PageHeader`, `ProtectedPlaceholder` patterns

**Scale/Scope**: ~8–12 new/modified web files; no API/worker changes

---

## Constitution Check

| Gate | Rule ID | Status | Evidence |
|------|---------|--------|----------|
| Business logic not in UI | GR-001 | **Pass** (planned) | Service + hook + presentational components |
| Reuse before creation | GR-003 | **Pass** (planned) | Extend `useValidationJob`, shared types |
| Loading states | GR-011 | **Pass** (planned) | Queued/running/progress bar |
| Error states | GR-012 | **Pass** (planned) | Failed job panel |
| Responsive design | GR-010 | **Pass** (planned) | Tailwind responsive layout |
| Accessibility | GR-014 | **Pass** (planned) | progressbar ARIA, live region |
| E2E critical journey | GR-042 | **Pass** (planned) | Submit → progress → completed link |
| Anti-hallucination | GR-093 | **Pass** | Codebase fit table in spec |
| Evidence traceability | GR-094 | **Pass** | FR coverage matrix below |

**Post-design re-check:** No constitution violations.

---

## Project Structure

### Documentation (this feature)

```text
specs/validation-job-progress/
├── spec.md
├── plan.md
├── tasks.md
└── validation-report.md
```

### Source Code (repository root)

```text
apps/web/
├── app/(protected)/validations/[jobId]/page.tsx    # MODIFY — wire progress UI
├── components/
│   ├── dashboard/DashboardHome.tsx                 # MODIFY — navigate on success
│   └── validations/
│       ├── ValidationJobProgress.tsx               # NEW — main progress panel
│       ├── ValidationStageStepper.tsx              # NEW — stage stepper
│       └── ValidationJobStatusBadge.tsx            # NEW — status badge
├── hooks/useValidationJob.ts                       # MODIFY — polling + types
├── lib/
│   ├── validation-stage-labels.ts                  # NEW — stage → label map
│   └── validation-job-messages.ts                  # NEW — optional error hints
├── services/validation.service.ts                  # MODIFY — return ValidationJobDetail
└── tests/
    ├── unit/validation-job-progress.test.tsx       # NEW
    └── e2e/validation-job-progress.spec.ts       # NEW
```

**Structure Decision**: Web-only feature in `apps/web` following existing dashboard/validation patterns. No API or worker modifications.

---

## Requirement Coverage Matrix

| FR | Component / File | Test |
|----|------------------|------|
| FR-001 | `validation.service.ts` | unit service test |
| FR-004–FR-006 | `useValidationJob.ts` | unit hook test |
| FR-007–FR-012 | `ValidationJobProgress.tsx`, page | unit + E2E |
| FR-013–FR-014 | `DashboardHome.tsx` | E2E figma-url-submit extension |
| FR-015–FR-017 | Progress components | axe in unit/E2E |

---

## Polling Strategy

```text
User lands on /validations/{jobId}
        │
        ▼
useValidationJob(jobId)
  queryFn: getValidationJob
  refetchInterval: (data) =>
    data?.status === 'queued' || data?.status === 'running' ? 2000 : false
        │
        ▼
Render ValidationJobProgress
  queued  → spinner + "Waiting to start"
  running → stepper + progress bar (stage, percentComplete)
  completed → success + Link to /reports/{reportId}
  failed → alert + error.message (+ optional code hint)
```

**CONFIRMED API mapping** (`validation.service.ts` `mapJobToDetail`):

| `status` | Poll fields used |
|----------|------------------|
| `queued` | `jobId`, `status` only |
| `running` | `progress.stage`, `progress.percentComplete`, `startedAt` |
| `completed` | `reportId`, `completedAt` |
| `failed` | `error.code`, `error.message`, `completedAt` |

---

## Stage Label Mapping (PROPOSED)

| `progress.stage` | User-facing label |
|------------------|-------------------|
| `url_validation` | Validating URL |
| `figma_fetch` | Fetching design from Figma |
| `design_extraction` | Extracting design attributes |
| `component_classification` | Classifying UI components |
| `rule_validation` | Running UX rules |
| `ai_review` | AI-powered review |
| `scoring` | Calculating scores |
| `report_generation` | Generating report |

---

## Dashboard Navigation Flow

**PROPOSED (OQ-036-01 default)**: After `createValidation.mutateAsync` succeeds, `router.push(`/validations/${result.jobId}`)` replacing inline-only success message. Optional brief toast acceptable.

---

## Testing Strategy

| Layer | Scope | Governance |
|-------|-------|------------|
| Unit | `getValidationJob` unwrap; hook refetchInterval logic; stage labels; progress component states | GR-040 |
| Integration | Mock API poll sequence queued → running → completed | GR-041 |
| E2E | Dashboard submit → job page → see progress → completed link (mock API or test worker) | GR-042 |

---

## Risks & Mitigations

| Risk | Severity | Mitigation |
|------|----------|------------|
| Poll load at scale | Low | 2s interval; stop on terminal; single job per page |
| US-038 stub disappoints users | Low | Copy: "Report ready — view report (preview)" |
| Error messages too technical | Medium | US-044 catalog; US-036 shows API message minimum |
| Stale running jobs | Low | Document OQ-035-02; show last stage |

---

## Assumptions

- Poll API integration tests in `apps/api/test/integration/validation-get.integration.spec.ts` remain passing — **CONFIRMED**
- `NEXT_PUBLIC_API_URL` configured — **CONFIRMED** (`.env.example`)

## Out of Scope (Plan)

- API/worker changes
- US-038 report content
- US-044 secure logging implementation
