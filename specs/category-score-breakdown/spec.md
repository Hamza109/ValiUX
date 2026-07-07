# Feature Specification: View Category Score Breakdown in Report

**Feature Branch**: `045-category-score-breakdown`

**Created**: July 6, 2026

**Status**: Draft

**Input**: US-045 — As a Design Manager, I want to see how each validation category contributed to my scores, so that I can identify which areas need the most improvement.

**Stakeholder Decisions** (July 6, 2026):

- **US-038 boundary**: US-038 delivers static display of six category scores; US-045 adds **visual distinction**, comparative breakdown, and **navigation to category-filtered findings**.
- **No new API required**: Filter findings client-side by `category` / score-type mapping (PROPOSED).
- **Priority P3 / Non-MVP**: Ships after US-038; can be feature-flagged or incremental PR.

## User Scenarios & Testing _(mandatory)_

### User Story 1 — Visual Category Score Breakdown (Priority: P1)

A user views a dedicated score breakdown section where all six category scores are visually distinct and easy to compare.

**Why this priority**: US-045 AC1; BRD §7.9 Category Scores.

**Independent Test**: Render `ReportScoreBreakdown` with six scores; assert chart/bars and labels for each type.

**Acceptance Scenarios**:

1. **Given** report with category scores, **When** I view breakdown section, **Then** all six scores display with visual distinction (US-045 AC1; BRD §7.9).
2. **Given** scores vary, **When** displayed, **Then** lower scores use distinct visual treatment (color/icon) without relying on color alone (GR-014).
3. **Given** overall_ux score, **When** breakdown shown, **Then** overall score visually separated from five category scores (PROPOSED).

---

### User Story 2 — Navigate to Category Findings (Priority: P1)

A user selects a low-scoring category and sees findings filtered to that category.

**Why this priority**: US-045 AC2; actionability beyond aggregate scores.

**Independent Test**: Click `accessibility` score chip; findings list filters to accessibility-related categories; URL hash or query reflects filter.

**Acceptance Scenarios**:

1. **Given** category with low score, **When** I view breakdown, **Then** I can navigate to related findings (US-045 AC2).
2. **Given** I select a category, **When** navigation occurs, **Then** findings section scrolls into view filtered by category mapping (PROPOSED).
3. **Given** category has zero findings, **When** filtered, **Then** empty state explains no issues in category (GR-013 PROPOSED).

---

### Edge Cases

- **Tied scores**: Multiple categories at same value — all clickable (PROPOSED).
- **Score 100**: Still navigable — may show empty findings (PROPOSED).
- **Category mapping**: Finding `category` (typography, layout) maps to score type `visual_design` — mapping table required (PROPOSED).
- **Keyboard**: Category score chips focusable and activatable (GR-014).

## Requirements _(mandatory)_

### Functional Requirements

**Score breakdown UI**

- **FR-001**: Report MUST include `ReportScoreBreakdown` component distinct from basic score list in US-038 (US-045 scope).
- **FR-002**: Component MUST render all six `ScoreType` values: `overall_ux`, `accessibility`, `visual_design`, `consistency`, `content`, `heuristic` (BRD §7.7).
- **FR-003**: Each score MUST have human-readable label and numeric value 0–100 (US-045 AC1).
- **FR-004**: Visual distinction via bar chart, radial chart, or graded cards (PROPOSED — implementer choice in plan).

**Findings navigation**

- **FR-005**: Selecting a category score MUST filter findings list to related categories (US-045 AC2).
- **FR-006**: System MUST provide `mapScoreTypeToFindingCategories(scoreType): string[]` utility (PROPOSED mapping).
- **FR-007**: Active filter MUST be visible and clearable (PROPOSED).
- **FR-008**: Selecting category MUST scroll to findings section (`scrollIntoView` or anchor) (PROPOSED).

**Integration with US-038**

- **FR-009**: US-045 components MUST compose into US-038 report page — no duplicate full report (GR-003).
- **FR-010**: No API changes required for MVP (PROPOSED client-side filter).

**Accessibility**

- **FR-011**: Interactive score elements keyboard accessible with `aria-pressed` or link semantics (GR-014).
- **FR-012**: Chart MUST include text alternatives (data table or sr-only) (GR-014).

### Non-Functional Requirements

- **NFR-001**: Filter application instant — client-side only (GR-050).
- **NFR-002**: Mapping utility unit-tested (GR-040).

### Key Entities

- **ReportScoreDetail** (CONFIRMED)
- **ReportFindingDetail.category** (CONFIRMED)
- **ScoreType → category[] mapping** (PROPOSED — `packages/scoring` or web util)

## Success Criteria _(mandatory)_

- **SC-001**: All six scores visible with distinct visuals (FR-002, FR-003).
- **SC-002**: 100% of category selections filter findings correctly per mapping table (FR-005, FR-006).
- **SC-003**: Keyboard users can activate category filter (FR-011).
- **SC-004**: axe pass on breakdown + filtered findings state (GR-014).

## Codebase Fit Analysis

| Area                      | Status                 | Evidence                | US-045 Action               |
| ------------------------- | ---------------------- | ----------------------- | --------------------------- |
| Six scores in API         | **CONFIRMED COMPLETE** | `report_scores`, US-033 | Consume                     |
| Findings with category    | **CONFIRMED COMPLETE** | US-034                  | Filter client-side          |
| US-038 report page        | **NOT COMPLETE**       | Stub                    | Compose breakdown into page |
| Score breakdown component | **NOT COMPLETE**       | —                       | Create                      |
| Category mapping util     | **NOT COMPLETE**       | —                       | Create                      |

## Assumptions

- **A-045-01**: Finding `category` strings align with rule taxonomy — mapping to six score types is heuristic (PROPOSED).
- **A-045-02**: US-038 ships basic score list first; US-045 enhances or replaces with breakdown (PROPOSED).

## Dependencies

| Dependency | Status                   |
| ---------- | ------------------------ |
| US-033     | **COMPLETE**             |
| US-038     | **REQUIRED** — host page |

## Out of Scope

- Historical score trends across validations
- Server-side findings filter API (US-041 overlap — defer)
- Editing or overriding scores

## Open Questions

| ID        | Question                                 | Default                                                                       |
| --------- | ---------------------------------------- | ----------------------------------------------------------------------------- |
| OQ-045-01 | Bar chart vs simple cards?               | **PROPOSED**: horizontal bar chart desktop, cards mobile                      |
| OQ-045-02 | Exact category→scoreType mapping source? | **PROPOSED**: derive from `@ux-validator/scoring` category weights if exposed |

## Evidence & Traceability

| FR            | Source                          |
| ------------- | ------------------------------- |
| FR-001–FR-004 | US-045 AC1; BRD §7.9            |
| FR-005–FR-008 | US-045 AC2                      |
| FR-009–FR-012 | GR-003, GR-014; US-038 boundary |
