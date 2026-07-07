# Implementation Plan: View Interactive UX Validation Report

**Branch**: `038-interactive-ux-validation-report` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

## Summary

Replace report page stub with **full interactive report UI** consuming **CONFIRMED COMPLETE** `GET /v1/reports/{reportId}`. Web-only delivery — no API changes. Implements all BRD §7.9 sections with responsive, accessible components.

## Technical Context

**Language/Version**: TypeScript — Next.js App Router (`apps/web`)

**Primary Dependencies**: TanStack Query, Axios, shadcn/ui (Card, Badge, Accordion, Skeleton)

**Storage**: None — client fetches `ReportDetail`

**Testing**: Vitest component tests with fixture; optional Playwright E2E report view

**Target Platform**: `apps/web` only

**Performance**: Single API round-trip; target <5s TTI (BRD §8)

## Constitution Check

| Gate   | Rule              | Status               |
| ------ | ----------------- | -------------------- |
| GR-001 | No logic in pages | **Pass** (planned)   |
| GR-010 | Responsive        | **Pass** (planned)   |
| GR-011 | Loading states    | **Pass** (planned)   |
| GR-012 | Error states      | **Pass** (planned)   |
| GR-014 | WCAG AA           | **Pass** (planned)   |
| GR-031 | Ownership via API | **Pass** (CONFIRMED) |

## Project Structure

```text
apps/web/
├── app/(protected)/reports/[reportId]/page.tsx       # MODIFY — full report
├── components/reports/
│   ├── ReportPage.tsx                                # CREATE — layout shell
│   ├── ReportExecutiveSummary.tsx                    # CREATE
│   ├── ReportScoresSection.tsx                       # CREATE
│   ├── ReportFindingsSection.tsx                     # CREATE
│   ├── ReportStrengthsSection.tsx                    # CREATE
│   ├── ReportRecommendationsSection.tsx              # CREATE
│   ├── ReportComponentAnalysis.tsx                   # CREATE
│   ├── ReportValidationSummary.tsx                   # CREATE
│   └── SeverityBadge.tsx                             # CREATE
├── lib/report-labels.ts                              # CREATE — score type labels
├── services/report.service.ts                        # MODIFY — typed getReport
├── hooks/useReport.ts                                # MODIFY — typed return
└── tests/
    ├── fixtures/report-detail.fixture.ts             # CREATE
    └── unit/report-page.test.tsx                     # CREATE
```

## Component Architecture

```text
ReportPage
├── ReportExecutiveSummary
├── ReportScoresSection (overall + 5 categories)
├── ReportFindingsSection (severity ordered)
├── ReportStrengthsSection / ImprovementAreas
├── ReportRecommendationsSection
├── ReportComponentAnalysis
└── ReportValidationSummary
```

## Risks

| Risk                     | Mitigation                                               |
| ------------------------ | -------------------------------------------------------- |
| Large findings list perf | Paginate in UI if >100 (P2)                              |
| Untyped JSON sections    | Zod or type guards for arrays                            |
| US-045 overlap on scores | US-038 uses simple list; US-045 adds breakdown component |

## Dependencies

US-033, US-034 API data **CONFIRMED**. US-036 navigation **CONFIRMED**.
