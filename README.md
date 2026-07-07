# UX Validator

AI-powered UX validation platform for Figma designs.

## Quick start (User Login feature)

### Prerequisites
- Node.js 20+
- Docker (optional, for PostgreSQL)

### Setup

```bash
cp .env.example .env
npm install
npm run build -w @ux-validator/shared-types
npm run db:up          # PostgreSQL on localhost:5433
npm run db:migrate:dev -w @ux-validator/api
```

If port 5433 is in use, update `DATABASE_URL` in `.env` to match your local PostgreSQL.

### Development

Unit tests run automatically before each dev server starts. If tests fail, the server will not start.

```bash
# Terminal 1 — API (http://localhost:3001, Swagger at http://localhost:3001/docs)
npm run dev:api

# Terminal 2 — Web (http://localhost:3000)
npm run dev:web
```

### Test credentials (dev seed)
- **Email:** `designer@test.com`
- **Password:** `password123`

### Tests

```bash
npm run build -w @ux-validator/shared-types   # required before API start
npm run test -w @ux-validator/api   # unit tests
npm run test -w @ux-validator/web   # unit tests
npm run db:up && npm run db:migrate:dev -w @ux-validator/api   # required for E2E login
npm run test:e2e -w @ux-validator/web  # needs API on :3001 with DB (Playwright starts it if not running)
```

## Monorepo structure

```
apps/api/     NestJS REST API (auth, health)
apps/web/     Next.js 15 frontend
packages/shared-types/
infra/        Docker Compose, SQL migrations
specs/        Spec Kit feature docs
docs/         Architecture, backlog, design
```
