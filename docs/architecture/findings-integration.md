# Findings integration

**Status**: Active  
**Features**: US-034 — Produce Prioritized Findings with Severity  
**Date**: July 6, 2026

## Overview

`@ux-validator/report-builder` normalizes rule-engine and AI findings into ADR-013 `ReportFinding` records, sorts by severity, and includes them in report payloads for persistence.

## Normalization

| Source | Mapper | Severity note |
|--------|--------|---------------|
| `rule_engine` | `normalizeRuleFinding()` | `info` → `informational` |
| `ai_review` | `normalizeAiFinding()` | requires US-032 reasoning fields |

`mergeFindings()` combines both sources and sorts critical → informational.

## Persistence

`findings` table columns: source, category, severity, title, description, reason, recommendation, impact, affected_component_ref, rule_id.

Inserted transactionally with report and `report_scores` rows.

## Worker

`ReportGenerationStage` calls `mergeFindings(ctx.ruleFindings, ctx.aiFindings)` before `buildReport()`.

## Query ordering

`FindingRepository.findByReportId()` orders by severity rank for prioritization (US-034 AC3).
