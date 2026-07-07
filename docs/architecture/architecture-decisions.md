# Architecture Decision Records — AI UX Validator Platform (Phase 1)

**Version:** 1.0  
**Date:** July 3, 2026  
**Status:** Proposed  
**Evidence:** `docs/ux-validator-brd.md`, `.specify/memory/constitution.md`, `.cursor/agent-handoffs/handoff.md`

> All decisions below are **PROPOSED** unless marked **CONFIRMED** (mandated by BRD).

---

## ADR-001: Async Job-Based Validation Pipeline

| Field | Detail |
|-------|--------|
| **Status** | PROPOSED |
| **Problem** | BRD requires validation to complete within 30 seconds and involves multiple sequential stages (Figma fetch, extraction, classification, rules, AI, scoring). Synchronous HTTP request/response risks timeouts and poor UX. |
| **Decision** | Use an asynchronous validation job model: `POST /validations` returns `202 Accepted` with `jobId`; client polls status; worker executes pipeline. |
| **Alternatives** | (1) Synchronous API — rejected due to timeout risk. (2) WebSockets only — rejected; polling simpler for Phase 1. (3) Server-Sent Events — viable future enhancement. |
| **Trade-offs** | (+) Meets performance NFR; scalable workers. (−) Additional queue infrastructure; polling UX complexity. |
| **Reasoning** | BRD §8 Performance (< 30s) and §14 multi-stage workflow support async processing. GR-011 requires loading states — maps to job progress UI. |
| **Evidence** | BRD §6, §8, §14 |

---

## ADR-002: Figma Connector Abstraction Layer

| Field | Detail |
|-------|--------|
| **Status** | PROPOSED (mitigation CONFIRMED in BRD §12) |
| **Problem** | BRD identifies risk of Figma API changes breaking integration. |
| **Decision** | All Figma API access flows through a `FigmaConnector` adapter in isolated package (`packages/figma-connector`). |
| **Alternatives** | Direct Figma SDK calls scattered in services — rejected. |
| **Trade-offs** | (+) Single point of change; testable mocks. (−) Initial abstraction overhead. |
| **Reasoning** | Explicit BRD mitigation: "Abstract integration behind a connector layer" (§12). |
| **Evidence** | BRD §7.2, §12 |

---

## ADR-003: Pluggable Authentication Adapter

| Field | Detail |
|-------|--------|
| **Status** | **CONFIRMED** (OQ-01 resolved July 3, 2026) |
| **Problem** | BRD requires secure authentication (§7.1, §8) but did not specify provider. |
| **Decision** | Local email/password credentials via `LocalCredentialsAuthAdapter`; JWT Bearer tokens (`@nestjs/jwt`); session expiry 1 day (`JWT_EXPIRES_IN=86400`). Adapter interface retained for future IdP swap. |
| **Alternatives** | Hard-code single provider — rejected due to unknown requirements. |
| **Trade-offs** | (+) Flexibility for SSO later. (−) Slightly more complex initial setup. |
| **Reasoning** | Handoff blocking question OQ-01; GR-030 requires auth but not specific technology. |
| **Evidence** | BRD §7.1, §8; handoff OQ-01; GR-030 |

---

## ADR-004: Ephemeral Design Storage with Consent Gate

| Field | Detail |
|-------|--------|
| **Status** | PROPOSED |
| **Problem** | BRD states: "No permanent storage of customer Figma files without consent" (§8 Security). Validation requires temporary access to design data. |
| **Decision** | Store extracted design snapshots in object storage with TTL (`retention_policy: ephemeral`). Long-term retention requires explicit `consented` flag and user workflow (TBD OQ-06). |
| **Alternatives** | (1) No storage — re-fetch from Figma on every report view — increases API load. (2) Permanent storage by default — violates BRD security requirement. |
| **Trade-offs** | (+) Compliance with security NFR. (−) Re-validation needed after TTL expiry. |
| **Reasoning** | Direct BRD security constraint. |
| **Evidence** | BRD §8 Security |

---

## ADR-005: Modular Rule Engine with Versioned Rule Sets

| Field | Detail |
|-------|--------|
| **Status** | PROPOSED |
| **Problem** | BRD requires modular validators, configurable rule sets, easy addition of UX rules, and mitigation for rule conflicts (§8 Maintainability, §12). |
| **Decision** | Implement rule engine as plugin registry; rules configured via versioned `rule_sets` table; one validator class per category family. |
| **Alternatives** | Monolithic validation script — rejected; violates maintainability NFR. |
| **Trade-offs** | (+) Extensible; testable per validator. (−) Orchestration complexity. |
| **Reasoning** | BRD §7.5, §8, §9, §12. |
| **Evidence** | BRD §7.5, §8, §9, §12 |

---

## ADR-006: Grounded AI Review with Rule Engine Context

| Field | Detail |
|-------|--------|
| **Status** | PROPOSED (grounding approach CONFIRMED in BRD §12) |
| **Problem** | BRD identifies AI hallucination risk and requires AI to avoid unsupported assumptions (§10, §12). |
| **Decision** | AI review receives structured extracted design model + rule-engine findings as mandatory prompt context. AI outputs separate `ai_review` findings merged in scoring/report stages. |
| **Alternatives** | AI-only analysis without rules — rejected; increases hallucination risk per BRD. |
| **Trade-offs** | (+) Traceable, grounded outputs. (−) Larger prompts; token cost. |
| **Reasoning** | BRD mitigation: "Ground AI prompts with extracted design data and rule-engine findings." |
| **Evidence** | BRD §7.6, §10, §12 |

---

## ADR-007: Separate Scoring Engine

| Field | Detail |
|-------|--------|
| **Status** | PROPOSED |
| **Problem** | BRD requires six distinct scores (0–100) distinct from individual findings (§7.7). |
| **Decision** | Dedicated scoring module aggregates rule pass rates, severity-weighted findings, and AI signals into six category scores. |
| **Alternatives** | Embed scoring in report builder — rejected; violates single responsibility (GR-002). |
| **Trade-offs** | (+) Testable, tunable weights. (−) Scoring formula not defined in BRD — requires calibration. |
| **Reasoning** | BRD §7.7; GR-002. |
| **Evidence** | BRD §7.7 |
| **Open item** | Exact weighting formula: **NOT EVIDENCED** in BRD |

---

## ADR-008: REST API with Standard Response Envelope

| Field | Detail |
|-------|--------|
| **Status** | PROPOSED |
| **Problem** | Need consistent client/server contract; governance requires input validation and consistent responses. |
| **Decision** | REST JSON API versioned at `/v1`; standard success/error envelope; OpenAPI documentation. |
| **Alternatives** | GraphQL — not required by BRD; adds complexity. gRPC — poor browser fit for Phase 1. |
| **Trade-offs** | (+) Simple; well-documented. (−) Multiple round trips for related data. |
| **Reasoning** | GR-021, GR-023; BRD does not specify API style. |
| **Evidence** | GR-020, GR-021, GR-023 |

---

## ADR-009: Monorepo with Shared Domain Packages

| Field | Detail |
|-------|--------|
| **Status** | PROPOSED |
| **Problem** | Multiple complex domains (Figma, rules, AI, scoring) must evolve independently per maintainability NFR. |
| **Decision** | Turborepo/npm workspaces monorepo: `apps/web`, `apps/api`, shared `packages/*` domain libraries. |
| **Alternatives** | Polyrepo — rejected for Phase 1 coordination overhead. Single app folder — rejected; poor modularity. |
| **Trade-offs** | (+) Shared types; atomic changes. (−) Build tooling complexity. |
| **Reasoning** | BRD §8 Maintainability; GR-002, GR-005. |
| **Evidence** | BRD §8; GR-002, GR-005 |

---

## ADR-010: PostgreSQL as Primary Data Store

| Field | Detail |
|-------|--------|
| **Status** | **CONFIRMED** (stakeholder decision July 3, 2026) |
| **Problem** | Need persistent storage for users, jobs, reports, findings, scores with relational integrity. |
| **Decision** | PostgreSQL with JSONB for flexible report sections. |
| **Alternatives** | MongoDB — viable for documents but weaker relational constraints for RBAC. SQLite — insufficient for concurrent enterprise use (BRD §8 Scalability). |
| **Trade-offs** | (+) ACID, JSONB flexibility, mature ops. (−) Requires managed service in production. |
| **Reasoning** | BRD §8 Scalability; GR-052. |
| **Evidence** | BRD §7.7–§7.9, §8 |

---

## ADR-011: PDF Export via HTML Rendering

| Field | Detail |
|-------|--------|
| **Status** | PROPOSED |
| **Problem** | BRD requires PDF export alongside interactive web view (§7.9). |
| **Decision** | Generate PDF from server-side HTML template matching report structure (Puppeteer). JSON export uses canonical report API payload. |
| **Alternatives** | Client-side PDF only — inconsistent output. LaTeX — poor fit for design report layout. |
| **Trade-offs** | (+) Visual parity with web report. (−) Puppeteer resource usage in worker/export service. |
| **Reasoning** | BRD §7.9 dual export requirement. |
| **Evidence** | BRD §7.9 |

---

## ADR-012: Kubernetes for Production Deployment

| Field | Detail |
|-------|--------|
| **Status** | PROPOSED |
| **Problem** | BRD requires multiple concurrent users, large files, modular engines, monitoring, and rollback (§8; GR-080). Cloud vendor not specified (OQ-03). |
| **Decision** | Containerized services on Kubernetes with horizontal pod autoscaling for API and worker tiers. Docker Compose for local dev. |
| **Alternatives** | Serverless — challenging for 30s worker jobs. Single VM — poor scalability. |
| **Trade-offs** | (+) Scalable, rolling deploys. (−) Operational complexity; vendor TBD. |
| **Reasoning** | BRD §8 Scalability; GR-080. |
| **Evidence** | BRD §8; GR-080; OQ-03 |

---

## ADR-013: Findings as First-Class Persisted Entities

| Field | Detail |
|-------|--------|
| **Status** | PROPOSED |
| **Problem** | BRD requires findings with category, severity, description, reason, recommendation, impact, component reference — filterable in interactive report (§7.8, §7.9). |
| **Decision** | Normalize `findings` table separate from report JSON blob; index by severity and category. |
| **Alternatives** | Store all findings only in JSONB — harder to query at scale. |
| **Trade-offs** | (+) Performant filtering; GR-052 compliant. (−) More schema complexity. |
| **Reasoning** | BRD §7.8, §7.9; report load < 5s (§8). |
| **Evidence** | BRD §7.8, §7.9, §8; GR-052 |

---

## Decision Log Summary

| ADR | Title | Status |
|-----|-------|--------|
| ADR-001 | Async job-based validation | PROPOSED |
| ADR-002 | Figma connector abstraction | PROPOSED |
| ADR-003 | Pluggable auth adapter (local email/password + JWT) | **CONFIRMED** |
| ADR-004 | Ephemeral design storage | PROPOSED |
| ADR-005 | Modular rule engine | PROPOSED |
| ADR-006 | Grounded AI review | PROPOSED |
| ADR-007 | Separate scoring engine | PROPOSED |
| ADR-008 | REST API envelope | PROPOSED |
| ADR-009 | Monorepo structure | PROPOSED |
| ADR-010 | PostgreSQL primary store | **CONFIRMED** |
| ADR-011 | PDF via HTML rendering | PROPOSED |
| ADR-012 | Kubernetes production | PROPOSED |
| ADR-013 | Normalized findings | PROPOSED |

---

## Pending Decisions (Blocked by Open Questions)

| Topic | Open Question | Impact |
|-------|---------------|--------|
| Auth provider selection | OQ-01 | ADR-003 implementation detail |
| AI provider/model | OQ-02 | AI adapter SDK, cost, latency |
| Cloud platform | OQ-03 | ADR-012 infrastructure specifics |
| Figma OAuth vs PAT | OQ-04 | Connection UX and security model |
| RBAC permission matrix | OQ-05 | Authorization guards |
| Consent retention UX | OQ-06 | ADR-004 long-term storage path |
| Frame selection flow | OQ-07 | Additional API and UI modules |

---

## Governance Traceability

- **GR-093:** Decisions labeled PROPOSED vs CONFIRMED; no fabricated compliance claims.
- **GR-094:** Each ADR cites BRD sections and/or governance rule IDs.
- **GR-095:** Critical decisions blocked by open questions explicitly listed.
