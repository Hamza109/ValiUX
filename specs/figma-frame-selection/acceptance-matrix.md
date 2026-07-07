# Acceptance Matrix — US-009 Select Target Frame and Preview Figma Screenshot

**Feature**: `specs/figma-frame-selection/`  
**Date**: July 5, 2026  
**Status**: Implementation complete

## Acceptance Criteria Coverage

| AC | Description | Tasks | Test Evidence |
|----|-------------|-------|---------------|
| AC1 | File-only URL presents selectable frame list with name and page | T001–T028 | `figma-frame-selection.spec.ts`, `figma-frames.spec.ts`, `figma-frame.discovery.spec.ts` |
| AC2 | Preview thumbnails shown when available | T004–T006, T021, T027 | E2E picker preview image; integration 200 with `previewUrl` |
| AC3 | Confirm selection queues validation with resolved node ID | T022–T023, T027 | E2E queued success + preview on success state |
| AC4 | No frames returns meaningful guidance | T009, T012, T024–T025 | Integration `FIGMA_NO_FRAMES`; `figma-messages.ts` |
| AC5 | Preview failure allows text-only selection | T006–T008, T021, T028 | E2E `previewfail` file; service unit omits `previewUrl` |

## User Story → Test Mapping

| Story | Requirement | Automated Test |
|-------|-------------|----------------|
| US1 — Discover and select frame | FR-001–FR-004, FR-013–FR-018 | `figma-frames.spec.ts`, `figma-frame-selection.spec.ts`, `figma-url-submit.spec.ts` (picker) |
| US2 — Preview thumbnails | FR-005–FR-007, FR-020–FR-022 | E2E preview visible; integration frames with `previewUrl` |
| US3 — No valid frames | FR-004, FR-012, FR-023 | Integration 404 `FIGMA_NO_FRAMES` |
| US4 — Graceful preview failure | FR-008, FR-021 | E2E preview unavailable path; `figma-frames.service.spec.ts` |
| US5 — Connection and auth guards | FR-003, FR-010–FR-011 | Integration not connected + auth failed; US-008 regression |

## Boundary Documentation

| Story | US-009 behavior | Regression |
|-------|-----------------|------------|
| US-008 | Frame URLs with `node-id` bypass picker | `figma-url-submit.spec.ts` frame URL path |
| US-035 | Job stays `queued`; no worker | No pipeline code added |
| BRD §4 | Previews display-only; no screenshot analysis | No analysis pipeline hooks |

## Secure Logging (T032)

See `specs/figma-frame-selection/secure-logging-audit.md`.

## Task Completion

All tasks T001–T033 implemented and verified via unit, integration, and E2E test suites.
