# Scoring integration

**Status**: Active  
**Features**: US-033 — Generate Six Category UX Scores  
**Date**: July 6, 2026

## Overview

`@ux-validator/scoring` computes six BRD §7.7 category scores (0–100 integers) from rule-engine and AI review findings using severity-weighted deductions (A-07).

## Score types

| Score type | Rule categories | AI dimensions |
|------------|-----------------|---------------|
| `accessibility` | Accessibility | — |
| `visual_design` | Typography, Colors, Layout, Spacing, Visual Hierarchy | `visual_hierarchy`, `cognitive_load` |
| `consistency` | Consistency | — |
| `content` | Content | `content_clarity`, `user_guidance` |
| `heuristic` | UX Heuristics, Forms, Buttons, Navigation | discoverability, IA, interaction, CTA, error prevention, overall |
| `overall_ux` | Average of five category scores | Derived |

## Formula (v1)

```text
categoryScore = max(0, round(100 - min(sum(severityDeductions), 100)))
overall_ux = round(average(accessibility, visual_design, consistency, content, heuristic))
```

Severity deductions are defined in `packages/scoring/src/config/scoring-weights.v1.json`.

## Persistence

`ReportRepository.createFromPayload()` writes six rows to `report_scores` in the same transaction as the report and findings.

## Worker

`ScoringStage` passes `ctx.ruleFindings` and `ctx.aiFindings` to `computeScores()`.
