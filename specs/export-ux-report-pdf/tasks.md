# Tasks: Export UX Report as PDF

**Input**: `/specs/export-ux-report-pdf/` | **Branch**: `039-export-ux-report-pdf` | **Date**: July 6, 2026

**Prerequisites**: Report repository **COMPLETE**; US-038 UI recommended for export button

## Phase 1: PDF Infrastructure (Priority: P1) BLOCKING

- [ ] T001 Add `puppeteer` dependency to `apps/api/package.json` (ADR-011)
- [ ] T002 Create `apps/api/src/modules/report/templates/report-pdf.template.ts` — HTML from ReportDetail (FR-006, FR-007)
- [ ] T003 Create `apps/api/src/modules/report/report-pdf.service.ts` — launch browser, render PDF buffer (FR-006)
- [ ] T004 Unit test template includes all nine BRD sections (FR-003)

## Phase 2: API Export (Priority: P1) 🎯

- [ ] T005 Modify `ReportService.exportReportForUser` — load detail, call pdf service, return buffer (FR-001, FR-002)
- [ ] T006 Modify `ReportController.exportReport` — `StreamableFile`, `Content-Type`, `Content-Disposition` (FR-004)
- [ ] T007 Map generation errors to safe messages — no stack traces (FR-008, GR-012)
- [ ] T008 Integration test `apps/api/test/integration/report-export.spec.ts` — PDF magic bytes, 403 non-owner (GR-040)

## Phase 3: Web Client (Priority: P1)

- [ ] T009 Implement `exportReportPdf(reportId)` in `apps/web/services/report.service.ts` — blob download (FR-009)
- [ ] T010 Create `apps/web/components/reports/ReportExportButton.tsx` — loading state (FR-010, FR-011)
- [ ] T011 Add export button to `ReportPage.tsx` (depends US-038 T015)
- [ ] T012 Unit test export client error handling (GR-040)

## Phase 4: DevOps (Priority: P2)

- [ ] T013 Document Chromium requirement in `infra/docker-compose.yml` or API Dockerfile (ADR-011)
- [ ] T014 Add `PUPPETEER_EXECUTABLE_PATH` to `.env.example` if needed

**Checkpoint**: US-039 AC1–AC2 satisfied
