# Architecture Overview — AI UX Validator Platform (Phase 1)

**Version:** 1.0  
**Date:** July 3, 2026  
**Status:** Proposed (Greenfield)  
**Evidence Sources:** `docs/ux-validator-brd.md` (v1.0), `.specify/memory/constitution.md`, `.cursor/agent-handoffs/handoff.md`

---

## Evidence Classification Legend

| Label | Meaning |
|-------|---------|
| **CONFIRMED** | Explicitly stated in BRD or constitution |
| **PROPOSED** | Architectural recommendation; not specified in BRD |
| **ASSUMPTION** | Reasonable inference pending stakeholder confirmation |
| **NOT EVIDENCED** | Missing from provided inputs |

---

## Executive Summary

The AI UX Validator Platform (Phase 1) is a web application that enables authenticated design stakeholders to paste a Figma file or frame URL, automatically extract design structure via the Figma API, classify UI components, run rule-based UX validation and AI-powered UX review, compute category scores, and present an interactive report with PDF/JSON export.

**CONFIRMED** scope is limited to Figma design validation. Screenshot analysis, website crawling, browser extensions, Figma plugins, design editing, multi-file comparison, version history, and collaboration workflows are explicitly out of scope (BRD §4).

**PROPOSED** architecture uses a modular, job-based backend pipeline behind a responsive web frontend, with a Figma connector abstraction layer, pluggable rule validators, a grounded AI review service, and ephemeral design-data handling aligned with the security requirement to avoid permanent storage of customer Figma files without consent (BRD §8 Security).

---

## System Overview

### Primary Actors

| Actor | Evidence |
|-------|----------|
| UX / UI / Product Designers | CONFIRMED — BRD §5 |
| Product Managers | CONFIRMED — BRD §5 |
| Design Managers, UX Researchers, QA, Engineering, Design System Teams | CONFIRMED — BRD §5 (secondary) |
| Platform system (Figma API, AI provider) | CONFIRMED — BRD §7, §10 |

### Core User Journey

**CONFIRMED** (BRD §6):

1. User logs into the application.
2. User pastes a Figma file or frame URL.
3. System validates the URL.
4. System retrieves design data using the Figma API.
5. System extracts design hierarchy.
6. System identifies UI components.
7. Validation engine executes UX rules.
8. AI analyzes the design.
9. Scores are calculated.
10. User receives an interactive UX report.
11. User exports the report if required.

### High-Level Processing Pipeline

**CONFIRMED** (BRD §14):

```
Figma URL → Figma API Connector → Design Extraction → Component Classification
→ Rule-Based UX Validation → AI UX Review → Scoring Engine → Recommendations
→ Interactive Report & Export
```

---

## Major Components

| Component | Responsibility | Evidence |
|-----------|----------------|----------|
| **Web Client** | Login, URL input, validation status, interactive report, export actions | BRD §6, §7.9 |
| **API Gateway / BFF** | Authentication enforcement, request validation, consistent API responses | BRD §7.1; GR-020, GR-021, GR-030 |
| **Auth Service** | Secure authentication; role-based access enforcement | BRD §7.1, §8 Security; GR-030, GR-031 |
| **Figma Connector** | URL parsing (file ID, node ID), secure Figma API access, error handling | BRD §7.2, §12 |
| **Design Extraction Service** | Parse frames, groups, components, auto layout, typography, colors, images, icons, constraints, variables, instances | BRD §7.3 |
| **Component Classification Service** | Map elements to UI component types (buttons, inputs, forms, cards, nav, etc.) | BRD §7.4 |
| **Rule Validation Engine** | Modular validators for typography, layout, color, buttons, forms, navigation | BRD §7.5, §9; NFR Maintainability |
| **AI UX Review Service** | Visual hierarchy, cognitive load, discoverability, IA, interaction clarity, guidance, CTA, content, error prevention, usability | BRD §7.6, §10 |
| **Scoring Engine** | Overall UX, Accessibility, Visual Design, Consistency, Content, Heuristic (0–100) | BRD §7.7 |
| **Issue & Recommendation Aggregator** | Category, severity, description, reason, recommendation, impact, component reference | BRD §7.8 |
| **Reporting Service** | Executive summary, scores, issues, strengths, improvements, recommendations, component analysis, validation summary; web/PDF/JSON | BRD §7.9 |
| **Export Service** | PDF and JSON report generation | BRD §7.9 |
| **Job Orchestrator** | Async validation pipeline, retries, error recovery | BRD §8 Performance, Reliability |
| **Persistence Layer** | Users, jobs, reports, configuration; consent-gated design artifact retention | BRD §8 Security |
| **Observability** | Logging, monitoring, alerting | BRD §8 Reliability; GR-080 |

---

## Design Principles

| Principle | Rationale | Governance |
|-----------|-----------|------------|
| **Separation of concerns** | UI renders; domain logic in services/modules | GR-001 |
| **Modular validators** | Easy addition of UX rules; independent AI updates | BRD §8 Maintainability |
| **Figma integration abstraction** | Mitigate Figma API change risk | BRD §12 |
| **Grounded AI** | Rule findings + extracted design data in prompts; avoid unsupported assumptions | BRD §10, §12 |
| **Fail gracefully** | Meaningful errors for auth/API failures; retry mechanisms | BRD §7.2, §8 Reliability; GR-012 |
| **Security by default** | Encrypted transport, secure token handling, RBAC, no permanent Figma storage without consent | BRD §8 Security; GR-032, GR-033 |
| **Evidence traceability** | Architecture maps to BRD sections and governance rule IDs | GR-093, GR-094 |
| **Performance budgets** | Validation < 30s; report load < 5s | BRD §8 Performance |
| **Responsive & accessible UI** | Mobile, tablet, desktop; WCAG AA | GR-010, GR-014 |

---

## Requirement Traceability Matrix (Phase 1)

| BRD Ref | Requirement | Architectural Element |
|---------|-------------|------------------------|
| §7.1 | Authentication | Auth Service, API Gateway |
| §7.2 | Figma URL & API integration | Figma Connector |
| §7.3 | Design extraction | Design Extraction Service |
| §7.4 | Component classification | Component Classification Service |
| §7.5 | Rule-based UX validation | Rule Validation Engine (modular) |
| §7.6 | AI UX review | AI UX Review Service |
| §7.7 | UX scoring (6 scores, 0–100) | Scoring Engine |
| §7.8 | Issue prioritization (5 severities) | Issue Aggregator |
| §7.9 | Interactive report + PDF/JSON export | Reporting + Export Services |
| §8 | NFRs (performance, scalability, security, reliability, maintainability) | Job Orchestrator, Observability, modular design |
| §9 | 12 validation categories | Rule engine modules + AI review dimensions |

---

## Confirmed Facts

- Phase 1 validates Figma designs only via URL and Figma API (BRD §4, §7.2).
- Validation categories: Typography, Colors, Layout, Spacing, Accessibility, Forms, Buttons, Navigation, Visual Hierarchy, Content, Consistency, UX Heuristics (BRD §9).
- Six scores: Overall UX, Accessibility, Visual Design, Consistency, Content, Heuristic — each 0–100 (BRD §7.7).
- Five severity levels: Critical, High, Medium, Low, Informational (BRD §7.8).
- Performance targets: validation < 30s; report load < 5s (BRD §8).
- Security: secure token management, encrypted communication, secure auth, RBAC, no permanent Figma storage without consent (BRD §8).
- Known risks: Figma API changes, incorrect component detection, AI hallucinations, large files, rule conflicts — with documented mitigations (BRD §12).

---

## Proposed Architecture Decisions (Summary)

| Decision | Summary |
|----------|---------|
| Async job-based validation | Supports 30s validation NFR without blocking HTTP requests |
| Figma connector layer | Isolates Figma API behind adapter interface |
| Ephemeral design cache | TTL-based storage; long-term retention only with explicit consent |
| BFF + REST API | Standard contract for frontend; documented per GR-023 |
| Modular rule plugins | One module per validation category family |

See `architecture-decisions.md` for full ADR detail.

---

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|------------|-----------------|
| A-01 | Users provide a Figma Personal Access Token (PAT) or OAuth connection for API access | Figma integration design changes |
| A-02 | Validation runs are initiated per pasted URL/frame (single-frame focus for large files) | Scaling and UX flow changes |
| A-03 | Report JSON is canonical; PDF is derived from report data | Export pipeline redesign |
| A-04 | RBAC roles will be defined before implementation (admin, validator user minimum) | Auth schema and authorization rules change |

---

## Risks

| Risk | Source | Mitigation (from BRD / architecture) |
|------|--------|--------------------------------------|
| Figma API changes | BRD §12 | Connector abstraction layer |
| Incorrect component detection | BRD §12 | Rules + AI; continuous improvement path |
| AI hallucinations | BRD §12 | Ground prompts with extracted data and rule findings |
| Large design files | BRD §12 | Process selected frames; optimize parsing |
| Rule conflicts | BRD §12 | Versioned, validated rule sets |
| Undefined auth provider | Handoff | Defer to ADR-003; implement pluggable auth adapter |
| Undefined RBAC roles | Handoff | Minimal role model until stakeholder definition |

---

## Open Questions (Blocking / High Impact)

| ID | Question | Status |
|----|----------|--------|
| OQ-01 | Authentication provider (email/password, SSO, OAuth)? | **NOT EVIDENCED** in BRD |
| OQ-02 | AI model/provider and hosting? | **NOT EVIDENCED** in BRD |
| OQ-03 | Hosting/deployment environment (cloud vendor, region)? | **NOT EVIDENCED** in BRD |
| OQ-04 | Figma token model: user-provided PAT vs platform-managed OAuth app? | **NOT EVIDENCED** in BRD |
| OQ-05 | RBAC role definitions beyond "authenticated users"? | **NOT EVIDENCED** in BRD |
| OQ-06 | Consent workflow for permanent Figma file storage (UI copy, legal basis)? | **NOT EVIDENCED** in BRD |
| OQ-07 | Frame selection UX when URL is file-level only (no node ID)? | **NOT EVIDENCED** in BRD (frame selection is in scope §4) |

---

## Out of Scope (Phase 1) — Do Not Architect

- Screenshot analysis, website crawling, browser extension, Figma plugin
- Design editing, multi-file comparison, version history, team collaboration workflows
- Future enhancements listed in BRD §13

---

## Related Artifacts

| Artifact | Path |
|----------|------|
| Application Flow | `application-flow.puml` |
| System Architecture | `system-architecture.puml` |
| Backend Architecture | `backend-architecture.puml` |
| Frontend Architecture | `frontend-architecture.puml` |
| ER Diagram | `database-er-diagram.puml` |
| API Contract | `api-contract.md` |
| Database Schema | `database-schema.md` |
| Tech Stack | `tech-stack.md` |
| Deployment | `deployment-architecture.puml` |
| Implementation Guidelines | `implementation-guidelines.md` |
| Architecture Decisions | `architecture-decisions.md` |

---

## Governance Compliance Notes

- **GR-093:** Confirmed facts, proposals, assumptions, and open questions are separated throughout this document.
- **GR-094:** Requirements trace to BRD sections; governance rules referenced by ID where applicable.
- **GR-095:** Critical behaviors (auth, token storage, RBAC, deployment) are not treated as confirmed without BRD evidence.
