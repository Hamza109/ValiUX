# Implementation Plan: View Category Score Breakdown in Report

**Branch**: `045-category-score-breakdown` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

## Summary

Add **interactive score breakdown** and **category-filtered findings navigation** to the US-038 report page. Client-side only — no API changes. Composes new components into existing report layout.

## Technical Context

**Language/Version**: TypeScript — Next.js (`apps/web`)

**Primary Dependencies**: Recharts or CSS bar chart (PROPOSED lightweight CSS bars to avoid new dep)

**Storage**: None

**Testing**: Unit tests for mapping util + breakdown interaction

**Target Platform**: `apps/web` only

## Constitution Check

| Gate   | Rule                       | Status             |
| ------ | -------------------------- | ------------------ |
| GR-003 | Reuse US-038 findings list | **Pass** (planned) |
| GR-014 | Chart a11y                 | **Pass** (planned) |
| GR-001 | Filter state in hook       | **Pass** (planned) |

## Project Structure

```text
apps/web/
├── components/reports/
│   ├── ReportScoreBreakdown.tsx           # CREATE
│   └── ReportFindingsSection.tsx          # MODIFY — accept categoryFilter prop
├── hooks/useReportCategoryFilter.ts       # CREATE
├── lib/score-category-mapping.ts          # CREATE
└── tests/unit/
    ├── score-category-mapping.test.ts     # CREATE
    └── report-score-breakdown.test.tsx    # CREATE
```

## Score → Finding Category Mapping (PROPOSED)

| ScoreType     | Finding categories                      |
| ------------- | --------------------------------------- |
| accessibility | accessibility, color (contrast)         |
| visual_design | typography, layout, color, spacing      |
| consistency   | consistency, components                 |
| content       | content                                 |
| heuristic     | navigation, forms, buttons, interaction |
| overall_ux    | all (no filter)                         |

Mapping refined during implementation against rule taxonomy.

## Dependencies

**US-038 REQUIRED** — host report page must exist first.

## Risks

| Risk                        | Mitigation                                    |
| --------------------------- | --------------------------------------------- |
| Imperfect category mapping  | Document in UI tooltip; iterate mapping table |
| Overlap with US-041 filters | US-045 uses score-driven filter only          |
