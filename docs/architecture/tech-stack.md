# Technology Stack — AI UX Validator Platform (Phase 1)

**Version:** 1.0  
**Date:** July 3, 2026  
**Status:** Proposed  
**Evidence:** `docs/ux-validator-brd.md` (v1.0); `.specify/memory/constitution.md`

> **All technology choices below are PROPOSED.** The BRD does not specify a technology stack. Each recommendation is justified against confirmed requirements and governance rules.

---

## Evidence Classification

| Label | Meaning |
|-------|---------|
| **CONFIRMED** | Requirement from BRD/NFR |
| **PROPOSED** | Recommended technology |
| **NOT EVIDENCED** | Not specified in inputs |

---

## Stack Summary

| Layer | PROPOSED Choice | Version Target |
|-------|-----------------|----------------|
| Frontend | React + Next.js (App Router) | Next.js 15+, React 19 |
| Styling | Tailwind CSS + shadcn/ui | Latest stable |
| Frontend state | TanStack Query + React Context (auth) | v5 |
| Backend | Node.js + NestJS | Node 22 LTS, NestJS 11 |
| API style | REST + OpenAPI 3.1 | — |
| Primary database | PostgreSQL | 16+ — **CONFIRMED** (ADR-010, stakeholder decision) |
| Cache / queue | Redis | 7+ |
| Job queue | BullMQ | Latest stable |
| Object storage | S3-compatible (AWS S3 / MinIO) | — |
| PDF export | Puppeteer or PDFKit | — |
| AI provider | OpenAI API (pluggable adapter) | — |
| Auth | Local email/password + JWT (`@nestjs/jwt`, Passport) — **CONFIRMED** (stakeholder decision, July 3, 2026) |
| Secrets | Cloud secret manager + env vars | GR-032 |
| Containerization | Docker | — |
| Orchestration | Docker Compose (dev); Kubernetes (prod) | OQ-03 |
| CI/CD | GitHub Actions | — |
| Monitoring | OpenTelemetry + Prometheus + Grafana | GR-080 |
| Logging | Structured JSON logs (Pino) | GR-033 |
| Error tracking | Sentry | PROPOSED |

---

## Frontend

### PROPOSED: React + Next.js

| Justification | BRD / Governance Reference |
|---------------|---------------------------|
| Supports interactive report UI with fast navigation | BRD §7.9 |
| Server-side rendering optional for report pages | Performance NFR < 5s load |
| Mature ecosystem for PDF-triggered downloads and responsive layouts | GR-010 |
| TypeScript-first for maintainability | GR-001, modular codebase |

### PROPOSED: TanStack Query

| Justification | Reference |
|---------------|-----------|
| Polling validation job status without blocking UI | BRD §6, GR-011 |
| Caching report data for interactive views | BRD §7.9, < 5s load |
| Separates data fetching from UI components | GR-001 |

### PROPOSED: Tailwind CSS + shadcn/ui

| Justification | Reference |
|---------------|-----------|
| Rapid, consistent component library | GR-010, GR-014 |
| Accessible primitives (WCAG AA target) | GR-014 |
| Responsive design utilities | GR-010 |

### NOT EVIDENCED

- Mobile native app — BRD implies web application only.

---

## Backend

### PROPOSED: Node.js + NestJS

| Justification | Reference |
|---------------|-----------|
| Modular module architecture aligns with modular validators | BRD §8 Maintainability |
| Built-in DI, guards, pipes for validation and auth | GR-020, GR-030 |
| TypeScript parity with frontend | Maintainability |
| Strong ecosystem for Figma REST integration | BRD §7.2 |

### PROPOSED: REST API

| Justification | Reference |
|---------------|-----------|
| BRD does not specify GraphQL or gRPC | — |
| Straightforward contract for report export and job polling | GR-021, GR-023 |

### Alternatives Considered

| Alternative | Why Not Selected (PROPOSED) |
|-------------|----------------------------|
| Python FastAPI | Viable for AI/rules; team uniformity favors TypeScript full-stack |
| Serverless-only | 30s validation pipeline better suited to worker model |

---

## Database

### PROPOSED: PostgreSQL 16+

| Justification | Reference |
|---------------|-----------|
| Relational model for users, jobs, reports, findings | BRD §7.7–§7.9 |
| JSONB for flexible report sections | BRD §7.9 |
| ACID for job state transitions | BRD §8 Reliability |
| Index optimization; N+1 prohibition | GR-052 |

### PROPOSED: Redis

| Justification | Reference |
|---------------|-----------|
| Job queue backing store | 30s async validation |
| Short-lived cache for report fragments | < 5s report load |
| Rate limiting counters | Scalability NFR |

---

## Authentication

### CONFIRMED: Local Email/Password + JWT

| Field | Detail |
|-------|--------|
| **Status** | **CONFIRMED** — stakeholder decision (July 3, 2026); resolves OQ-01 |
| **Credential model** | Email + password against `users.password_hash` (bcrypt) |
| **Token mechanism** | JWT Bearer via `@nestjs/jwt` + Passport |
| **Session expiry** | 1 day (`JWT_EXPIRES_IN=86400` seconds); resolves OQ-01a |
| **Adapter** | `LocalCredentialsAuthAdapter` implementing `AuthAdapter` interface (ADR-003) |

| Justification | Reference |
|---------------|-----------|
| BRD requires secure authentication | BRD §7.1, §8 |
| Pluggable adapter allows future SSO without rewrite | ADR-003 |
| JWT supports stateless API auth for SPA | `api-contract.md` POST `/auth/login` |

### Future Alternatives (not Phase 1)

- Auth0 / Clerk (managed SSO)
- Auth.js OAuth providers
- Enterprise SAML via IdP adapter

These remain available via ADR-003 adapter swap; not selected for US-001.

## Figma Integration

### CONFIRMED: Figma REST API

- BRD §7.2, §7.3

### PROPOSED: Custom Figma Connector Module (TypeScript)

| Justification | Reference |
|---------------|-----------|
| Abstract API behind adapter | BRD §12 risk mitigation |
| URL parsing for file ID and node ID | BRD §7.2 |

### PROPOSED: Token Storage

- Encrypted vault reference in database; secret in KMS/secret manager
- ASSUMPTION A-01: user-provided Personal Access Token until OQ-04 resolved

---

## AI Engine

### PROPOSED: OpenAI API (GPT-4 class model) via Adapter Interface

| Justification | Reference |
|---------------|-----------|
| Strong reasoning for UX analysis dimensions | BRD §7.6, §10 |
| Pluggable adapter supports model updates independently | BRD §8 Maintainability |
| Grounded prompts with design extraction + rule findings | BRD §12 AI hallucination mitigation |

### PROPOSED: Prompt Orchestration Module

- Structured input schema from extracted design model
- Explicit instruction to avoid unsupported assumptions (BRD §10)

**NOT EVIDENCED:** Specific model, provider, or hosting (OQ-02).

---

## Rule Validation Engine

### PROPOSED: TypeScript Plugin Architecture

| Justification | Reference |
|---------------|-----------|
| One validator module per category family | BRD §7.5, §9 |
| Versioned rule sets in database | BRD §8, §12 |
| Unit testable business logic | GR-040 |

### Validation Libraries (PROPOSED)

- Color contrast: custom WCAG contrast calculator
- Typography/spacing: deterministic threshold rules from `rule_sets.config`

---

## Reporting & Export

### CONFIRMED Requirements

- Interactive web view, PDF, JSON (BRD §7.9)

### PROPOSED

| Format | Technology | Justification |
|--------|------------|---------------|
| JSON | Canonical API response / DB payload | Machine-readable export |
| PDF | Puppeteer rendering report HTML template | High-fidelity layout from same report view |
| Web | React report module | BRD §7.9 interactive view |

---

## Storage

### PROPOSED: S3-Compatible Object Storage

| Use Case | Reference |
|----------|-----------|
| Ephemeral Figma design snapshots | BRD §8 — no permanent storage without consent |
| Optional PDF artifact cache | Performance |

---

## Infrastructure

### PROPOSED: Docker Containers

| Service | Container |
|---------|-----------|
| Web (Next.js) | `ux-validator-web` |
| API (NestJS) | `ux-validator-api` |
| Worker (NestJS worker process) | `ux-validator-worker` |
| PostgreSQL | `postgres` |
| Redis | `redis` |

### PROPOSED: Kubernetes (Production)

| Justification | Reference |
|---------------|-----------|
| Multiple concurrent users | BRD §8 Scalability |
| Independent scaling of API vs worker | Validation < 30s under load |
| Rolling deployments and rollback | GR-080 |

**NOT EVIDENCED:** Cloud vendor, region (OQ-03).

### PROPOSED Cloud Candidates

- AWS (EKS, RDS, ElastiCache, S3, Secrets Manager)
- GCP (GKE, Cloud SQL, Memorystore, GCS)
- Azure (AKS, PostgreSQL Flexible, Blob Storage)

Selection pending OQ-03.

---

## CI/CD

### PROPOSED: GitHub Actions

| Pipeline Stage | Governance |
|----------------|------------|
| Lint | GR-071 |
| Unit tests | GR-040 |
| Integration tests | GR-041 |
| E2E (critical journey) | GR-042 |
| Build validation | GR-070 |
| Docker image publish | GR-080 |

---

## Monitoring & Logging

### PROPOSED: OpenTelemetry + Prometheus + Grafana

| Justification | Reference |
|---------------|-----------|
| Validation duration metrics (30s SLO) | BRD §8 Performance |
| API latency (500ms target) | GR-051 |
| Deployment readiness | GR-080 |

### PROPOSED: Structured Logging (Pino)

- No tokens/passwords in logs (GR-033)
- Correlation IDs across API and worker

### PROPOSED: Sentry

- Error tracking for Figma/AI upstream failures (BRD §8 Reliability)

---

## Security Tooling

| Tool | Purpose | Governance |
|------|---------|------------|
| Secret manager | API keys, DB credentials, encryption keys | GR-032 |
| Dependabot / Snyk | Dependency vulnerability scanning | GR-034 |
| TLS termination | Encrypted communication | BRD §8 Security |
| OWASP ZAP (CI) | Security regression scans | PROPOSED |

---

## Testing Stack (PROPOSED)

| Layer | Tool |
|-------|------|
| Unit | Vitest (frontend), Jest (backend) |
| Integration | Supertest + Testcontainers (PostgreSQL, Redis) |
| E2E | Playwright — login → validate URL → report → export |
| Contract | OpenAPI schema validation |

Governance: GR-040, GR-041, GR-042.

---

## Open Questions Affecting Stack

| ID | Question | Stack Impact |
|----|----------|--------------|
| OQ-01 | Auth provider | **Resolved** — local email/password + JWT |
| OQ-02 | AI provider | SDK, hosting, cost model |
| OQ-03 | Deployment environment | Cloud services selection |
| OQ-04 | Figma token model | OAuth app vs PAT vault |

---

## Governance Traceability

- **GR-093:** All stack items labeled PROPOSED unless CONFIRMED by BRD.
- **GR-094:** Justifications reference BRD sections and governance rule IDs.
- **GR-095:** No critical stack decision presented as confirmed fact.
