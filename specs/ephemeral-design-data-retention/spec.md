# Feature Specification: Ephemeral Design Data Retention

**Feature Branch**: `042-ephemeral-design-data-retention`

**Created**: July 6, 2026

**Status**: Approved

**Input**: US-042 — As a Design Manager, I want my Figma design data stored only temporarily by default, so that my intellectual property is not permanently retained without my consent.

**Stakeholder Decisions** (July 6, 2026):

- **Scope boundary**: Persist **extracted design snapshots** (Figma fetch payload + extraction output) with TTL — **NOT** reports, findings, scores, or `validation_jobs` metadata (CONFIRMED — backlog notes; `database-schema.md`).
- **Default policy**: `retention_policy: ephemeral` with TTL — **PROPOSED 48 hours** (within schema PROPOSED 24–72h range).
- **Storage**: Object storage for payload blobs; PostgreSQL `design_snapshots` for metadata per ADR-004 and `database-schema.md` (PROPOSED — no object storage in codebase today).
- **Consent path**: `consented` retention policy reserved for US-043 / OQ-06 — **out of scope**; MVP writes `ephemeral` only.
- **Pipeline change**: After `design_extraction` stage succeeds, persist snapshot; worker reads from DB/storage reference for downstream stages instead of relying solely on in-memory `PipelineContext` (PROPOSED).

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Mark Extracted Design as Ephemeral (Priority: P1)

When the validation pipeline extracts design data, the system stores it with ephemeral retention policy and a computed expiration timestamp.

**Why this priority**: Core US-042 AC1; BRD §8 Security; ADR-004.

**Independent Test**: Run validation job through `design_extraction`; verify `design_snapshots` row with `retention_policy='ephemeral'` and `expires_at` ≈ now + 48h.

**Acceptance Scenarios**:

1. **Given** a validation job extracts design data, **When** storage occurs, **Then** the snapshot is marked `retention_policy: ephemeral` with `expires_at` set (US-042 AC1; ADR-004).
2. **Given** a successful extraction stage, **When** snapshot is written, **Then** `validation_job_id` is unique (1:0..1 per `database-schema.md`).
3. **Given** default MVP operation, **When** no consent workflow exists, **Then** only `ephemeral` policy is written — never `consented` (US-042 AC3; OQ-06 deferred).

---

### User Story 2 — Auto-Delete Expired Snapshots (Priority: P1)

When ephemeral design data passes its expiration time, the system deletes both the database record and the object storage blob automatically.

**Why this priority**: US-042 AC2; BRD §8 Security enforcement.

**Independent Test**: Insert snapshot with `expires_at` in the past; run cleanup job; verify row and object deleted.

**Acceptance Scenarios**:

1. **Given** ephemeral design data has expired, **When** the retention period elapses, **Then** the design snapshot is deleted automatically (US-042 AC2).
2. **Given** cleanup runs, **When** object storage delete fails transiently, **Then** job retries and logs failure without exposing tokens (GR-033).
3. **Given** a non-expired snapshot, **When** cleanup runs, **Then** it is not deleted.

---

### User Story 3 — No Permanent Figma Storage Without Consent (Priority: P1)

By default, the platform does not retain customer Figma file content beyond the ephemeral TTL.

**Why this priority**: US-042 AC3; direct BRD §8 Security requirement.

**Independent Test**: Audit storage after job completion — no snapshot with null/`expires_at` far future without `consented` policy.

**Acceptance Scenarios**:

1. **Given** default retention policy, **When** no consent has been given, **Then** no permanent storage of customer Figma files occurs (US-042 AC3; BRD §8).
2. **Given** reports and findings persist, **When** snapshot expires, **Then** report remains accessible without raw Figma payload (CONFIRMED — separate entities).
3. **Given** TTL configuration, **When** env `DESIGN_SNAPSHOT_TTL_HOURS` is unset, **Then** system uses 48h default (PROPOSED).

---

### Edge Cases

- **Job fails before extraction**: No snapshot row created (nothing to retain).
- **Job fails after extraction**: Snapshot may exist — still subject to TTL (PROPOSED).
- **Duplicate cleanup**: Idempotent delete if row already removed.
- **Large payloads**: Object storage externalization per schema — not inline JSONB (PROPOSED).
- **Worker restart mid-pipeline**: Orchestrator reloads snapshot from storage if in-memory context lost (PROPOSED resilience).
- **Local dev without MinIO**: Fallback to filesystem adapter under `tmp/design-snapshots/` (PROPOSED dev convenience).

## Requirements *(mandatory)*

### Functional Requirements

**Schema & migration**

- **FR-001**: System MUST add `design_snapshots` table per `docs/architecture/database-schema.md` PROPOSED schema: `id`, `validation_job_id` (FK unique), `storage_ref`, `retention_policy`, `expires_at`, `created_at` (ADR-004).
- **FR-002**: System MUST default `retention_policy` to `'ephemeral'` on insert (BRD §8).
- **FR-003**: System MUST compute `expires_at` from `created_at + TTL` where TTL defaults to **48 hours** — configurable via `DESIGN_SNAPSHOT_TTL_HOURS` (PROPOSED; schema 24–72h range).

**Object storage**

- **FR-004**: System MUST store snapshot payload (serialized `figmaNodesResponse` + `extraction` result) in object storage; `storage_ref` holds object key (ADR-004; `database-schema.md`).
- **FR-005**: System MUST provide storage adapter interface with implementations: S3-compatible (MinIO prod/local) and filesystem (dev fallback) (PROPOSED).
- **FR-006**: System MUST NOT store raw Figma PAT or tokens in snapshot payload or `storage_ref` (GR-033).

**Worker integration**

- **FR-007**: Worker MUST persist snapshot after successful `design_extraction` stage (US-042 AC1).
- **FR-008**: Worker downstream stages (`component_classification` onward) MUST read extraction data from `PipelineContext` populated from snapshot if not already in memory (GR-002).
- **FR-009**: System MUST NOT persist full Figma file indefinitely — `expires_at` REQUIRED on all MVP snapshots (US-042 AC3).

**Cleanup job**

- **FR-010**: System MUST run scheduled cleanup deleting snapshots where `expires_at < now()` (US-042 AC2).
- **FR-011**: Cleanup MUST delete object storage blob then DB row (or tombstone order documented to avoid orphans) (PROPOSED).
- **FR-012**: Cleanup MUST process in batches (e.g. 100 rows) to avoid long locks (GR-052).

**Observability**

- **FR-013**: Cleanup MUST log count deleted and failures without sensitive data (GR-033).
- **FR-014**: Worker MUST log snapshot creation with `jobId`, `snapshotId`, `expiresAt` — no payload content (GR-033).

### Non-Functional Requirements

- **NFR-001**: Snapshot write MUST NOT add > 2s p95 to pipeline (BRD §8 performance budget — PROPOSED target).
- **NFR-002**: Cleanup job SHOULD complete within 60s for 1000 expired rows (PROPOSED).

### Key Entities

- **design_snapshots** (PROPOSED table): Metadata + TTL; links 1:1 to `validation_jobs`.
- **SnapshotPayload** (PROPOSED): JSON blob in object storage — `figmaNodesResponse`, `extraction`, `schemaVersion`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of successful extraction jobs create `design_snapshots` row with `ephemeral` policy (FR-007).
- **SC-002**: 100% of expired snapshots removed within 1 hour of `expires_at` by cleanup scheduler (FR-010).
- **SC-003**: Zero snapshots with `retention_policy='ephemeral'` and `expires_at` null (FR-003).
- **SC-004**: Reports remain queryable after snapshot deletion (CONFIRMED separate persistence).

## Codebase Fit Analysis

| Area | Status | Evidence | US-042 Action |
|------|--------|----------|---------------|
| `design_snapshots` table | **NOT IMPLEMENTED** | `database-schema.md` PROPOSED | Migration |
| Object storage | **NOT IMPLEMENTED** | ADR-004; no MinIO in compose | Add adapter + MinIO |
| `PipelineContext` | **CONFIRMED in-memory** | `apps/worker/src/pipeline/pipeline.types.ts` | Persist after extraction |
| Reports/findings | **CONFIRMED separate** | `report-generation.stage.ts` | No change |
| US-035 deferred note | **CONFIRMED** | `async-validation-job` A-035-03 | Replace in-memory-only |
| Prior spec deferrals | **CONFIRMED** | Multiple specs cite US-042 | Implement now |

## Assumptions

- **A-042-01**: 48h TTL satisfies BRD §8 for MVP (A-04; PROPOSED within 24–72h).
- **A-042-02**: MinIO in `docker-compose` acceptable for local/S3-compatible API (PROPOSED).
- **A-042-03**: Snapshot needed for pipeline stages within same job run — persistence primarily for TTL enforcement and worker resilience (PROPOSED).
- **A-042-04**: Re-fetch from Figma after TTL expiry is acceptable per ADR-004 trade-off (CONFIRMED).

## Dependencies

| Dependency | Status |
|------------|--------|
| US-010–US-015 | **COMPLETE** — extraction |
| US-035 | **LARGELY COMPLETE** — pipeline |
| US-043 | **Out of scope** — consented retention |

## Out of Scope

- Consent workflow and `retention_policy: consented` (US-043, OQ-06)
- Report/findings/scores retention policy changes
- User-facing retention settings UI
- Legal metadata fields (OQ-06)
- Cross-region replication

## Open Questions

| ID | Question | Default |
|----|----------|---------|
| OQ-042-01 | Exact TTL hours for MVP? | **48h** (PROPOSED) |
| OQ-042-02 | MinIO vs cloud S3 in production? | **S3-compatible adapter**; env-driven endpoint |
| OQ-042-03 | Delete snapshot immediately after report generation vs retain until TTL? | **Retain until TTL** — supports re-processing/debug within window |

## Evidence & Traceability

| FR | Source |
|----|--------|
| FR-001–FR-003 | `database-schema.md`; ADR-004; US-042 AC1, AC3 |
| FR-004–FR-006 | ADR-004; GR-033 |
| FR-007–FR-009 | US-042 AC1, AC3; pipeline integration |
| FR-010–FR-012 | US-042 AC2 |
| FR-013–FR-014 | GR-033; BRD §8 |
