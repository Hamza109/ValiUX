# Feature Specification: Export UX Report as PDF

**Feature Branch**: `039-export-ux-report-pdf`

**Created**: July 6, 2026

**Status**: Draft

**Input**: US-039 — As a Design Manager, I want to export the UX report as a PDF, so that I can share findings with stakeholders who do not use the platform.

**Stakeholder Decisions** (July 6, 2026):

- **ADR-011 (PROPOSED)**: Server-side PDF via HTML template + headless browser (Puppeteer) for visual parity with web report.
- **API stub**: `GET /v1/reports/{reportId}/export` returns **501 NOT IMPLEMENTED** — US-039 replaces stub.
- **US-038 dependency**: PDF MUST include same sections as interactive report (BRD §7.9); reuse `ReportDetail` payload.
- **A-06**: Export is on-demand generation — no pre-generated PDF storage for MVP (PROPOSED).

## User Scenarios & Testing _(mandatory)_

### User Story 1 — Download PDF Report (Priority: P1)

A user requests PDF export from a completed report and receives a downloadable file containing all report sections.

**Why this priority**: Core US-039 AC1; BRD §6 step 11.

**Independent Test**: Call export endpoint with valid reportId; assert `Content-Type: application/pdf`, non-empty body, filename includes report id.

**Acceptance Scenarios**:

1. **Given** completed report, **When** I request PDF export, **Then** I receive downloadable PDF with executive summary, scores, issues, strengths, improvement areas, recommendations, category scores, component analysis, validation summary (US-039 AC1; BRD §7.9).
2. **Given** export succeeds, **When** browser receives response, **Then** `Content-Disposition: attachment` triggers download (PROPOSED).
3. **Given** authenticated owner, **When** export requested, **Then** ownership enforced before generation (GR-031; CONFIRMED `assertReportOwner`).

---

### User Story 2 — Export Failure Handling (Priority: P1)

When PDF generation fails, the user receives a meaningful error.

**Why this priority**: US-039 AC2; GR-012.

**Independent Test**: Mock Puppeteer failure; assert 500 with structured error message, not stack trace.

**Acceptance Scenarios**:

1. **Given** PDF generation fails, **When** error occurs, **Then** meaningful error message returned (US-039 AC2; GR-012).
2. **Given** non-owner requests export, **When** authorized, **Then** 403 forbidden (GR-031).
3. **Given** invalid reportId, **When** export requested, **Then** 404 not found (PROPOSED).

---

### User Story 3 — Export from Report UI (Priority: P1)

User triggers PDF download from interactive report page via Export button.

**Why this priority**: Completes user journey after US-038.

**Independent Test**: Click Export on report page; verify download starts or error toast shown.

**Acceptance Scenarios**:

1. **Given** report page loaded, **When** I click "Export PDF", **Then** client requests export endpoint and saves file (PROPOSED UI).
2. **Given** export in progress, **When** generating, **Then** button shows loading state (GR-011).

---

### Edge Cases

- **Large reports**: Many findings — PDF may be multi-page; no truncation for MVP (PROPOSED).
- **Concurrent exports**: Same user multiple exports — allowed; rate limit PROPOSED future.
- **Puppeteer timeout**: Return 503 with retry message (PROPOSED).
- **Missing optional sections**: Render section headers with "None identified" (PROPOSED).

## Requirements _(mandatory)_

### Functional Requirements

**API export**

- **FR-001**: `GET /v1/reports/{reportId}/export` MUST return `application/pdf` stream replacing 501 stub (CONFIRMED gap — `report.service.ts` `throwNotImplemented`).
- **FR-002**: Export MUST load report via `ReportRepository.findDetailById` — same data as interactive view (CONFIRMED).
- **FR-003**: PDF MUST include all BRD §7.9 sections listed in US-039 AC1 (FR-001 content parity).
- **FR-004**: Response MUST set `Content-Disposition: attachment; filename="ux-report-{reportId}.pdf"` (PROPOSED).
- **FR-005**: Generation MUST enforce report ownership (GR-031; CONFIRMED).

**PDF generation (ADR-011)**

- **FR-006**: System MUST render HTML template from `ReportDetail` then convert to PDF server-side (ADR-011 PROPOSED).
- **FR-007**: PDF layout SHOULD mirror web report structure for stakeholder familiarity (PROPOSED).
- **FR-008**: Generation errors MUST map to user-safe messages — no stack traces in response (GR-012; US-044 safe-log patterns).

**Web client**

- **FR-009**: `exportReportPdf(reportId)` service MUST request export endpoint with `responseType: 'blob'` (PROPOSED).
- **FR-010**: Report page MUST expose Export PDF action when US-038 UI ships (dependency).
- **FR-011**: Client MUST handle export errors with toast or inline message (GR-012).

### Non-Functional Requirements

- **NFR-001**: PDF generation SHOULD complete within 30s for typical report (PROPOSED — BRD §6 ~30s validation window analogy).
- **NFR-002**: Puppeteer runs in API process for MVP; worker offload PROPOSED future (ADR-011 trade-off).

### Key Entities

- **ReportDetail** (CONFIRMED) — source for template
- **Export response** (PROPOSED): binary PDF stream

## Success Criteria _(mandatory)_

- **SC-001**: 100% of successful exports contain all nine BRD sections (FR-003).
- **SC-002**: 100% of generation failures return non-empty user message (FR-008).
- **SC-003**: Export denied for non-owners (FR-005).
- **SC-004**: PDF opens in standard viewer without corruption (manual QA).

## Codebase Fit Analysis

| Area                  | Status                 | Evidence                     | US-039 Action    |
| --------------------- | ---------------------- | ---------------------------- | ---------------- |
| Report data API       | **CONFIRMED COMPLETE** | `GET /reports/{id}`          | Reuse repository |
| Export endpoint route | **CONFIRMED STUB**     | `report.controller.ts` — 501 | Implement        |
| `exportReportForUser` | **NOT COMPLETE**       | `throwNotImplemented`        | Implement        |
| PDF library           | **NOT PRESENT**        | No puppeteer dep             | Add per ADR-011  |
| HTML template         | **NOT COMPLETE**       | —                            | Create           |
| Web export button     | **NOT COMPLETE**       | —                            | Add post US-038  |

## Assumptions

- **A-039-01**: A-06 — on-demand generation, no S3 PDF storage MVP (PROPOSED).
- **A-039-02**: Puppeteer acceptable for local dev + Docker (PROPOSED — document in plan).

## Dependencies

| Dependency | Status                                                   |
| ---------- | -------------------------------------------------------- |
| US-038     | **REQUIRED** — report UI trigger; data display reference |

## Out of Scope

- JSON export (US-040)
- Email delivery of PDF
- Branded white-label PDF themes
- Client-side-only PDF (rejected per ADR-011)

## Open Questions

| ID        | Question                                      | Default                                                          |
| --------- | --------------------------------------------- | ---------------------------------------------------------------- |
| OQ-039-01 | Puppeteer in API vs worker queue?             | **PROPOSED**: sync in API for MVP; async queue if timeout issues |
| OQ-039-02 | Query param `?format=pdf` vs dedicated route? | **CONFIRMED**: existing `/export` route                          |

## Evidence & Traceability

| FR            | Source                                |
| ------------- | ------------------------------------- |
| FR-001–FR-008 | US-039; BRD §6 step 11, §7.9; ADR-011 |
| FR-009–FR-011 | GR-011, GR-012                        |
| SC-001–SC-004 | US-039 acceptance criteria            |
