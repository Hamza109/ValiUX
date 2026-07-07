# Database Schema — AI UX Validator Platform (Phase 1)

**Version:** 1.0  
**Date:** July 3, 2026  
**Status:** Proposed  
**Evidence:** `docs/ux-validator-brd.md` (v1.0); `.specify/memory/constitution.md` (GR-052)

---

## Evidence Classification

| Label | Meaning |
|-------|---------|
| **CONFIRMED** | Required by BRD behavior |
| **PROPOSED** | Schema design not specified in BRD |
| **NOT EVIDENCED** | Missing from inputs |

---

## Database Engine

**CONFIRMED:** PostgreSQL 16+ (stakeholder decision July 3, 2026; ADR-010).  
**NOT EVIDENCED** in BRD.

---

## Design Principles

1. **CONFIRMED:** No permanent storage of customer Figma files without consent (BRD §8 Security).
2. **PROPOSED:** Ephemeral `design_snapshots` with TTL; consented retention flag.
3. **CONFIRMED:** Reports persist scores, findings, and summaries (BRD §7.7, §7.8, §7.9).
4. **PROPOSED:** Figma tokens stored as vault references, not plaintext (GR-032, GR-033).
5. **CONFIRMED:** RBAC required (BRD §8); role names **NOT EVIDENCED** (OQ-05).
6. **PROPOSED:** Versioned `rule_sets` for maintainability (BRD §8 Maintainability, §12).

---

## Tables

### `users`

**PROPOSED** — supports authentication (BRD §7.1).

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | |
| `email` | VARCHAR(255) | NOT NULL, UNIQUE | |
| `display_name` | VARCHAR(255) | NOT NULL | |
| `password_hash` | VARCHAR(255) | NULLABLE | **NOT EVIDENCED** — only if local auth (OQ-01) |
| `external_subject_id` | VARCHAR(255) | NULLABLE, UNIQUE | **PROPOSED** — for SSO/OAuth |
| `status` | VARCHAR(32) | NOT NULL, DEFAULT 'active' | ENUM: active, inactive |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |

**Indexes**

- `idx_users_email` ON (`email`)
- `idx_users_external_subject_id` ON (`external_subject_id`) WHERE `external_subject_id IS NOT NULL`

---

### `roles`

**PROPOSED** — RBAC (BRD §8 Security). Role names **NOT EVIDENCED** (OQ-05).

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK | |
| `name` | VARCHAR(64) | NOT NULL, UNIQUE | PROPOSED seed: `admin`, `user` |
| `description` | TEXT | NULLABLE | |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |

---

### `user_roles`

**PROPOSED** — many-to-many user ↔ role.

| Column | Type | Constraints |
|--------|------|-------------|
| `user_id` | UUID | PK, FK → users(id) ON DELETE CASCADE |
| `role_id` | UUID | PK, FK → roles(id) ON DELETE CASCADE |
| `assigned_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() |

**Indexes**

- `idx_user_roles_role_id` ON (`role_id`)

---

### `figma_connections`

**PROPOSED** — secure Figma API token management (BRD §7.2, §8 Security).

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK | |
| `user_id` | UUID | NOT NULL, FK → users(id), UNIQUE | One active connection per user (PROPOSED) |
| `token_vault_ref` | VARCHAR(255) | NOT NULL | Reference to encrypted secret store |
| `connection_status` | VARCHAR(32) | NOT NULL | ENUM: active, revoked, expired |
| `last_verified_at` | TIMESTAMPTZ | NULLABLE | |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |

**Indexes**

- `idx_figma_connections_user_id` ON (`user_id`)

---

### `validation_jobs`

**CONFIRMED** behavior; **PROPOSED** schema — tracks validation pipeline (BRD §6, §14).

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK | |
| `user_id` | UUID | NOT NULL, FK → users(id) | GR-031 ownership |
| `figma_file_id` | VARCHAR(64) | NOT NULL | BRD §7.2 |
| `figma_node_id` | VARCHAR(64) | NULLABLE | BRD §7.2 — frame/node |
| `figma_url` | TEXT | NOT NULL | Original pasted URL |
| `status` | VARCHAR(32) | NOT NULL | ENUM: queued, running, completed, failed |
| `current_stage` | VARCHAR(64) | NULLABLE | PROPOSED pipeline stage |
| `error_code` | VARCHAR(64) | NULLABLE | |
| `error_message` | TEXT | NULLABLE | Meaningful errors (BRD §7.2, GR-012) |
| `started_at` | TIMESTAMPTZ | NULLABLE | |
| `completed_at` | TIMESTAMPTZ | NULLABLE | |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |

**Indexes**

- `idx_validation_jobs_user_id_created_at` ON (`user_id`, `created_at` DESC)
- `idx_validation_jobs_status` ON (`status`)
- `idx_validation_jobs_figma_file_node` ON (`figma_file_id`, `figma_node_id`)

---

### `design_snapshots`

**PROPOSED** — ephemeral extracted design storage (BRD §8 Security).

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK | |
| `validation_job_id` | UUID | NOT NULL, FK → validation_jobs(id), UNIQUE | |
| `storage_ref` | VARCHAR(512) | NOT NULL | Object storage key |
| `retention_policy` | VARCHAR(32) | NOT NULL, DEFAULT 'ephemeral' | ENUM: ephemeral, consented |
| `expires_at` | TIMESTAMPTZ | NOT NULL | TTL for ephemeral |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |

**Indexes**

- `idx_design_snapshots_expires_at` ON (`expires_at`) — cleanup job

---

### `reports`

**CONFIRMED** — report content (BRD §7.9).

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK | |
| `validation_job_id` | UUID | NOT NULL, FK → validation_jobs(id), UNIQUE | 1:1 with job |
| `user_id` | UUID | NOT NULL, FK → users(id) | GR-031 |
| `executive_summary` | TEXT | NOT NULL | BRD §7.9 |
| `validation_summary` | JSONB | NOT NULL | BRD §7.9 Validation Summary |
| `strengths` | JSONB | NOT NULL, DEFAULT '[]' | BRD §7.9 |
| `improvement_areas` | JSONB | NOT NULL, DEFAULT '[]' | BRD §7.9 |
| `recommendations` | JSONB | NOT NULL, DEFAULT '[]' | BRD §7.9 |
| `component_analysis` | JSONB | NOT NULL, DEFAULT '[]' | BRD §7.9 |
| `report_version` | INTEGER | NOT NULL, DEFAULT 1 | PROPOSED |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |

**Indexes**

- `idx_reports_user_id_created_at` ON (`user_id`, `created_at` DESC)
- `idx_reports_validation_job_id` ON (`validation_job_id`)

---

### `report_scores`

**CONFIRMED** — six scores 0–100 (BRD §7.7).

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK | |
| `report_id` | UUID | NOT NULL, FK → reports(id) ON DELETE CASCADE | |
| `score_type` | VARCHAR(32) | NOT NULL | See enum below |
| `score_value` | SMALLINT | NOT NULL, CHECK 0–100 | BRD §7.7 |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |

**`score_type` ENUM values (CONFIRMED — BRD §7.7)**

- `overall_ux`
- `accessibility`
- `visual_design`
- `consistency`
- `content`
- `heuristic`

**Constraints**

- `UNIQUE (report_id, score_type)` — exactly six rows per report

**Indexes**

- `idx_report_scores_report_id` ON (`report_id`)

---

### `findings`

**CONFIRMED** — issue prioritization (BRD §7.8).

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK | |
| `report_id` | UUID | NOT NULL, FK → reports(id) ON DELETE CASCADE | |
| `source` | VARCHAR(32) | NOT NULL | ENUM: rule_engine, ai_review |
| `category` | VARCHAR(64) | NOT NULL | BRD §9 categories |
| `severity` | VARCHAR(32) | NOT NULL | See enum below |
| `title` | VARCHAR(255) | NOT NULL | |
| `description` | TEXT | NOT NULL | BRD §7.8 |
| `reason` | TEXT | NOT NULL | BRD §7.8 |
| `recommendation` | TEXT | NOT NULL | BRD §7.8 |
| `impact` | TEXT | NOT NULL | BRD §7.8 |
| `affected_component_ref` | VARCHAR(255) | NULLABLE | BRD §7.8 |
| `rule_id` | VARCHAR(128) | NULLABLE | PROPOSED — rule traceability |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |

**`severity` ENUM values (CONFIRMED — BRD §7.8)**

- `critical`
- `high`
- `medium`
- `low`
- `informational`

**Indexes**

- `idx_findings_report_id` ON (`report_id`)
- `idx_findings_report_severity` ON (`report_id`, `severity`)
- `idx_findings_report_category` ON (`report_id`, `category`)

---

### `rule_sets`

**PROPOSED** — configurable, versioned rules (BRD §8 Maintainability, §12).

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK | |
| `name` | VARCHAR(128) | NOT NULL | |
| `version` | VARCHAR(32) | NOT NULL | |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT false | |
| `config` | JSONB | NOT NULL | Thresholds, enabled rules |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |

**Constraints**

- `UNIQUE (name, version)`

---

### `audit_logs`

**PROPOSED** — security and compliance logging (BRD §8 Reliability; GR-033).

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | UUID | PK | |
| `user_id` | UUID | NULLABLE, FK → users(id) | |
| `action` | VARCHAR(128) | NOT NULL | |
| `resource_type` | VARCHAR(64) | NOT NULL | |
| `resource_id` | UUID | NULLABLE | |
| `metadata` | JSONB | NOT NULL, DEFAULT '{}' | No secrets (GR-033) |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |

**Indexes**

- `idx_audit_logs_user_id_created_at` ON (`user_id`, `created_at` DESC)
- `idx_audit_logs_resource` ON (`resource_type`, `resource_id`)

---

## Relationships Summary

| Parent | Child | Cardinality | Evidence |
|--------|-------|-------------|----------|
| users | user_roles | 1:N | RBAC (BRD §8) |
| roles | user_roles | 1:N | RBAC |
| users | figma_connections | 1:0..1 | Figma integration |
| users | validation_jobs | 1:N | User journey |
| validation_jobs | design_snapshots | 1:0..1 | Ephemeral design |
| validation_jobs | reports | 1:1 | Pipeline output |
| reports | report_scores | 1:6 | BRD §7.7 |
| reports | findings | 1:N | BRD §7.8 |

---

## Normalization

| Decision | Rationale |
|----------|-----------|
| Separate `report_scores` table | Fixed six score types; queryable aggregates; avoids wide report row |
| Separate `findings` table | Potentially large collections; filterable by severity/category |
| JSONB for summary sections | Flexible report sections; BRD does not define rigid sub-schema |
| `design_snapshots` externalized to object storage | Large Figma payloads; TTL enforcement (BRD §8) |

**PROPOSED** — 3NF for relational entities; controlled denormalization in JSONB report sections.

---

## Data Retention

| Entity | Retention | Evidence |
|--------|-----------|----------|
| `design_snapshots` | Ephemeral TTL (PROPOSED: 24–72h) | BRD §8 — no permanent storage without consent |
| `reports` | PROPOSED: 90 days default | **NOT EVIDENCED** |
| `validation_jobs` | Aligned with reports | **NOT EVIDENCED** |
| `audit_logs` | PROPOSED: 1 year | **NOT EVIDENCED** |

---

## Migration Strategy

**PROPOSED:**

1. Initial migration: core tables (`users`, `roles`, `user_roles`, `figma_connections`, `validation_jobs`, `reports`, `report_scores`, `findings`).
2. Phase 1b: `design_snapshots`, `rule_sets`, `audit_logs`.
3. Seed data: default roles, initial rule set version.

---

## Query Performance Notes (GR-052)

- Report load (`GET /reports/{id}`) should use single query with JOINs on `report_scores` and paginated `findings` to meet < 5s NFR (BRD §8).
- Avoid N+1 when loading findings — batch fetch by `report_id`.
- Index-backed filters on `severity` and `category` for interactive report UI.

---

## Open Questions

| ID | Question |
|----|----------|
| OQ-05 | Final RBAC role model and permissions matrix |
| OQ-06 | Consent-gated retention schema and legal metadata fields |
| OQ-07 | Whether frame metadata requires separate `frames` table for selection UI |
