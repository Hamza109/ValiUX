# Tasks: Ephemeral Design Data Retention

**Input**: Design documents from `/specs/ephemeral-design-data-retention/`

**Prerequisites**: `plan.md`, `spec.md`, **US-035 COMPLETE**, **US-010–US-015 COMPLETE**

**Tests**: Unit (GR-040); integration with storage adapter (GR-041)

**Organization**: Tasks by user story. Branch `042-ephemeral-design-data-retention`.

**Date**: July 6, 2026

---

## Phase 1: Setup — Storage Package & Infrastructure (Priority: P1)

**Goal**: MinIO in compose; storage package scaffold

**Requirements**: FR-004, FR-005

- [ ] T001 Add MinIO service to `infra/docker-compose.yml` with bucket init; document ports 9000/9001 (plan env)
- [ ] T002 [P] Create `packages/design-snapshot-storage/package.json` workspace `@ux-validator/design-snapshot-storage` (FR-005)
- [ ] T003 [P] Create `packages/design-snapshot-storage/src/storage-adapter.interface.ts` — `put`, `get`, `delete` methods (FR-005)
- [ ] T004 [P] Create `packages/design-snapshot-storage/src/s3-storage.adapter.ts` — S3-compatible implementation using `@aws-sdk/client-s3` (FR-004)
- [ ] T005 [P] Create `packages/design-snapshot-storage/src/filesystem-storage.adapter.ts` — dev/CI fallback (FR-005)
- [ ] T006 [P] Create `packages/design-snapshot-storage/src/snapshot-payload.types.ts` — `SnapshotPayload` v1 schema; exclude token fields (FR-006)
- [ ] T007 Unit tests `packages/design-snapshot-storage/test/storage-adapters.spec.ts` — put/get/delete roundtrip (GR-040)
- [ ] T008 Update `.env.example` with `DESIGN_SNAPSHOT_TTL_HOURS`, `OBJECT_STORAGE_*`, `DESIGN_SNAPSHOT_STORAGE_DRIVER` (plan env table)

**Checkpoint**: Storage adapters tested locally

---

## Phase 2: Foundational — Schema & Repository (Priority: P1) BLOCKING

**Goal**: `design_snapshots` table and repository

**Requirements**: FR-001, FR-002, FR-003

- [ ] T009 Create migration `apps/api/src/infrastructure/database/migrations/*-CreateDesignSnapshots.ts` — table per `database-schema.md` with index on `expires_at` (FR-001)
- [ ] T010 Create `apps/api/src/infrastructure/database/entities/design-snapshot.entity.ts` (FR-001)
- [ ] T011 Create `apps/api/src/infrastructure/database/repositories/design-snapshot.repository.ts` — `create`, `findByJobId`, `findExpiredBatch(limit)`, `deleteById` (FR-001, FR-012)
- [ ] T012 Create `apps/api/src/infrastructure/database/utils/snapshot-ttl.util.ts` — `computeExpiresAt(ttlHours)` defaulting to env or 48 (FR-003)
- [ ] T013 Unit test `apps/api/test/design-snapshot.repository.spec.ts` — create with ephemeral policy and expires_at (GR-041)
- [ ] T014 Register entity in TypeORM config / database module (FR-001)

**Checkpoint**: Repository persists snapshot metadata

---

## Phase 3: User Story 1 — Persist Ephemeral Snapshot (Priority: P1) 🎯

**Goal**: Worker writes snapshot after extraction

**Independent Test**: Mock pipeline through extraction; verify DB row + storage object

**Requirements**: FR-007, FR-008, FR-009, FR-014

- [ ] T015 [US1] Create `apps/worker/src/pipeline/design-snapshot.service.ts` — serialize payload, call storage adapter, insert via repository; set `retention_policy: ephemeral` (FR-007, FR-009)
- [ ] T016 [US1] Modify `apps/worker/src/pipeline/stages/design-extraction.stage.ts` — on success invoke `design-snapshot.service` (FR-007)
- [ ] T017 [US1] Create `apps/worker/src/pipeline/snapshot-loader.ts` — `loadSnapshotIntoContext(ctx)` if extraction missing but row exists (FR-008)
- [ ] T018 [US1] Wire storage adapter in worker bootstrap from env `DESIGN_SNAPSHOT_STORAGE_DRIVER` (FR-005)
- [ ] T019 [US1] Integration test `apps/worker/test/design-snapshot.integration.spec.ts` — extraction creates snapshot with correct TTL (GR-041)
- [ ] T020 [US1] Assert snapshot payload excludes token in unit test (FR-006, GR-033)

**Checkpoint**: Successful jobs persist ephemeral snapshots

---

## Phase 4: User Story 2 — Auto-Delete Expired (Priority: P1) 🎯

**Goal**: Scheduled cleanup job

**Independent Test**: Expired row + object removed after cleanup run

**Requirements**: FR-010, FR-011, FR-012, FR-013

- [ ] T021 [US2] Create `apps/api/src/modules/retention/snapshot-cleanup.service.ts` — batch delete expired snapshots (FR-010, FR-012)
- [ ] T022 [US2] Create `apps/api/src/modules/retention/retention.module.ts` — register cleanup with `@Cron('*/15 * * * *')` or export for worker (FR-010)
- [ ] T023 [US2] Implement delete order: storage `delete(storage_ref)` then repository `deleteById` with error handling (FR-011)
- [ ] T024 [US2] Integration test `apps/api/test/snapshot-cleanup.integration.spec.ts` — expired removed, non-expired kept (GR-041)
- [ ] T025 [US2] Unit test cleanup logging — no payload or token in log output (FR-013, GR-033)

**Checkpoint**: Expired snapshots auto-deleted

---

## Phase 5: User Story 3 — No Permanent Storage (Priority: P1) 🎯

**Goal**: Enforce ephemeral-only MVP policy

**Independent Test**: Audit inserts — all `ephemeral`, all have `expires_at`

**Requirements**: FR-002, FR-009

- [ ] T026 [US3] Add repository guard rejecting `retention_policy !== 'ephemeral'` in MVP create path (FR-002)
- [ ] T027 [US3] Integration test — completed job report exists after snapshot cleanup simulation (SC-004)
- [ ] T028 [US3] Document retention behavior in `docs/architecture/design-extraction-integration.md` — update US-042 status from deferred to active (GR-073)

**Checkpoint**: Governance AC3 verified

---

## Phase 6: Polish

- [ ] T029 Run pipeline benchmark `npm run benchmark:pipeline -w @ux-validator/worker` — confirm < 30s with snapshot write (NFR-001)
- [ ] T030 [P] Export `packages/design-snapshot-storage/src/index.ts` and add to root build (GR-070)
- [ ] T031 Run `npm run test` and lint affected workspaces (GR-071, GR-072)

---

## Dependencies & Execution Order

```text
Phase 1 (T001–T008) ──► Phase 2 (T009–T014) BLOCKING
                              │
                    Phase 3 US1 (T015–T020)
                              │
                    Phase 4 US2 (T021–T025)
                              │
                    Phase 5 US3 (T026–T028)
                              ▼
                         Phase 6 (T029–T031)
```

**Total**: 31 tasks (T001–T031)

---

## Parallel Opportunities

- T003–T006 parallel after T002
- T021–T025 can start after T011 completes (cleanup does not require worker persist for unit tests — mock repo)

---

## Implementation Strategy

1. Land storage package + migration first (Phases 1–2)
2. Worker persist (Phase 3) — delivers AC1
3. Cleanup (Phase 4) — delivers AC2
4. Policy guards + docs (Phase 5) — delivers AC3
