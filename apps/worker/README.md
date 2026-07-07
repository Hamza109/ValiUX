# UX Validator Worker

Background worker for the async validation pipeline (US-035).

## Prerequisites

- PostgreSQL running (`npm run db:up` from repo root)
- Redis running (included in `infra/docker-compose.yml`)
- API `.env` configured with `DATABASE_URL`, `FIGMA_TOKEN_ENCRYPTION_KEY`, and `REDIS_URL`

Default Redis URL: `redis://localhost:6379`

## Start worker

```bash
npm run start:dev -w @ux-validator/worker
```

## Pipeline stages

1. `url_validation`
2. `figma_fetch`
3. `design_extraction`
4. `component_classification`
5. `rule_validation` (stub)
6. `ai_review` (stub)
7. `scoring` (stub)
8. `report_generation` (stub)

Set `FIGMA_CONNECTOR_MOCK=true` for local pipeline tests without calling Figma.

## Benchmark

```bash
npm run benchmark:pipeline -w @ux-validator/worker
```
