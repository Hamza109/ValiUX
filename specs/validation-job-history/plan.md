# Implementation Plan: View Past Validation Jobs

**Branch**: `037-validation-job-history` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

## Summary

Deliver **validation history web UI** for US-037. `GET /v1/validations` list API is **CONFIRMED COMPLETE** — extend response with optional `reportId` for completed jobs, then implement web list page, hook, and navigation to reports or job detail.

## Technical Context

**Language/Version**: TypeScript — Next.js App Router (`apps/web`) + NestJS API extension

**Primary Dependencies**: TanStack Query, Axios, shadcn/ui table/card components

**Storage**: None — reads existing `validation_jobs` + `reports`

**Testing**: Vitest unit tests; integration test for list `reportId` field

**Target Platform**: `apps/web` + minor `apps/api` change

**Performance**: Paginated list; default 20 items

## Constitution Check

| Gate   | Rule                    | Status                   |
| ------ | ----------------------- | ------------------------ |
| GR-001 | Logic in hooks/services | **Pass** (planned)       |
| GR-013 | Empty state             | **Pass** (planned)       |
| GR-010 | Responsive              | **Pass** (planned)       |
| GR-014 | Accessibility           | **Pass** (planned)       |
| GR-031 | Ownership               | **Pass** (CONFIRMED API) |

## Project Structure

```text
apps/api/
├── src/modules/validation/validation.service.ts    # MODIFY — include reportId
packages/shared-types/src/validation.ts             # MODIFY — reportId optional
apps/web/
├── app/(protected)/validations/page.tsx            # CREATE — history list
├── components/validations/ValidationJobList.tsx    # CREATE
├── hooks/useValidationJobs.ts                      # CREATE
├── services/validation.service.ts                  # MODIFY — listValidationJobs
└── tests/unit/validation-job-list.test.tsx         # CREATE
```

## API Extension (PROPOSED)

```typescript
// ValidationJobSummary + reportId?: string for status === 'completed'
// validation.service listForUser: join report relation or map from job.report?.id
```

## Risks

| Risk                                       | Mitigation                                               |
| ------------------------------------------ | -------------------------------------------------------- |
| Route conflict `/validations` vs `[jobId]` | Use index `page.tsx` for list; dynamic segment unchanged |
| Missing report on completed job            | Hide report link; show job detail link only              |

## FR Coverage

All FR-001–FR-011 mapped in `tasks.md`.
