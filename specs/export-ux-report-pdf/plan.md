# Implementation Plan: Export UX Report as PDF

**Branch**: `039-export-ux-report-pdf` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

## Summary

Implement **server-side PDF export** per **ADR-011 (PROPOSED)**: HTML template rendered from `ReportDetail`, converted via Puppeteer. Replace `501` stub on `GET /reports/{reportId}/export`. Add web download trigger on report page (post US-038).

## Technical Context

**Language/Version**: TypeScript — NestJS (`apps/api`)

**Primary Dependencies**: Puppeteer (PROPOSED), Handlebars or React SSR template (PROPOSED plain HTML + CSS)

**Storage**: None — ephemeral generation

**Testing**: Unit test template rendering; integration test export returns PDF magic bytes `%PDF`

**Target Platform**: `apps/api` + `apps/web` export button

**Performance**: Target <30s generation (NFR-001)

## Constitution Check

| Gate   | Rule                      | Status               |
| ------ | ------------------------- | -------------------- |
| GR-012 | Safe error messages       | **Pass** (planned)   |
| GR-031 | Ownership                 | **Pass** (CONFIRMED) |
| GR-001 | Template logic in service | **Pass** (planned)   |

## Project Structure

```text
apps/api/
├── src/modules/report/
│   ├── report.service.ts                    # MODIFY — exportReportForUser
│   ├── report.controller.ts                 # MODIFY — StreamableFile response
│   ├── report-pdf.service.ts                # CREATE — Puppeteer wrapper
│   └── templates/report-pdf.template.ts     # CREATE — HTML builder
├── test/integration/report-export.spec.ts   # CREATE
apps/web/
├── services/report.service.ts               # MODIFY — exportReportPdf blob
├── components/reports/ReportExportButton.tsx # CREATE
└── tests/unit/report-export.test.ts         # CREATE
```

## ADR-011 Implementation

1. Load `ReportDetail` via existing repository
2. Build self-contained HTML (inline CSS for print)
3. Puppeteer `page.pdf()` → buffer
4. Return `StreamableFile` with headers

## Risks

| Risk                           | Mitigation                                             |
| ------------------------------ | ------------------------------------------------------ |
| Puppeteer binary size / Docker | Document chromium dep in `infra/`                      |
| API timeout on large reports   | Increase route timeout; async queue OQ-039-01 fallback |
| Dev env without Chromium       | Skip integration test in CI without chrome             |

## Dependencies

**US-038 REQUIRED** for UI trigger; export API can ship independently.
