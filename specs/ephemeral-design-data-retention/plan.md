# Implementation Plan: Ephemeral Design Data Retention

**Branch**: `042-ephemeral-design-data-retention` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/ephemeral-design-data-retention/spec.md`

## Summary

Implement **ephemeral design snapshot persistence** per ADR-004: add `design_snapshots` PostgreSQL table, S3-compatible object storage (MinIO locally), worker persistence after `design_extraction`, and a scheduled cleanup job deleting expired blobs and rows. Reports, findings, and scores remain unchanged.

---

## Technical Context

**Language/Version**: TypeScript — Node.js 20+ — **CONFIRMED**

**Primary Dependencies**: NestJS worker/API, TypeORM or existing migration framework — **CONFIRMED** (`apps/api` migrations pattern); `@aws-sdk/client-s3` or MinIO client — **PROPOSED**

**Storage**: PostgreSQL `design_snapshots` + S3-compatible object store — **PROPOSED**

**Testing**: Jest unit + integration with MinIO testcontainer or filesystem adapter — **CONFIRMED** (GR-040, GR-041)

**Target Platform**: `apps/worker`, `apps/api` (migration), new `packages/design-snapshot-storage` — **PROPOSED**

**Performance Goals**: Snapshot write < 2s p95 (NFR-001)

**Constraints**: No tokens in stored payloads or logs (GR-033); batch cleanup (GR-052)

**Scale/Scope**: ~20–30 new/modified files; 1 migration; 1 docker-compose service

---

## Constitution Check

| Gate | Rule ID | Status |
|------|---------|--------|
| Single responsibility | GR-002 | **Pass** — storage package isolated |
| Reuse extraction types | GR-003 | **Pass** — reuse design-extractor outputs |
| Input validation | GR-020 | **Pass** — TTL env validated |
| Secure logging | GR-033 | **Pass** — redact payloads |
| Integration tests | GR-041 | **Pass** — cleanup + persist tests |
| DB optimization | GR-052 | **Pass** — batch cleanup, index on `expires_at` |
| Anti-hallucination | GR-093 | **Pass** — PROPOSED vs CONFIRMED labeled |

---

## Project Structure

```text
packages/design-snapshot-storage/
├── package.json
├── src/
│   ├── index.ts
│   ├── snapshot-payload.types.ts
│   ├── storage-adapter.interface.ts
│   ├── s3-storage.adapter.ts
│   └── filesystem-storage.adapter.ts
└── test/

apps/api/
├── src/infrastructure/database/
│   ├── entities/design-snapshot.entity.ts          # NEW
│   ├── repositories/design-snapshot.repository.ts  # NEW
│   └── migrations/XXXX-design-snapshots.ts         # NEW
└── src/modules/retention/
    ├── retention.module.ts                         # NEW — schedules cleanup
    └── snapshot-cleanup.service.ts                 # NEW

apps/worker/
├── src/pipeline/stages/design-extraction.stage.ts  # MODIFY — persist snapshot
└── src/pipeline/snapshot-loader.ts                 # NEW — load from storage

infra/docker-compose.yml                            # MODIFY — add MinIO
.env.example                                        # MODIFY — storage env vars
```

**Structure Decision**: Shared `packages/design-snapshot-storage` used by worker (write/read) and API retention module (cleanup delete). Repository in API layer matches existing pattern; worker imports repository via shared package or duplicated thin client — **PROPOSED**: repository in `apps/api` with worker using `@ux-validator/design-snapshot-storage` + direct DB access in worker mirroring validation-job repository pattern.

---

## Data Model

### `design_snapshots` (PROPOSED — from `database-schema.md`)

| Column | Value |
|--------|-------|
| `retention_policy` | `'ephemeral'` only in MVP |
| `expires_at` | `created_at + TTL hours` |
| `storage_ref` | `design-snapshots/{jobId}/{snapshotId}.json` |

### SnapshotPayload (PROPOSED JSON)

```json
{
  "schemaVersion": 1,
  "figmaFileId": "string",
  "figmaNodeId": "string",
  "figmaNodesResponse": {},
  "extraction": {}
}
```

**Excluded**: `token`, PAT, Authorization headers (GR-033).

---

## Worker Flow Change

```text
figma_fetch → design_extraction
                    │
                    ├─► PipelineContext.extraction (existing)
                    └─► DesignSnapshotRepository.create + StorageAdapter.put (NEW)
                              │
component_classification ← reads ctx (unchanged if same process)
```

**OQ-042-03 decision**: Retain snapshot until TTL even after report generated — enables debugging and aligns with "temporary storage" not "delete immediately."

---

## Cleanup Architecture (PROPOSED)

- **Scheduler**: BullMQ repeatable job `snapshot-cleanup` every 15 minutes in worker OR NestJS `@Cron` in API retention module.
- **Algorithm**: `SELECT id, storage_ref FROM design_snapshots WHERE expires_at < now() LIMIT 100` → delete object → delete row.
- **Idempotency**: Ignore 404 on object delete if already removed.

---

## Environment Variables (PROPOSED)

| Variable | Default | Purpose |
|----------|---------|---------|
| `DESIGN_SNAPSHOT_TTL_HOURS` | `48` | Ephemeral TTL |
| `OBJECT_STORAGE_ENDPOINT` | `http://localhost:9000` | MinIO |
| `OBJECT_STORAGE_BUCKET` | `ux-validator-design` | Bucket name |
| `OBJECT_STORAGE_ACCESS_KEY` | — | MinIO credentials |
| `OBJECT_STORAGE_SECRET_KEY` | — | MinIO credentials |
| `OBJECT_STORAGE_FORCE_PATH_STYLE` | `true` | MinIO compatibility |
| `DESIGN_SNAPSHOT_STORAGE_DRIVER` | `s3` | `s3` or `filesystem` |

---

## Testing Strategy

| Test | Scope |
|------|-------|
| Unit | Storage adapter put/get/delete; TTL calculation; payload serialization |
| Integration | Worker stage creates row + object; cleanup removes both |
| Regression | Pipeline still completes < 30s with snapshot write (benchmark) |

---

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| MinIO ops overhead | Filesystem driver for CI |
| Orphan objects if DB insert fails | Write DB first with pending ref, then object; or compensating cleanup |
| Large snapshot size | Compress JSON gzip before upload (PROPOSED optional T) |
| Worker/API duplication | Shared storage package |

---

## Out of Scope

- US-043 consent
- User-facing retention UI
- Report retention changes
