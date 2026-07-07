# Feature Specification: View Interactive UX Validation Report

**Feature Branch**: `038-interactive-ux-validation-report`

**Created**: July 6, 2026

**Status**: Draft

**Input**: US-038 — As a UX Designer, I want to view an interactive UX validation report, so that I can explore scores, issues, strengths, and recommendations in detail.

**Stakeholder Decisions** (July 6, 2026):

- **API boundary**: `GET /v1/reports/{reportId}` is **CONFIRMED COMPLETE** — returns `ReportDetail` with scores, findings, all BRD §7.9 sections (`report.service.ts`, migration 005).
- **US-037 / US-036**: Job progress and history link here — US-038 replaces web stub at `/reports/[reportId]`.
- **US-045 boundary**: US-038 delivers all six category scores in report; US-045 adds score-to-findings drill-down enhancement (Non-MVP).
- **Performance**: Client-side render target <5s after API response (BRD §8); API already returns single payload.

## User Scenarios & Testing _(mandatory)_

### User Story 1 — View Full Report Sections (Priority: P1)

A user opens a completed validation report and sees all BRD §7.9 sections with real data from the API.

**Why this priority**: Core US-038 AC1; platform deliverable.

**Independent Test**: Mock `ReportDetail` fixture; render report page; assert all section headings and data present.

**Acceptance Scenarios**:

1. **Given** completed validation, **When** I open report, **Then** I see executive summary, overall UX score, detected issues, strengths, improvement areas, recommendations, category scores, component analysis, validation summary (US-038 AC1; BRD §7.9).
2. **Given** report with findings, **When** issues section renders, **Then** findings show severity, title, description, recommendation ordered critical-first (CONFIRMED API order — `report.repository.ts`).
3. **Given** six score rows, **When** scores section renders, **Then** all six BRD score types display with 0–100 values (US-033; BRD §7.7).

---

### User Story 2 — Fast Report Load (Priority: P1)

Report becomes interactive within 5 seconds of navigation.

**Why this priority**: US-038 AC2; BRD §8 Performance.

**Independent Test**: Measure time from route mount to meaningful content with mocked API <500ms; E2E budget <5s with real API on local.

**Acceptance Scenarios**:

1. **Given** valid reportId, **When** page loads, **Then** user sees content within 5s (US-038 AC2).
2. **Given** slow network, **When** loading, **Then** skeleton or loading state shown (GR-011).

---

### User Story 3 — Responsive Report Layout (Priority: P1)

Report adapts to mobile, tablet, and desktop viewports.

**Why this priority**: US-038 AC3; GR-010.

**Independent Test**: Visual/regression at 375px, 768px, 1280px breakpoints.

**Acceptance Scenarios**:

1. **Given** viewport changes, **When** report displayed, **Then** layout adapts without horizontal scroll on mobile (GR-010).
2. **Given** findings list on mobile, **When** rendered, **Then** cards stack vertically with readable typography (PROPOSED).

---

### User Story 4 — Accessible Report UI (Priority: P1)

Report meets WCAG AA for structure, contrast, and keyboard use.

**Why this priority**: US-038 AC4; GR-014.

**Independent Test**: axe scan on report page with fixture data.

**Acceptance Scenarios**:

1. **Given** report page, **When** scanned, **Then** no critical WCAG AA violations (GR-014).
2. **Given** severity badges, **When** rendered, **Then** color is not sole indicator — text/icon supplement (PROPOSED).
3. **Given** landmark regions, **When** navigated by screen reader, **Then** sections have headings `h1`–`h3` hierarchy (PROPOSED).

---

### Edge Cases

- **403 not owner**: Existing `isForbiddenError` pattern (GR-031).
- **Missing report**: API error — meaningful message (GR-012).
- **Empty findings**: Show positive empty state "No issues detected" (PROPOSED).
- **Large findings list**: Virtualize or paginate if >50 findings (PROPOSED P2 — initial render all for MVP).
- **Malformed JSON sections**: Defensive rendering for `strengths`, `recommendations` arrays (PROPOSED).

## Requirements _(mandatory)_

### Functional Requirements

**API consumption**

- **FR-001**: `getReport(reportId)` MUST return typed `ReportDetail` via `unwrap` — replace `Promise<void>` stub (CONFIRMED gap — `apps/web/services/report.service.ts`).
- **FR-002**: `useReport` MUST expose `data`, `isLoading`, `error` from TanStack Query (CONFIRMED hook exists; wire typed data).
- **FR-003**: System MUST NOT modify `GET /reports/{id}` response shape (CONFIRMED API complete).

**Report sections (BRD §7.9)**

- **FR-004**: Page MUST render **Executive Summary** from `executiveSummary` (US-038 AC1).
- **FR-005**: Page MUST render **Overall UX Score** prominently from `scores` where `scoreType === 'overall_ux'` (US-038 AC1).
- **FR-006**: Page MUST render **Category Scores** for all six types with labels (US-038 AC1; US-033).
- **FR-007**: Page MUST render **Detected Issues** list from `findings` with severity badges (US-038 AC1; US-034).
- **FR-008**: Page MUST render **Strengths**, **Improvement Areas**, **Recommendations** from respective arrays (US-038 AC1).
- **FR-009**: Page MUST render **Component Analysis** from `componentAnalysis` (US-038 AC1).
- **FR-010**: Page MUST render **Validation Summary** metrics from `validationSummary` (US-038 AC1).

**UX patterns**

- **FR-011**: Replace "Coming soon" stub in `reports/[reportId]/page.tsx` (CONFIRMED gap).
- **FR-012**: Use composable section components under `apps/web/components/reports/` (GR-002, GR-003).
- **FR-013**: Provide back link to job or history (PROPOSED — `/validations/{validationJobId}`).

**Accessibility & responsive**

- **FR-014**: Semantic HTML landmarks and heading order (GR-014).
- **FR-015**: Responsive grid/stack layout (GR-010).
- **FR-016**: Loading and error states (GR-011, GR-012).

### Non-Functional Requirements

- **NFR-001**: Time to interactive ≤5s after navigation with API response <2s (BRD §8).
- **NFR-002**: No business logic in page — map API data in hooks/utils (GR-001).

### Key Entities

- **ReportDetail** (CONFIRMED — `packages/shared-types/src/report.ts`)
- **ReportFindingDetail**, **ReportScoreDetail** (CONFIRMED)

## Success Criteria _(mandatory)_

- **SC-001**: All nine BRD §7.9 sections visible with data when present (FR-004–FR-010).
- **SC-002**: Report interactive within 5s local dev benchmark (NFR-001).
- **SC-003**: Layout usable at 375px width without horizontal scroll (FR-015).
- **SC-004**: axe WCAG AA pass on primary report view (FR-014).

## Codebase Fit Analysis

| Area                         | Status                 | Evidence                                    | US-038 Action       |
| ---------------------------- | ---------------------- | ------------------------------------------- | ------------------- |
| `GET /v1/reports/{id}`       | **CONFIRMED COMPLETE** | `report.controller.ts`, `report.service.ts` | Consume             |
| `report_scores` + `findings` | **CONFIRMED COMPLETE** | migration 005, repositories                 | Display             |
| `ReportDetail` types         | **CONFIRMED COMPLETE** | `shared-types/report.ts`                    | Use in web          |
| `useReport` hook             | **PARTIAL**            | Exists; untyped                             | Wire `ReportDetail` |
| `getReport` service          | **NOT COMPLETE**       | Returns `void`                              | Implement           |
| Report page UI               | **NOT COMPLETE**       | "Coming soon" stub                          | Replace             |
| Report components            | **NOT COMPLETE**       | No `components/reports/`                    | Create              |

## Assumptions

- **A-038-01**: A-10 from backlog — report payload shape stable (CONFIRMED `ReportDetail`).
- **A-038-02**: Score-to-findings drill-down deferred to US-045 (CONFIRMED backlog notes).

## Dependencies

| Dependency | Status                              |
| ---------- | ----------------------------------- |
| US-033     | **COMPLETE** — six scores           |
| US-034     | **COMPLETE** — findings persistence |
| US-036     | **COMPLETE** — navigation to report |

## Out of Scope

- PDF export (US-039)
- JSON export (US-040)
- Finding filters (US-041)
- Score breakdown drill-down (US-045)
- Figma node preview thumbnails in report (future)

## Open Questions

| ID        | Question                               | Default                                                        |
| --------- | -------------------------------------- | -------------------------------------------------------------- |
| OQ-038-01 | Collapsible sections vs single scroll? | **PROPOSED**: single scroll with sticky section nav on desktop |
| OQ-038-02 | Expand/collapse finding details?       | **PROPOSED**: accordion per finding                            |

## Evidence & Traceability

| FR            | Source                                |
| ------------- | ------------------------------------- |
| FR-001–FR-010 | BRD §7.9; US-038 AC1; api-contract.md |
| FR-011–FR-016 | GR-010–GR-014; stub analysis          |
| SC-001–SC-004 | US-038 acceptance criteria            |
