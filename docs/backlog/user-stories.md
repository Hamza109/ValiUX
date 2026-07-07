# Agile Product Backlog

**Product:** AI UX Validator Platform – Phase 1 (Figma Design Validation)  
**Version:** 1.0  
**Date:** July 3, 2026  
**Source of Truth:** `docs/ux-validator-brd.md` (v1.0)  
**Architectural Constraints:** `docs/architecture/*`  
**Governance:** `.specify/memory/constitution.md`

---

## Executive Summary

This backlog translates the Phase 1 BRD into **45 independently deliverable user stories** organized across **10 epics**. The MVP comprises **39 stories** required to deliver the core business outcome: an authenticated user pastes a Figma file or frame URL, the platform asynchronously extracts and classifies design data, runs rule-based validation across all 12 UX categories, performs grounded AI review, computes six UX scores, produces prioritized findings, and presents an interactive report with PDF/JSON export.

Stories are prioritized P1 (MVP), P2 (important follow-up), P3 (useful enhancement), and Future (explicitly out of Phase 1 scope per BRD §4 and §13). Seven blocking open questions (OQ-01 through OQ-07) from architecture are reflected in story assumptions and acceptance criteria marked with `[NEEDS CLARIFICATION: ...]`.

**Backlog metrics:** 10 Epics | 45 User Stories | 39 MVP Stories | 7 Blocking Open Questions

**Ready for Spec Writer:** Yes — with blocking open questions documented for stakeholder resolution before implementation of affected stories.

---

## Evidence Reviewed

| Artifact | Path | Purpose |
|----------|------|---------|
| Business Requirements Document | `docs/ux-validator-brd.md` (v1.0) | Primary product truth |
| Project Constitution | `.specify/memory/constitution.md` | Governance constraints (GR-001–GR-095) |
| Architecture Overview | `docs/architecture/architecture-overview.md` | System components, confirmed facts, open questions |
| Architecture Decisions | `docs/architecture/architecture-decisions.md` | ADR-001–ADR-013 (async pipeline, connector, grounded AI, ephemeral storage) |
| API Contract | `docs/architecture/api-contract.md` | Endpoint behaviors and data shapes |
| Database Schema | `docs/architecture/database-schema.md` | Persistence constraints, RBAC, retention |
| Implementation Guidelines | `docs/architecture/implementation-guidelines.md` | Pipeline stages, module boundaries |
| Application Flow | `docs/architecture/application-flow.puml` | User journey and processing pipeline |
| System Architecture | `docs/architecture/system-architecture.puml` | Component relationships |
| Backend Architecture | `docs/architecture/backend-architecture.puml` | Service decomposition |
| Frontend Architecture | `docs/architecture/frontend-architecture.puml` | Client responsibilities |
| Deployment Architecture | `docs/architecture/deployment-architecture.puml` | Scalability and reliability context |
| Database ER Diagram | `docs/architecture/database-er-diagram.puml` | Entity relationships |
| Tech Stack | `docs/architecture/tech-stack.md` | Proposed technology (not product requirements) |
| Agent Handoff | `.cursor/agent-handoffs/handoff.md` | Orchestration context and blocking questions |

---

## Confirmed Facts

- Phase 1 scope is Figma design validation via URL and Figma API only (BRD §4).
- Figma frame selection is in scope (BRD §4).
- User journey: login → paste URL → validate → extract → classify → rule validation → AI review → score → report → optional export (BRD §6).
- Design extraction shall include frames, groups, components, auto layout, typography, colors, images, icons, constraints, variables, and component instances (BRD §7.3).
- Component classification shall cover 16 UI component types listed in BRD §7.4.
- Rule-based validation covers typography, layout, color, buttons, forms, and navigation with specific sub-rules (BRD §7.5).
- MVP validates 12 categories: Typography, Colors, Layout, Spacing, Accessibility, Forms, Buttons, Navigation, Visual Hierarchy, Content, Consistency, UX Heuristics (BRD §9).
- AI review evaluates visual hierarchy, cognitive load, discoverability, information architecture, interaction clarity, user guidance, CTA effectiveness, content clarity, error prevention, and overall usability (BRD §7.6).
- AI shall explain issues, recommend improvements, prioritize findings, identify usability risks, provide contextual reasoning, and avoid unsupported assumptions (BRD §10).
- Six scores (0–100): Overall UX, Accessibility, Visual Design, Consistency, Content, Heuristic (BRD §7.7).
- Five severity levels: Critical, High, Medium, Low, Informational (BRD §7.8).
- Every finding includes category, severity, description, reason, recommendation, impact, and affected component reference (BRD §7.8).
- Report includes executive summary, overall UX score, detected issues, strengths, improvement areas, recommendations, category scores, component analysis, and validation summary (BRD §7.9).
- Report supports interactive web view, PDF export, and JSON export (BRD §7.9).
- Performance targets: validation < 30 seconds; report load < 5 seconds (BRD §8).
- Security requires secure token management, encrypted communication, secure authentication, role-based access, and no permanent Figma file storage without consent (BRD §8).
- Reliability requires graceful API failure handling, retries, logging, and error recovery (BRD §8).
- Maintainability requires modular validators, configurable rule sets, easy rule addition, and independent AI model updates (BRD §8).
- Out of scope: screenshot analysis, website crawling, browser extension, Figma plugin, design editing, multi-file comparison, version history, collaboration workflows (BRD §4).
- Primary users: UX/UI/Product Designers and Product Managers; secondary users include Design Managers, UX Researchers, QA, Engineering, and Design System Teams (BRD §5).
- Figma API change risk mitigated via connector abstraction (BRD §12).
- AI hallucination risk mitigated via grounded prompts with extracted design data and rule findings (BRD §12).

---

## Assumptions

| ID | Assumption | Classification | Rationale |
|----|------------|----------------|-----------|
| A-01 | Users authenticate via a pluggable auth adapter; initial provider TBD (OQ-01) | **Blocking** | BRD requires auth but not provider; ADR-003 |
| A-02 | Users provide Figma API credentials (PAT or OAuth) to enable design retrieval | **Blocking** | OQ-04; architecture assumption A-01 |
| A-03 | Validation runs asynchronously as a job with client polling for status | **Non-blocking** | ADR-001; supports 30s NFR without blocking HTTP |
| A-04 | Design snapshots are stored ephemerally by default with TTL | **Non-blocking** | ADR-004; BRD §8 security |
| A-05 | Minimal RBAC with a single `user` role suffices until roles are defined (OQ-05) | **Blocking** | BRD requires RBAC; role matrix not specified |
| A-06 | JSON export payload is canonical; PDF is derived from report data | **Non-blocking** | Architecture assumption A-03 |
| A-07 | Scoring uses weighted aggregation from rule outcomes and AI findings; exact formula TBD | **Non-blocking** | BRD §7.7; formula not evidenced |
| A-08 | File-level Figma URLs require a frame selection step before validation (OQ-07) | **Blocking** | BRD §4 frame selection in scope; UX undefined |
| A-09 | Validation is initiated per pasted URL/frame (single-frame focus for large files) | **Non-blocking** | BRD §12 large file mitigation |
| A-10 | Interactive report is responsive across mobile, tablet, and desktop | **Non-blocking** | GR-010 |

---

## Open Questions

| ID | Question | Classification | Affected Stories |
|----|----------|----------------|------------------|
| OQ-01 | Authentication provider (email/password, SSO, OAuth)? | **Blocking** | US-001, US-003 |
| OQ-02 | AI model/provider and hosting? | **Blocking** | US-031, US-032 |
| OQ-03 | Hosting/deployment environment (cloud vendor, region)? | **Blocking** | Platform delivery (no direct user story) |
| OQ-04 | Figma token model: user-provided PAT vs platform-managed OAuth? | **Blocking** | US-005, US-006, US-007 |
| OQ-05 | RBAC role definitions beyond authenticated user? | **Blocking** | US-004 |
| OQ-06 | Consent workflow for permanent Figma file storage (UI copy, legal basis)? | **Blocking** | US-043 |
| OQ-07 | Frame selection UX when URL is file-level only (no node ID)? | **Blocking** | US-009 |

---

## Epics

### EPIC-01: Authentication & Access Control

| Field | Detail |
|-------|--------|
| **Epic ID** | EPIC-01 |
| **Title** | Authentication & Access Control |
| **Business Objective** | Ensure only authenticated users can access the platform and their own validation resources, supporting secure design governance (BRD §7.1, §8 Security). |
| **Included Stories** | US-001, US-002, US-003, US-004 |
| **Source Evidence** | BRD §6 step 1, §7.1, §8 Security; GR-030, GR-031 |

---

### EPIC-02: Figma Integration

| Field | Detail |
|-------|--------|
| **Epic ID** | EPIC-02 |
| **Title** | Figma Integration |
| **Business Objective** | Enable users to securely connect to Figma, submit design URLs, and select target frames for validation (BRD §4, §7.2). |
| **Included Stories** | US-005, US-006, US-007, US-008, US-009 |
| **Source Evidence** | BRD §4, §6 steps 2–4, §7.2, §12; ADR-002 |

---

### EPIC-03: Design Extraction

| Field | Detail |
|-------|--------|
| **Epic ID** | EPIC-03 |
| **Title** | Design Extraction |
| **Business Objective** | Retrieve and normalize structured design data from Figma to power validation and AI analysis (BRD §7.3). |
| **Included Stories** | US-010, US-011, US-012, US-013, US-014, US-015 |
| **Source Evidence** | BRD §6 step 5, §7.3, §14 |

---

### EPIC-04: Component Classification

| Field | Detail |
|-------|--------|
| **Epic ID** | EPIC-04 |
| **Title** | Component Classification |
| **Business Objective** | Identify UI component types within extracted designs to enable targeted UX rule evaluation and component-level reporting (BRD §7.4). |
| **Included Stories** | US-016, US-017, US-018 |
| **Source Evidence** | BRD §6 step 6, §7.4, §7.9 Component Analysis |

---

### EPIC-05: Rule-Based UX Validation

| Field | Detail |
|-------|--------|
| **Epic ID** | EPIC-05 |
| **Title** | Rule-Based UX Validation |
| **Business Objective** | Automatically detect UX issues across all 12 MVP validation categories using deterministic, modular rules (BRD §7.5, §9, §8 Maintainability). |
| **Included Stories** | US-019, US-020, US-021, US-022, US-023, US-024, US-025, US-026, US-027, US-028, US-029, US-030 |
| **Source Evidence** | BRD §6 step 7, §7.5, §9, §12; ADR-005 |

---

### EPIC-06: AI UX Review

| Field | Detail |
|-------|--------|
| **Epic ID** | EPIC-06 |
| **Title** | AI UX Review |
| **Business Objective** | Provide AI-driven usability analysis with grounded explanations and recommendations to complement rule-based validation (BRD §7.6, §10, §12). |
| **Included Stories** | US-031, US-032 |
| **Source Evidence** | BRD §6 step 8, §7.6, §10, §12; ADR-006 |

---

### EPIC-07: UX Scoring & Issue Prioritization

| Field | Detail |
|-------|--------|
| **Epic ID** | EPIC-07 |
| **Title** | UX Scoring & Issue Prioritization |
| **Business Objective** | Quantify design quality with six standardized scores and prioritize findings by severity for actionable review (BRD §7.7, §7.8). |
| **Included Stories** | US-033, US-034 |
| **Source Evidence** | BRD §6 step 9, §7.7, §7.8; ADR-007, ADR-013 |

---

### EPIC-08: Validation Workflow

| Field | Detail |
|-------|--------|
| **Epic ID** | EPIC-08 |
| **Title** | Validation Workflow |
| **Business Objective** | Orchestrate the end-to-end validation pipeline asynchronously with visible progress, meeting performance targets (BRD §6, §8 Performance, §14). |
| **Included Stories** | US-035, US-036, US-037 |
| **Source Evidence** | BRD §6, §8 Performance, §14; ADR-001 |

---

### EPIC-09: Reporting & Export

| Field | Detail |
|-------|--------|
| **Epic ID** | EPIC-09 |
| **Title** | Reporting & Export |
| **Business Objective** | Present validation outcomes in an interactive report and enable PDF/JSON export for stakeholder sharing (BRD §7.9). |
| **Included Stories** | US-038, US-039, US-040, US-041 |
| **Source Evidence** | BRD §6 steps 10–11, §7.9, §8 Performance; ADR-011 |

---

### EPIC-10: Security & Data Governance

| Field | Detail |
|-------|--------|
| **Epic ID** | EPIC-10 |
| **Title** | Security & Data Governance |
| **Business Objective** | Protect customer design data, handle failures gracefully, and comply with consent requirements for data retention (BRD §7.2, §8 Security, §8 Reliability). |
| **Included Stories** | US-042, US-043, US-044 |
| **Source Evidence** | BRD §7.2, §8 Security, §8 Reliability; ADR-004; GR-012, GR-033 |

---

## Prioritized User Stories

### MVP / P1

---

#### US-001: User Login

| Field | Detail |
|-------|--------|
| **Story ID** | US-001 |
| **Title** | User Login |
| **Epic** | EPIC-01: Authentication & Access Control |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UX Designer**  
I want **to log into the application securely**  
So that **I can access the UX validation platform and my validation history**.

**Business Value**

Enables authenticated access required for all platform features and supports secure design governance.

**Acceptance Criteria**

- **Given** I am an unauthenticated visitor on the login page  
  **When** I submit valid credentials  
  **Then** I am authenticated and redirected to the main application workspace.

- **Given** I submit invalid credentials  
  **When** the authentication request completes  
  **Then** I see a meaningful error message and remain on the login page (GR-012).

- **Given** I am authenticated  
  **When** I access protected platform routes  
  **Then** my session is recognized without re-entering credentials until session expiry (1 day).

**Dependencies**

None.

**Source Evidence**

BRD §6 step 1, §7.1, §8 Security (secure authentication).

**Assumptions**

A-01: Resolved — local email/password + JWT via `LocalCredentialsAuthAdapter` (July 3, 2026).

**Open Questions**

None — OQ-01 resolved (local email/password + JWT); session duration 1 day (`JWT_EXPIRES_IN=86400`).

**Notes**

Login uses email/password + JWT Bearer token; PostgreSQL for user persistence (ADR-010).

---

#### US-002: User Logout

| Field | Detail |
|-------|--------|
| **Story ID** | US-002 |
| **Title** | User Logout |
| **Epic** | EPIC-01: Authentication & Access Control |
| **Priority** | P2 |
| **MVP Classification** | Non-MVP |

**User Story**

As an **authenticated user**  
I want **to log out of the application**  
So that **I can end my session securely on shared or public devices**.

**Business Value**

Supports secure session termination and aligns with secure authentication requirements.

**Acceptance Criteria**

- **Given** I am logged in  
  **When** I select logout  
  **Then** my session is invalidated and I am redirected to the login page.

- **Given** I have logged out  
  **When** I attempt to access a protected route  
  **Then** I am redirected to login with an appropriate message.

**Dependencies**

US-001.

**Source Evidence**

BRD §7.1, §8 Security (secure authentication).

**Assumptions**

None.

**Open Questions**

None.

**Notes**

Logout is implied by secure authentication; not explicitly listed in BRD user journey.

---

#### US-003: Session Protection for Platform Features

| Field | Detail |
|-------|--------|
| **Story ID** | US-003 |
| **Title** | Session Protection for Platform Features |
| **Epic** | EPIC-01: Authentication & Access Control |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **platform operator**  
I want **all validation and reporting features to require authentication**  
So that **only authorized users can submit designs and view results**.

**Business Value**

Enforces access control for customer design data and validation outputs.

**Acceptance Criteria**

- **Given** I am not authenticated  
  **When** I attempt to access validation, report, or Figma connection features  
  **Then** I receive a 401 response or am redirected to login (GR-030).

- **Given** I am authenticated  
  **When** I access platform features  
  **Then** my identity is available for resource ownership enforcement.

**Dependencies**

US-001.

**Source Evidence**

BRD §7.1; GR-030 (authentication protection).

**Assumptions**

A-01.

**Open Questions**

None — OQ-01 resolved (local email/password + JWT); identity via JWT claims for `GET /auth/me` (OQ-03a).

**Notes**

Applies to all protected API endpoints per PROPOSED `api-contract.md`.

---

#### US-004: Role-Based Resource Access

| Field | Detail |
|-------|--------|
| **Story ID** | US-004 |
| **Title** | Role-Based Resource Access |
| **Epic** | EPIC-01: Authentication & Access Control |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As an **authenticated user**  
I want **to access only my own validation jobs and reports**  
So that **other users cannot view my design validation results**.

**Business Value**

Fulfills role-based access security requirement and protects confidential design work.

**Acceptance Criteria**

- **Given** I am authenticated as User A  
  **When** I request a validation job or report owned by User B  
  **Then** I receive a 403 Forbidden response (GR-031).

- **Given** I am authenticated  
  **When** I list validation jobs or reports  
  **Then** I see only resources I own.

- **Given** RBAC roles are defined [NEEDS CLARIFICATION: OQ-05]  
  **When** a user without required permission attempts a restricted action  
  **Then** access is denied with a meaningful error message.

**Dependencies**

US-001, US-003.

**Source Evidence**

BRD §8 Security (role-based access); GR-031.

**Assumptions**

A-05: Minimal `user` role until OQ-05 resolved.

**Open Questions**

OQ-05: RBAC role definitions and permission matrix.

**Notes**

Phase 1 MVP enforces ownership-based access; extended role permissions pending OQ-05.

---

#### US-005: Connect Figma API Credentials

| Field | Detail |
|-------|--------|
| **Story ID** | US-005 |
| **Title** | Connect Figma API Credentials |
| **Epic** | EPIC-02: Figma Integration |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **Product Designer**  
I want **to connect my Figma API credentials to the platform**  
So that **the system can retrieve design data from my Figma files**.

**Business Value**

Enables secure Figma API access required for all validation workflows.

**Acceptance Criteria**

- **Given** I am authenticated and have valid Figma API credentials  
  **When** I submit my credentials in settings  
  **Then** the connection is verified and marked active.

- **Given** I submit invalid or expired credentials  
  **When** the system verifies the connection  
  **Then** I receive a meaningful error message indicating authentication failure (BRD §7.2).

- **Given** my credentials are stored  
  **When** any system component accesses them  
  **Then** tokens are managed securely and never displayed in logs or API responses (BRD §8 Security; GR-033).

**Dependencies**

US-001, US-003.

**Source Evidence**

BRD §7.2 (connect securely to Figma API), §8 Security (secure API token management).

**Assumptions**

A-02: User-provided credentials model [NEEDS CLARIFICATION: OQ-04].

**Open Questions**

OQ-04: Figma token model (PAT vs OAuth).

**Notes**

Connection UX and API shape are PROPOSED in `api-contract.md`.

---

#### US-006: View Figma Connection Status

| Field | Detail |
|-------|--------|
| **Story ID** | US-006 |
| **Title** | View Figma Connection Status |
| **Epic** | EPIC-02: Figma Integration |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UI Designer**  
I want **to see whether my Figma connection is active**  
So that **I know if I can submit designs for validation**.

**Business Value**

Reduces failed validation attempts and improves user confidence before submitting URLs.

**Acceptance Criteria**

- **Given** I have an active Figma connection  
  **When** I view my connection status  
  **Then** I see that the connection is active with last verified timestamp.

- **Given** I have no Figma connection configured  
  **When** I view my connection status  
  **Then** I see guidance to connect before validating designs (GR-013).

- **Given** I view connection status  
  **When** the status is displayed  
  **Then** my actual token value is never shown.

**Dependencies**

US-005.

**Source Evidence**

BRD §7.2; GR-013 (empty state guidance).

**Assumptions**

None.

**Open Questions**

OQ-04.

**Notes**

None.

---

#### US-007: Disconnect Figma Connection

| Field | Detail |
|-------|--------|
| **Story ID** | US-007 |
| **Title** | Disconnect Figma Connection |
| **Epic** | EPIC-02: Figma Integration |
| **Priority** | P2 |
| **MVP Classification** | Non-MVP |

**User Story**

As a **Design Manager**  
I want **to disconnect my Figma API credentials from the platform**  
So that **I can revoke access when no longer needed**.

**Business Value**

Supports secure token lifecycle management and user control over third-party access.

**Acceptance Criteria**

- **Given** I have an active Figma connection  
  **When** I choose to disconnect  
  **Then** my stored credentials are revoked and connection status shows disconnected.

- **Given** I have disconnected  
  **When** I attempt to submit a validation without reconnecting  
  **Then** I receive a meaningful error indicating Figma is not connected.

**Dependencies**

US-005, US-006.

**Source Evidence**

BRD §8 Security (secure API token management).

**Assumptions**

None.

**Open Questions**

OQ-04.

**Notes**

Disconnect is implied by secure token management; not explicit in BRD journey.

---

#### US-008: Submit Figma URL for Validation

| Field | Detail |
|-------|--------|
| **Story ID** | US-008 |
| **Title** | Submit Figma URL for Validation |
| **Epic** | EPIC-02: Figma Integration |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **Product Manager**  
I want **to paste a Figma file or frame URL to start validation**  
So that **I can evaluate a specific design without manual review**.

**Business Value**

Core entry point for the validation workflow; directly addresses automated UX review objective.

**Acceptance Criteria**

- **Given** I am authenticated with an active Figma connection  
  **When** I paste a valid Figma design URL containing a file ID  
  **Then** the system accepts the URL and extracts the file ID (BRD §7.2).

- **Given** I paste a Figma frame URL containing a node ID  
  **When** the URL is validated  
  **Then** the system extracts both file ID and node ID (BRD §7.2).

- **Given** I paste an invalid or non-Figma URL  
  **When** I submit it  
  **Then** I receive a meaningful validation error message (BRD §7.2; GR-012, GR-020).

- **Given** Figma API authentication fails during URL processing  
  **When** the failure is detected  
  **Then** I receive a meaningful error message about authentication failure (BRD §7.2).

**Dependencies**

US-005, US-006, US-003.

**Source Evidence**

BRD §4, §6 steps 2–3, §7.2.

**Assumptions**

None.

**Open Questions**

None for URL with node ID; see US-009 for file-level URLs.

**Notes**

URL parsing occurs behind Figma connector abstraction (BRD §12; ADR-002).

---

#### US-009: Select Target Frame and Preview Figma Screenshot

| Field | Detail |
|-------|--------|
| **Story ID** | US-009 |
| **Title** | Select Target Frame and Preview Figma Screenshot |
| **Epic** | EPIC-02: Figma Integration |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UX Designer**  
I want **to select which frame to validate when my URL points to a file without a specific frame and see a rendered preview of the selected design**  
So that **I can confirm the correct screen before validation starts**.

**Business Value**

Figma frame selection is explicitly in Phase 1 scope; supports large file mitigation (BRD §12). Rendering a Figma-provided preview image helps users confirm they are validating the intended screen without adding screenshot-based analysis.

**Acceptance Criteria**

- **Given** I submit a Figma file URL without a node ID  
  **When** the system retrieves available top-level frames  
  **Then** I am presented with a list of selectable frames with enough identifying information to choose the correct frame [NEEDS CLARIFICATION: OQ-07 — frame picker UX and frame discovery rules].

- **Given** selectable frames are available  
  **When** the system can fetch Figma-rendered image previews for those frames  
  **Then** I see a preview image or thumbnail for each available frame so I can visually identify the target screen.

- **Given** I select a frame from the list  
  **When** I confirm selection  
  **Then** validation proceeds against the selected frame's node ID and the selected frame preview is displayed in the application during validation setup or queued state.

- **Given** the Figma file contains no valid frames  
  **When** frame discovery completes  
  **Then** I receive a meaningful error message with guidance (GR-012).

- **Given** Figma image preview generation fails or returns an expired/empty image URL  
  **When** frame selection remains otherwise possible  
  **Then** I can still select a frame using text metadata and receive a non-blocking preview unavailable message.

**Dependencies**

US-008, US-005.

**Source Evidence**

BRD §4 (Figma frame selection in scope), §12 (process selected frames); user request on July 5, 2026 to fetch and display a Figma screenshot during validation.

**Assumptions**

A-08: File-level URLs require frame selection step.

**Open Questions**

OQ-07: Frame selection UX when URL has no node ID.

**Notes**

May require additional API endpoint per `api-contract.md` open questions. Figma preview images are display-only confirmation aids and MUST NOT be treated as screenshot analysis, which remains out of scope per BRD §4.

---

#### US-010: Extract Frame and Node Hierarchy

| Field | Detail |
|-------|--------|
| **Story ID** | US-010 |
| **Title** | Extract Frame and Node Hierarchy |
| **Epic** | EPIC-03: Design Extraction |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As the **validation system**  
I want **to extract frames, groups, and the design hierarchy from Figma**  
So that **downstream validation can analyze structural organization**.

**Business Value**

Foundation for component classification, rule validation, and AI review.

**Acceptance Criteria**

- **Given** a validated Figma file and target frame/node  
  **When** design extraction runs  
  **Then** frames and groups are retrieved and structured in a normalized hierarchy (BRD §7.3).

- **Given** a frame with nested child nodes  
  **When** extraction completes  
  **Then** parent-child relationships are preserved for component referencing.

- **Given** Figma API returns partial or failed data  
  **When** extraction encounters an error  
  **Then** the validation job fails gracefully with a meaningful error (BRD §8 Reliability).

**Dependencies**

US-008 or US-009, US-035.

**Source Evidence**

BRD §6 step 5, §7.3 (frames, groups), §14.

**Assumptions**

A-09: Single-frame processing focus.

**Open Questions**

None.

**Notes**

Extracted data stored ephemerally per US-042.

---

#### US-011: Extract Typography Attributes

| Field | Detail |
|-------|--------|
| **Story ID** | US-011 |
| **Title** | Extract Typography Attributes |
| **Epic** | EPIC-03: Design Extraction |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As the **validation system**  
I want **to extract typography data from the design**  
So that **typography rules can be evaluated against actual font usage**.

**Business Value**

Enables typography category validation and scoring.

**Acceptance Criteria**

- **Given** a design with text elements  
  **When** typography extraction runs  
  **Then** font family, size, weight, line height, and related text properties are captured (BRD §7.3).

- **Given** a design with no text elements  
  **When** typography extraction completes  
  **Then** extraction succeeds with an empty typography dataset (no error).

**Dependencies**

US-010.

**Source Evidence**

BRD §7.3 (typography), §7.5 Typography rules, §9 category 1.

**Assumptions**

None.

**Open Questions**

None.

**Notes**

None.

---

#### US-012: Extract Color Information

| Field | Detail |
|-------|--------|
| **Story ID** | US-012 |
| **Title** | Extract Color Information |
| **Epic** | EPIC-03: Design Extraction |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As the **validation system**  
I want **to extract color data from the design**  
So that **color consistency and contrast rules can be evaluated**.

**Business Value**

Enables color and accessibility contrast validation.

**Acceptance Criteria**

- **Given** a design with fills, strokes, and text colors  
  **When** color extraction runs  
  **Then** color values are captured for relevant design elements (BRD §7.3).

- **Given** extracted color pairs applicable to text and background  
  **When** contrast evaluation inputs are prepared  
  **Then** foreground/background pairs are identifiable for contrast ratio checks (BRD §7.5 Color — contrast ratio).

**Dependencies**

US-010.

**Source Evidence**

BRD §7.3 (colors), §7.5 Color, §9 category 2.

**Assumptions**

None.

**Open Questions**

None.

**Notes**

None.

---

#### US-013: Extract Layout and Auto Layout Properties

| Field | Detail |
|-------|--------|
| **Story ID** | US-013 |
| **Title** | Extract Layout and Auto Layout Properties |
| **Epic** | EPIC-03: Design Extraction |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As the **validation system**  
I want **to extract layout and auto layout properties**  
So that **alignment, spacing, and responsive layout rules can be evaluated**.

**Business Value**

Enables layout and spacing category validation.

**Acceptance Criteria**

- **Given** a design with positioned and auto-layout elements  
  **When** layout extraction runs  
  **Then** position, dimensions, padding, spacing, alignment, and auto layout properties are captured (BRD §7.3).

- **Given** elements with responsive layout indicators  
  **When** extraction completes  
  **Then** constraint and layout mode data needed for responsive layout rule checks is available (BRD §7.5 Layout — responsive layout indicators).

**Dependencies**

US-010.

**Source Evidence**

BRD §7.3 (auto layout properties, constraints), §7.5 Layout, §9 categories 3–4.

**Assumptions**

None.

**Open Questions**

None.

**Notes**

Constraints extracted per BRD §7.3.

---

#### US-014: Extract Images, Icons, and Constraints

| Field | Detail |
|-------|--------|
| **Story ID** | US-014 |
| **Title** | Extract Images, Icons, and Constraints |
| **Epic** | EPIC-03: Design Extraction |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As the **validation system**  
I want **to extract images, icons, and constraint data**  
So that **visual and structural validation can reference media and layout behavior**.

**Business Value**

Supports component classification and visual design evaluation.

**Acceptance Criteria**

- **Given** a design containing image and icon elements  
  **When** extraction runs  
  **Then** image and icon node references and properties are captured (BRD §7.3).

- **Given** elements with layout constraints  
  **When** extraction completes  
  **Then** constraint properties are available for layout validation (BRD §7.3).

**Dependencies**

US-010.

**Source Evidence**

BRD §7.3 (images, icons, constraints).

**Assumptions**

None.

**Open Questions**

None.

**Notes**

None.

---

#### US-015: Extract Design Variables and Component Instances

| Field | Detail |
|-------|--------|
| **Story ID** | US-015 |
| **Title** | Extract Design Variables and Component Instances |
| **Epic** | EPIC-03: Design Extraction |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As the **validation system**  
I want **to extract design variables and component instances**  
So that **consistency and design system adherence can be evaluated**.

**Business Value**

Enables consistency validation and accurate component-level analysis.

**Acceptance Criteria**

- **Given** a design using Figma variables  
  **When** extraction runs  
  **Then** variable bindings and values are captured (BRD §7.3).

- **Given** a design with component instances  
  **When** extraction completes  
  **Then** component instance references and overrides are captured (BRD §7.3).

- **Given** a design with Figma components (master definitions)  
  **When** extraction completes  
  **Then** component definitions are captured alongside instances (BRD §7.3 — components).

**Dependencies**

US-010.

**Source Evidence**

BRD §7.3 (variables, component instances, components).

**Assumptions**

None.

**Open Questions**

None.

**Notes**

None.

---

#### US-016: Classify Interactive UI Components

| Field | Detail |
|-------|--------|
| **Story ID** | US-016 |
| **Title** | Classify Interactive UI Components |
| **Epic** | EPIC-04: Component Classification |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As the **validation system**  
I want **to classify buttons, input fields, and forms in the design**  
So that **interactive element UX rules can be applied accurately**.

**Business Value**

Targets high-impact usability areas (forms and CTAs) for rule validation and reporting.

**Acceptance Criteria**

- **Given** extracted design elements matching button patterns  
  **When** classification runs  
  **Then** elements are labeled as buttons (BRD §7.4).

- **Given** extracted elements matching input field patterns  
  **When** classification runs  
  **Then** elements are labeled as input fields (BRD §7.4).

- **Given** grouped input fields forming a form structure  
  **When** classification runs  
  **Then** form groupings are identified (BRD §7.4).

**Dependencies**

US-010 through US-015.

**Source Evidence**

BRD §6 step 6, §7.4 (buttons, input fields, forms).

**Assumptions**

None.

**Open Questions**

None.

**Notes**

Classification accuracy is a success metric (BRD §11).

---

#### US-017: Classify Navigation and Container Components

| Field | Detail |
|-------|--------|
| **Story ID** | US-017 |
| **Title** | Classify Navigation and Container Components |
| **Epic** | EPIC-04: Component Classification |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As the **validation system**  
I want **to classify navigation bars, cards, dialogs, modals, tabs, and menus**  
So that **navigation and container UX rules can be applied**.

**Business Value**

Enables navigation validation and structural UX analysis.

**Acceptance Criteria**

- **Given** extracted elements matching navigation patterns  
  **When** classification runs  
  **Then** navigation bars and menus are identified (BRD §7.4).

- **Given** extracted container elements  
  **When** classification runs  
  **Then** cards, dialogs, modals, and tabs are identified (BRD §7.4).

**Dependencies**

US-010 through US-015.

**Source Evidence**

BRD §7.4 (navigation bars, cards, dialogs, modals, tabs, menus).

**Assumptions**

None.

**Open Questions**

None.

**Notes**

None.

---

#### US-018: Classify Content and Status Components

| Field | Detail |
|-------|--------|
| **Story ID** | US-018 |
| **Title** | Classify Content and Status Components |
| **Epic** | EPIC-04: Component Classification |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As the **validation system**  
I want **to classify lists, tables, badges, chips, alerts, avatars, images, and icons**  
So that **content and status element issues can be reported at the component level**.

**Business Value**

Completes component taxonomy for comprehensive component analysis in reports.

**Acceptance Criteria**

- **Given** extracted list and table structures  
  **When** classification runs  
  **Then** lists and tables are identified (BRD §7.4).

- **Given** extracted status and media elements  
  **When** classification runs  
  **Then** badges, chips, alerts, avatars, images, and icons are identified (BRD §7.4).

**Dependencies**

US-010 through US-015.

**Source Evidence**

BRD §7.4 (lists, tables, badges, chips, alerts, avatars, images, icons).

**Assumptions**

None.

**Open Questions**

None.

**Notes**

None.

---

#### US-019: Validate Typography UX Rules

| Field | Detail |
|-------|--------|
| **Story ID** | US-019 |
| **Title** | Validate Typography UX Rules |
| **Epic** | EPIC-05: Rule-Based UX Validation |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UX Designer**  
I want **the system to validate typography against UX best practices**  
So that **I can identify font hierarchy, consistency, and readability issues early**.

**Business Value**

Addresses inconsistent typography — a common design system violation.

**Acceptance Criteria**

- **Given** extracted typography data  
  **When** typography rules execute  
  **Then** findings are generated for font hierarchy violations (BRD §7.5 Typography).

- **Given** extracted typography data  
  **When** typography rules execute  
  **Then** findings are generated for font consistency, minimum font size, line height, and font usage issues (BRD §7.5 Typography).

- **Given** a typography rule violation  
  **When** a finding is created  
  **Then** it is categorized under Typography (BRD §9 category 1).

**Dependencies**

US-011, US-016 through US-018, US-035.

**Source Evidence**

BRD §7.5 Typography, §9 category 1 (Typography).

**Assumptions**

A-07: Rule thresholds configured in versioned rule set.

**Open Questions**

None.

**Notes**

Part of modular rule engine (BRD §8 Maintainability; ADR-005).

---

#### US-020: Validate Color UX Rules

| Field | Detail |
|-------|--------|
| **Story ID** | US-020 |
| **Title** | Validate Color UX Rules |
| **Epic** | EPIC-05: Rule-Based UX Validation |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UI Designer**  
I want **the system to validate color usage and contrast**  
So that **I can ensure accessible and consistent color application**.

**Business Value**

Early detection of accessibility and brand consistency issues.

**Acceptance Criteria**

- **Given** extracted color data  
  **When** color rules execute  
  **Then** findings are generated for color consistency, primary color usage, and secondary color usage (BRD §7.5 Color).

- **Given** text and background color pairs  
  **When** contrast rules execute  
  **Then** findings are generated for contrast ratio violations (BRD §7.5 Color — contrast ratio).

- **Given** a color rule violation  
  **When** a finding is created  
  **Then** it is categorized under Colors (BRD §9 category 2).

**Dependencies**

US-012, US-035.

**Source Evidence**

BRD §7.5 Color, §9 category 2 (Colors).

**Assumptions**

A-07.

**Open Questions**

None.

**Notes**

Contrast checks contribute to Accessibility category as well.

---

#### US-021: Validate Layout UX Rules

| Field | Detail |
|-------|--------|
| **Story ID** | US-021 |
| **Title** | Validate Layout UX Rules |
| **Epic** | EPIC-05: Rule-Based UX Validation |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **Product Designer**  
I want **the system to validate layout alignment and structure**  
So that **I can identify misalignment and grid inconsistencies**.

**Business Value**

Improves visual structure and design consistency.

**Acceptance Criteria**

- **Given** extracted layout data  
  **When** layout rules execute  
  **Then** findings are generated for alignment, grid consistency, and whitespace issues (BRD §7.5 Layout).

- **Given** layout elements with responsive indicators  
  **When** layout rules execute  
  **Then** findings are generated for responsive layout indicator issues (BRD §7.5 Layout).

- **Given** a layout rule violation  
  **When** a finding is created  
  **Then** it is categorized under Layout (BRD §9 category 3).

**Dependencies**

US-013, US-035.

**Source Evidence**

BRD §7.5 Layout, §9 category 3 (Layout).

**Assumptions**

A-07.

**Open Questions**

None.

**Notes**

None.

---

#### US-022: Validate Spacing UX Rules

| Field | Detail |
|-------|--------|
| **Story ID** | US-022 |
| **Title** | Validate Spacing UX Rules |
| **Epic** | EPIC-05: Rule-Based UX Validation |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UX Designer**  
I want **the system to validate spacing consistency**  
So that **I can identify uneven or inconsistent spacing in my designs**.

**Business Value**

Spacing consistency is a key design system compliance indicator.

**Acceptance Criteria**

- **Given** extracted layout and auto layout spacing data  
  **When** spacing rules execute  
  **Then** findings are generated for spacing consistency violations (BRD §7.5 Layout — spacing consistency).

- **Given** a spacing rule violation  
  **When** a finding is created  
  **Then** it is categorized under Spacing (BRD §9 category 4).

**Dependencies**

US-013, US-035.

**Source Evidence**

BRD §7.5 Layout (spacing consistency), §9 category 4 (Spacing).

**Assumptions**

A-07.

**Open Questions**

None.

**Notes**

Spacing is a distinct MVP category per BRD §9 though rules are listed under Layout in §7.5.

---

#### US-023: Validate Accessibility UX Rules

| Field | Detail |
|-------|--------|
| **Story ID** | US-023 |
| **Title** | Validate Accessibility UX Rules |
| **Epic** | EPIC-05: Rule-Based UX Validation |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **QA Team member**  
I want **the system to validate accessibility-related design properties**  
So that **accessibility issues are discovered before development**.

**Business Value**

Addresses business objective to identify accessibility issues early (BRD §3).

**Acceptance Criteria**

- **Given** extracted design data including colors, typography, and interactive elements  
  **When** accessibility rules execute  
  **Then** findings are generated for accessibility violations detectable from design properties [NEEDS CLARIFICATION: specific accessibility rules beyond contrast — BRD §7.5 lists contrast under Color; §9 lists Accessibility as separate category].

- **Given** an accessibility rule violation  
  **When** a finding is created  
  **Then** it is categorized under Accessibility (BRD §9 category 5).

**Dependencies**

US-011, US-012, US-016, US-035.

**Source Evidence**

BRD §3 (identify accessibility issues early), §9 category 5 (Accessibility), §7.5 Color (contrast ratio).

**Assumptions**

A-07: Accessibility rules include contrast and touch target checks from Navigation/Button rules.

**Open Questions**

None.

**Notes**

Accessibility score is also computed separately (BRD §7.7).

---

#### US-024: Validate Form UX Rules

| Field | Detail |
|-------|--------|
| **Story ID** | US-024 |
| **Title** | Validate Form UX Rules |
| **Epic** | EPIC-05: Rule-Based UX Validation |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **Product Manager**  
I want **the system to validate form design patterns**  
So that **I can ensure forms have proper labels, states, and validation messaging**.

**Business Value**

Forms are critical conversion points; errors here directly impact usability.

**Acceptance Criteria**

- **Given** classified form and input field components  
  **When** form rules execute  
  **Then** findings are generated for missing labels, improper placeholder usage, missing required indicators, missing error states, and missing validation messaging (BRD §7.5 Forms).

- **Given** a form rule violation  
  **When** a finding is created  
  **Then** it is categorized under Forms (BRD §9 category 6).

**Dependencies**

US-016, US-035.

**Source Evidence**

BRD §7.5 Forms, §9 category 6 (Forms).

**Assumptions**

A-07.

**Open Questions**

None.

**Notes**

None.

---

#### US-025: Validate Button UX Rules

| Field | Detail |
|-------|--------|
| **Story ID** | US-025 |
| **Title** | Validate Button UX Rules |
| **Epic** | EPIC-05: Rule-Based UX Validation |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UI Designer**  
I want **the system to validate button design patterns**  
So that **I can ensure CTAs are visible, appropriately sized, and consistently styled**.

**Business Value**

Improves CTA effectiveness and interaction clarity.

**Acceptance Criteria**

- **Given** classified button components  
  **When** button rules execute  
  **Then** findings are generated for minimum size, CTA visibility, radius consistency, disabled state, and hover state definition issues (BRD §7.5 Buttons).

- **Given** a button rule violation  
  **When** a finding is created  
  **Then** it is categorized under Buttons (BRD §9 category 7).

**Dependencies**

US-016, US-035.

**Source Evidence**

BRD §7.5 Buttons, §9 category 7 (Buttons).

**Assumptions**

A-07.

**Open Questions**

None.

**Notes**

None.

---

#### US-026: Validate Navigation UX Rules

| Field | Detail |
|-------|--------|
| **Story ID** | US-026 |
| **Title** | Validate Navigation UX Rules |
| **Epic** | EPIC-05: Rule-Based UX Validation |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UX Designer**  
I want **the system to validate navigation design patterns**  
So that **I can ensure navigation is consistent, accessible, and well-structured**.

**Business Value**

Navigation issues impact discoverability and overall usability.

**Acceptance Criteria**

- **Given** classified navigation components  
  **When** navigation rules execute  
  **Then** findings are generated for navigation consistency, active states, touch target size, and menu hierarchy issues (BRD §7.5 Navigation).

- **Given** a navigation rule violation  
  **When** a finding is created  
  **Then** it is categorized under Navigation (BRD §9 category 8).

**Dependencies**

US-017, US-035.

**Source Evidence**

BRD §7.5 Navigation, §9 category 8 (Navigation).

**Assumptions**

A-07.

**Open Questions**

None.

**Notes**

None.

---

#### US-027: Validate Visual Hierarchy UX Rules

| Field | Detail |
|-------|--------|
| **Story ID** | US-027 |
| **Title** | Validate Visual Hierarchy UX Rules |
| **Epic** | EPIC-05: Rule-Based UX Validation |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **Design Manager**  
I want **the system to validate visual hierarchy in the design**  
So that **I can identify designs where important elements lack appropriate emphasis**.

**Business Value**

Visual hierarchy directly impacts usability and is an MVP validation category.

**Acceptance Criteria**

- **Given** extracted typography, layout, and component data  
  **When** visual hierarchy rules execute  
  **Then** findings are generated for visual hierarchy issues [NEEDS CLARIFICATION: specific rule thresholds for visual hierarchy — BRD §7.5 does not list explicit visual hierarchy sub-rules; category listed in §9].

- **Given** a visual hierarchy rule violation  
  **When** a finding is created  
  **Then** it is categorized under Visual Hierarchy (BRD §9 category 9).

**Dependencies**

US-011, US-013, US-016 through US-018, US-035.

**Source Evidence**

BRD §9 category 9 (Visual Hierarchy), §7.6 (visual hierarchy in AI review).

**Assumptions**

A-07: Rule definitions for visual hierarchy to be configured in rule set.

**Open Questions**

None.

**Notes**

AI review also evaluates visual hierarchy (BRD §7.6); rule engine provides deterministic baseline.

---

#### US-028: Validate Content UX Rules

| Field | Detail |
|-------|--------|
| **Story ID** | US-028 |
| **Title** | Validate Content UX Rules |
| **Epic** | EPIC-05: Rule-Based UX Validation |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **Product Manager**  
I want **the system to validate content clarity in the design**  
So that **I can identify unclear labels, headings, and text content**.

**Business Value**

Content clarity impacts user comprehension and task completion.

**Acceptance Criteria**

- **Given** extracted text content from design elements  
  **When** content rules execute  
  **Then** findings are generated for content clarity issues [NEEDS CLARIFICATION: specific content rules — BRD §7.6 lists content clarity for AI; §9 lists Content as rule category].

- **Given** a content rule violation  
  **When** a finding is created  
  **Then** it is categorized under Content (BRD §9 category 10).

**Dependencies**

US-011, US-016 through US-018, US-035.

**Source Evidence**

BRD §9 category 10 (Content), §7.6 (content clarity).

**Assumptions**

A-07.

**Open Questions**

None.

**Notes**

AI review complements with contextual content analysis (BRD §7.6).

---

#### US-029: Validate Consistency UX Rules

| Field | Detail |
|-------|--------|
| **Story ID** | US-029 |
| **Title** | Validate Consistency UX Rules |
| **Epic** | EPIC-05: Rule-Based UX Validation |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **Design System Team member**  
I want **the system to validate design consistency**  
So that **I can identify deviations from consistent patterns across components**.

**Business Value**

Directly supports design consistency business objective (BRD §3).

**Acceptance Criteria**

- **Given** extracted and classified components with variables and instances  
  **When** consistency rules execute  
  **Then** findings are generated for inconsistencies in typography, color, spacing, and component usage across the design (BRD §7.5 Typography/Color/Layout consistency; §9 category 11).

- **Given** a consistency rule violation  
  **When** a finding is created  
  **Then** it is categorized under Consistency (BRD §9 category 11).

**Dependencies**

US-015, US-016 through US-018, US-035.

**Source Evidence**

BRD §3 (improve design consistency), §7.5 (font/color/spacing consistency), §9 category 11 (Consistency).

**Assumptions**

A-07.

**Open Questions**

None.

**Notes**

None.

---

#### US-030: Validate UX Heuristics Rules

| Field | Detail |
|-------|--------|
| **Story ID** | US-030 |
| **Title** | Validate UX Heuristics Rules |
| **Epic** | EPIC-05: Rule-Based UX Validation |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UX Researcher**  
I want **the system to validate designs against UX heuristics**  
So that **common usability anti-patterns are detected systematically**.

**Business Value**

Provides repeatable heuristic evaluation reducing subjective manual review.

**Acceptance Criteria**

- **Given** extracted design data and classified components  
  **When** UX heuristic rules execute  
  **Then** findings are generated for heuristic violations [NEEDS CLARIFICATION: specific heuristic rules mapped — BRD §9 lists UX Heuristics; §7.5 does not enumerate heuristic sub-rules].

- **Given** a heuristic rule violation  
  **When** a finding is created  
  **Then** it is categorized under UX Heuristics (BRD §9 category 12).

**Dependencies**

US-016 through US-018, US-035.

**Source Evidence**

BRD §9 category 12 (UX Heuristics), §7.7 (Heuristic Score).

**Assumptions**

A-07.

**Open Questions**

None.

**Notes**

Heuristic score in BRD §7.7 aligns with this category.

---

#### US-031: AI-Powered UX Design Analysis

| Field | Detail |
|-------|--------|
| **Story ID** | US-031 |
| **Title** | AI-Powered UX Design Analysis |
| **Epic** | EPIC-06: AI UX Review |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UX Designer**  
I want **the system to perform AI-powered UX analysis on my design**  
So that **I receive insights on usability dimensions beyond deterministic rules**.

**Business Value**

Delivers AI-driven recommendations — a core differentiator and business objective.

**Acceptance Criteria**

- **Given** extracted design data and rule-engine findings  
  **When** AI review executes  
  **Then** the AI evaluates visual hierarchy, cognitive load, discoverability, information architecture, interaction clarity, user guidance, CTA effectiveness, content clarity, error prevention, and overall usability (BRD §7.6).

- **Given** AI review executes  
  **When** prompts are constructed  
  **Then** extracted design data and rule-engine findings are included as mandatory context (BRD §12; ADR-006).

- **Given** design intent is unclear from available data  
  **When** AI review completes  
  **Then** the AI avoids unsupported assumptions in its output (BRD §10).

**Dependencies**

US-019 through US-030, US-035.

**Source Evidence**

BRD §6 step 8, §7.6, §10, §12.

**Assumptions**

OQ-02: AI provider TBD.

**Open Questions**

OQ-02: AI model/provider and hosting.

**Notes**

AI findings stored with `source: ai_review` per architecture.

---

#### US-032: AI Issue Explanations and Recommendations

| Field | Detail |
|-------|--------|
| **Story ID** | US-032 |
| **Title** | AI Issue Explanations and Recommendations |
| **Epic** | EPIC-06: AI UX Review |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **Product Designer**  
I want **AI-generated explanations and improvement recommendations for UX issues**  
So that **I understand why issues matter and how to fix them**.

**Business Value**

Actionable AI recommendations reduce manual review effort and improve design quality.

**Acceptance Criteria**

- **Given** AI review has identified usability concerns  
  **When** AI findings are produced  
  **Then** each finding includes an explanation of the issue (BRD §10 — explain detected UX issues).

- **Given** AI review has identified usability concerns  
  **When** AI findings are produced  
  **Then** each finding includes a recommended improvement (BRD §10 — recommend improvements).

- **Given** multiple AI findings  
  **When** findings are returned  
  **Then** the AI prioritizes findings by significance (BRD §10 — prioritize findings).

- **Given** potential usability risks  
  **When** AI review completes  
  **Then** usability risks are identified with contextual reasoning (BRD §10).

**Dependencies**

US-031.

**Source Evidence**

BRD §10 (AI capabilities), §7.8 (description, reason, recommendation, impact).

**Assumptions**

OQ-02.

**Open Questions**

OQ-02.

**Notes**

AI findings merge with rule findings in scoring and reporting stages.

---

#### US-033: Generate Six Category UX Scores

| Field | Detail |
|-------|--------|
| **Story ID** | US-033 |
| **Title** | Generate Six Category UX Scores |
| **Epic** | EPIC-07: UX Scoring & Issue Prioritization |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **Design Manager**  
I want **to see six standardized UX scores for my design**  
So that **I can quickly assess overall design quality across key dimensions**.

**Business Value**

Standardized scoring enables repeatable UX governance and comparison over time.

**Acceptance Criteria**

- **Given** completed rule validation and AI review  
  **When** scoring executes  
  **Then** the system generates Overall UX, Accessibility, Visual Design, Consistency, Content, and Heuristic scores (BRD §7.7).

- **Given** any generated score  
  **When** I view the score  
  **Then** the value is an integer from 0 to 100 inclusive (BRD §7.7).

- **Given** scoring completes  
  **When** scores are persisted  
  **Then** exactly six score types are stored per report [NEEDS CLARIFICATION: scoring formula/weights — not specified in BRD].

**Dependencies**

US-019 through US-032, US-035.

**Source Evidence**

BRD §6 step 9, §7.7, §7.9 (Category Scores).

**Assumptions**

A-07: Weighted aggregation from rule and AI outcomes.

**Open Questions**

None (formula is assumption, not blocking question).

**Notes**

Scoring engine is separate module per ADR-007.

---

#### US-034: Produce Prioritized Findings with Severity

| Field | Detail |
|-------|--------|
| **Story ID** | US-034 |
| **Title** | Produce Prioritized Findings with Severity |
| **Epic** | EPIC-07: UX Scoring & Issue Prioritization |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UX Designer**  
I want **every validation finding to include severity and actionable details**  
So that **I can prioritize fixes based on impact**.

**Business Value**

Issue prioritization transforms raw detections into actionable review workflows.

**Acceptance Criteria**

- **Given** rule-engine or AI review produces a finding  
  **When** the finding is recorded  
  **Then** it includes category, severity, description, reason, recommendation, impact, and reference to affected component (BRD §7.8).

- **Given** a finding severity assignment  
  **When** severity is set  
  **Then** it is one of: Critical, High, Medium, Low, or Informational (BRD §7.8).

- **Given** multiple findings with varying severity  
  **When** findings are presented  
  **Then** they are ordered or filterable by severity for prioritization.

**Dependencies**

US-019 through US-032.

**Source Evidence**

BRD §7.8, §7.9 (Detected Issues).

**Assumptions**

None.

**Open Questions**

None.

**Notes**

Findings from both `rule_engine` and `ai_review` sources per architecture.

---

#### US-035: Initiate Async Validation Job

| Field | Detail |
|-------|--------|
| **Story ID** | US-035 |
| **Title** | Initiate Async Validation Job |
| **Epic** | EPIC-08: Validation Workflow |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **Product Designer**  
I want **to start a validation that runs in the background**  
So that **I can wait for results without the application freezing**.

**Business Value**

Supports 30-second validation performance target and scalable processing.

**Acceptance Criteria**

- **Given** I submit a valid Figma URL with active connection  
  **When** I initiate validation  
  **Then** a validation job is created with queued status and a job identifier is returned (BRD §14 pipeline).

- **Given** a validation job is queued  
  **When** the worker picks up the job  
  **Then** the pipeline executes: Figma fetch → extraction → classification → rules → AI → scoring → report (BRD §14).

- **Given** a typical design frame  
  **When** validation completes  
  **Then** total processing time is under 30 seconds (BRD §8 Performance).

**Dependencies**

US-008 or US-009, US-005, US-003.

**Source Evidence**

BRD §6, §8 Performance, §14; ADR-001.

**Assumptions**

A-03: Async job model with polling.

**Open Questions**

None.

**Notes**

Job creation returns 202 Accepted per PROPOSED API contract.

---

#### US-036: Monitor Validation Job Progress

| Field | Detail |
|-------|--------|
| **Story ID** | US-036 |
| **Title** | Monitor Validation Job Progress |
| **Epic** | EPIC-08: Validation Workflow |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UX Designer**  
I want **to see validation progress while my job is running**  
So that **I know the system is working and when results will be ready**.

**Business Value**

Meets loading state governance and reduces user uncertainty during 30-second validation.

**Acceptance Criteria**

- **Given** a validation job is in progress  
  **When** I view the job status  
  **Then** I see the current pipeline stage and progress indication (GR-011).

- **Given** a validation job completes successfully  
  **When** I view the job status  
  **Then** I see completed status with a link to the report (BRD §6 step 10).

- **Given** a validation job fails  
  **When** I view the job status  
  **Then** I see failed status with a meaningful error message (BRD §7.2, §8 Reliability; GR-012).

**Dependencies**

US-035.

**Source Evidence**

BRD §6 steps 5–10; GR-011 (loading states).

**Assumptions**

A-03.

**Open Questions**

None.

**Notes**

Pipeline stages align with PROPOSED implementation guidelines.

---

#### US-037: View Past Validation Jobs

| Field | Detail |
|-------|--------|
| **Story ID** | US-037 |
| **Title** | View Past Validation Jobs |
| **Epic** | EPIC-08: Validation Workflow |
| **Priority** | P2 |
| **MVP Classification** | Non-MVP |

**User Story**

As a **Product Manager**  
I want **to view my past validation jobs**  
So that **I can return to previous reports without re-running validation**.

**Business Value**

Improves workflow efficiency for iterative design review cycles.

**Acceptance Criteria**

- **Given** I have completed prior validations  
  **When** I view my validation history  
  **Then** I see a list of jobs with status, Figma URL, and creation date.

- **Given** I select a completed job from history  
  **When** I open it  
  **Then** I am navigated to the associated report.

- **Given** I have no prior validations  
  **When** I view validation history  
  **Then** I see an empty state with guidance to start a validation (GR-013).

**Dependencies**

US-035, US-038.

**Source Evidence**

BRD §6 (repeatable workflow implied); PROPOSED `GET /validations` in api-contract.md.

**Assumptions**

None.

**Open Questions**

None.

**Notes**

History list is PROPOSED; not explicit in BRD but supports scalable governance.

---

#### US-038: View Interactive UX Validation Report

| Field | Detail |
|-------|--------|
| **Story ID** | US-038 |
| **Title** | View Interactive UX Validation Report |
| **Epic** | EPIC-09: Reporting & Export |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UX Designer**  
I want **to view an interactive UX validation report**  
So that **I can explore scores, issues, strengths, and recommendations in detail**.

**Business Value**

Core deliverable of the platform; enables data-driven design improvements.

**Acceptance Criteria**

- **Given** a completed validation job  
  **When** I open the report  
  **Then** I see executive summary, overall UX score, detected issues, strengths, improvement areas, recommendations, category scores, component analysis, and validation summary (BRD §7.9).

- **Given** I open a report  
  **When** the report loads  
  **Then** it loads within 5 seconds (BRD §8 Performance).

- **Given** I view the report on any device  
  **When** the viewport changes  
  **Then** the layout adapts for mobile, tablet, and desktop (GR-010).

- **Given** I view the report UI  
  **When** I interact with it  
  **Then** it meets WCAG AA accessibility requirements (GR-014).

**Dependencies**

US-033, US-034, US-036.

**Source Evidence**

BRD §6 step 10, §7.9, §8 Performance.

**Assumptions**

A-10.

**Open Questions**

None.

**Notes**

Interactive web view is CONFIRMED in BRD §7.9.

---

#### US-039: Export UX Report as PDF

| Field | Detail |
|-------|--------|
| **Story ID** | US-039 |
| **Title** | Export UX Report as PDF |
| **Epic** | EPIC-09: Reporting & Export |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **Design Manager**  
I want **to export the UX report as a PDF**  
So that **I can share findings with stakeholders who do not use the platform**.

**Business Value**

Enables standardized UX reports for governance and handoff meetings.

**Acceptance Criteria**

- **Given** a completed report  
  **When** I request PDF export  
  **Then** I receive a downloadable PDF file containing report sections: executive summary, scores, issues, strengths, improvement areas, recommendations, category scores, component analysis, and validation summary (BRD §7.9).

- **Given** PDF generation fails  
  **When** the error occurs  
  **Then** I receive a meaningful error message (GR-012).

**Dependencies**

US-038.

**Source Evidence**

BRD §6 step 11, §7.9 (PDF Export).

**Assumptions**

A-06.

**Open Questions**

None.

**Notes**

PDF generation approach is PROPOSED (ADR-011).

---

#### US-040: Export UX Report as JSON

| Field | Detail |
|-------|--------|
| **Story ID** | US-040 |
| **Title** | Export UX Report as JSON |
| **Epic** | EPIC-09: Reporting & Export |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As an **Engineering Team member**  
I want **to export the UX report as JSON**  
So that **I can integrate validation data into other tools and workflows**.

**Business Value**

Supports scalable design governance and downstream automation.

**Acceptance Criteria**

- **Given** a completed report  
  **When** I request JSON export  
  **Then** I receive a downloadable JSON file with the full report data structure including scores, findings, and all report sections (BRD §7.9).

- **Given** JSON export  
  **When** I compare it to the interactive report data  
  **Then** the content is consistent with the web report API response.

**Dependencies**

US-038.

**Source Evidence**

BRD §6 step 11, §7.9 (JSON Export).

**Assumptions**

A-06: JSON is canonical export format.

**Open Questions**

None.

**Notes**

None.

---

#### US-042: Ephemeral Design Data Retention

| Field | Detail |
|-------|--------|
| **Story ID** | US-042 |
| **Title** | Ephemeral Design Data Retention |
| **Epic** | EPIC-10: Security & Data Governance |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **Design Manager**  
I want **my Figma design data to be stored only temporarily by default**  
So that **my intellectual property is not permanently retained without my consent**.

**Business Value**

Fulfills security requirement and builds trust with design teams.

**Acceptance Criteria**

- **Given** a validation job extracts design data  
  **When** the data is stored  
  **Then** it is marked with ephemeral retention policy and an expiration time (BRD §8 Security; ADR-004).

- **Given** ephemeral design data has expired  
  **When** the retention period elapses  
  **Then** the design snapshot is deleted automatically.

- **Given** default retention policy  
  **When** no consent has been given  
  **Then** no permanent storage of customer Figma files occurs (BRD §8 Security).

**Dependencies**

US-010 through US-015, US-035.

**Source Evidence**

BRD §8 Security (no permanent storage without consent); ADR-004.

**Assumptions**

A-04.

**Open Questions**

OQ-06 (for permanent storage path only).

**Notes**

Reports (scores, findings) persist separately from design snapshots per architecture.

---

#### US-044: Graceful Handling of Figma and Validation Failures

| Field | Detail |
|-------|--------|
| **Story ID** | US-044 |
| **Title** | Graceful Handling of Figma and Validation Failures |
| **Epic** | EPIC-10: Security & Data Governance |
| **Priority** | P1 |
| **MVP Classification** | MVP |

**User Story**

As a **UX Designer**  
I want **clear error messages when Figma or validation fails**  
So that **I can understand what went wrong and how to resolve it**.

**Business Value**

Reduces support burden and improves reliability perception.

**Acceptance Criteria**

- **Given** Figma API returns an authentication failure  
  **When** the error is handled  
  **Then** I receive a meaningful message about authentication failure (BRD §7.2).

- **Given** Figma API returns a transient failure  
  **When** the system retries  
  **Then** retry mechanisms are applied before reporting failure (BRD §8 Reliability).

- **Given** an unrecoverable validation failure  
  **When** the job fails  
  **Then** the job status is marked failed with error code and human-readable message (BRD §8 Reliability; GR-012).

- **Given** any system error  
  **When** logged  
  **Then** sensitive tokens and credentials are not included in logs (GR-033).

**Dependencies**

US-005, US-035.

**Source Evidence**

BRD §7.2 (meaningful error messages, auth failures), §8 Reliability (graceful API failures, retry, logging, error recovery).

**Assumptions**

None.

**Open Questions**

None.

**Notes**

Applies across Figma connector and validation pipeline.

---

### P2

---

#### US-041: Filter Report Findings by Category and Severity

| Field | Detail |
|-------|--------|
| **Story ID** | US-041 |
| **Title** | Filter Report Findings by Category and Severity |
| **Epic** | EPIC-09: Reporting & Export |
| **Priority** | P2 |
| **MVP Classification** | Non-MVP |

**User Story**

As a **UX Designer**  
I want **to filter report findings by category and severity**  
So that **I can focus on the most relevant issues for my current review**.

**Business Value**

Improves review efficiency for designs with many findings.

**Acceptance Criteria**

- **Given** a report with multiple findings  
  **When** I filter by severity (Critical, High, Medium, Low, Informational)  
  **Then** only matching findings are displayed (BRD §7.8).

- **Given** a report with findings across categories  
  **When** I filter by category  
  **Then** only findings from the selected category are displayed (BRD §9).

- **Given** filters are applied  
  **When** no findings match  
  **Then** I see an empty state with guidance to adjust filters (GR-013).

**Dependencies**

US-038, US-034.

**Source Evidence**

BRD §7.8 (severity levels), §7.9 (Detected Issues), §9 (categories).

**Assumptions**

None.

**Open Questions**

None.

**Notes**

Indexed findings support performant filtering per database schema.

---

#### US-043: User Consent for Extended Design Storage

| Field | Detail |
|-------|--------|
| **Story ID** | US-043 |
| **Title** | User Consent for Extended Design Storage |
| **Epic** | EPIC-10: Security & Data Governance |
| **Priority** | P2 |
| **MVP Classification** | Non-MVP |

**User Story**

As a **UX Designer**  
I want **to optionally consent to extended retention of my design data**  
So that **I can revisit raw design snapshots beyond the default ephemeral period when needed**.

**Business Value**

Balances security requirements with user flexibility for extended analysis.

**Acceptance Criteria**

- **Given** I am viewing a validation result  
  **When** I am offered a consent option for extended storage  
  **Then** the consent terms are clearly presented [NEEDS CLARIFICATION: OQ-06 — consent UI copy and legal basis].

- **Given** I provide explicit consent  
  **When** consent is recorded  
  **Then** the design snapshot retention policy changes from ephemeral to consented (BRD §8 Security; ADR-004).

- **Given** I decline or do not provide consent  
  **When** the ephemeral TTL expires  
  **Then** design data is deleted per US-042.

**Dependencies**

US-042.

**Source Evidence**

BRD §8 Security (no permanent storage without consent); ADR-004.

**Assumptions**

None.

**Open Questions**

OQ-06: Consent workflow for permanent Figma storage.

**Notes**

MVP defaults to ephemeral-only; consent enables long-term retention path.

---

### P3

---

#### US-045: View Category Score Breakdown in Report

| Field | Detail |
|-------|--------|
| **Story ID** | US-045 |
| **Title** | View Category Score Breakdown in Report |
| **Epic** | EPIC-09: Reporting & Export |
| **Priority** | P3 |
| **MVP Classification** | Non-MVP |

**User Story**

As a **Design Manager**  
I want **to see how each validation category contributed to my scores**  
So that **I can identify which areas need the most improvement**.

**Business Value**

Enhances report actionability beyond aggregate scores.

**Acceptance Criteria**

- **Given** a completed report with category scores  
  **When** I view the score breakdown section  
  **Then** I see all six scores displayed with visual distinction (BRD §7.9 Category Scores).

- **Given** a category with a low score  
  **When** I view the breakdown  
  **Then** I can navigate to related findings for that category.

**Dependencies**

US-033, US-038.

**Source Evidence**

BRD §7.9 (Category Scores), §7.7.

**Assumptions**

None.

**Open Questions**

None.

**Notes**

Core scores are MVP via US-038; this story enhances score-to-findings navigation.

---

### Future / Later

The following capabilities are explicitly out of Phase 1 scope (BRD §4, §13) and are not assigned MVP stories. They are recorded for traceability only.

| Story ID | Title | BRD Source | Notes |
|----------|-------|------------|-------|
| US-F01 | Screenshot-Based Design Validation | BRD §4 Out of Scope, §13 | Future phase |
| US-F02 | Website URL Validation | BRD §4, §13 | Future phase |
| US-F03 | Browser Extension for Validation | BRD §4, §13 | Future phase |
| US-F04 | Native Figma Plugin | BRD §4, §13 | Future phase |
| US-F05 | Design Editing Inside Figma | BRD §4 | Future phase |
| US-F06 | Multi-File Design Comparison | BRD §4, §13 | Future phase |
| US-F07 | Version History Analysis | BRD §4, §13 | Future phase |
| US-F08 | Team Collaboration Workflows | BRD §4, §13 | Future phase |
| US-F09 | Design System Compliance Dashboard | BRD §13 | Future phase |
| US-F10 | Organization-Specific UX Rules | BRD §13 | Future phase |
| US-F11 | CI/CD Integration for Validation | BRD §13 | Future phase |
| US-F12 | Trend Analytics Across Projects | BRD §13 | Future phase |

---

## Story Dependencies

```text
US-001 (Login)
  └── US-003 (Session Protection)
        ├── US-004 (RBAC / Ownership)
        ├── US-005 (Figma Connect)
        │     ├── US-006 (Connection Status)
        │     ├── US-007 (Disconnect) [P2]
        │     └── US-008 (Submit URL)
        │           └── US-009 (Frame Selection)
        │                 └── US-035 (Async Job)
        │                       ├── US-010 (Hierarchy Extraction)
        │                       │     ├── US-011 (Typography)
        │                       │     ├── US-012 (Colors)
        │                       │     ├── US-013 (Layout)
        │                       │     ├── US-014 (Images/Icons)
        │                       │     └── US-015 (Variables/Instances)
        │                       │           └── US-016, US-017, US-018 (Classification)
        │                       │                 └── US-019..US-030 (Rule Validation)
        │                       │                       └── US-031 (AI Analysis)
        │                       │                             └── US-032 (AI Recommendations)
        │                       │                                   └── US-033 (Scores)
        │                       │                                         └── US-034 (Findings)
        │                       ├── US-036 (Job Progress)
        │                       ├── US-042 (Ephemeral Storage)
        │                       └── US-044 (Error Handling)
        └── US-037 (Job History) [P2]
              └── US-038 (Interactive Report)
                    ├── US-039 (PDF Export)
                    ├── US-040 (JSON Export)
                    ├── US-041 (Filter Findings) [P2]
                    └── US-045 (Score Breakdown) [P3]

US-002 (Logout) [P2] → depends on US-001
US-043 (Consent Storage) [P2] → depends on US-042
```

### Critical Path (MVP)

`US-001 → US-003 → US-005 → US-008 → US-035 → US-010 → US-016 → US-019 → US-031 → US-033 → US-038 → US-039/US-040`

---

## Traceability Matrix

| Story ID | BRD Source | Requirement / Business Rule | Evidence | Status |
| -------- | ---------- | --------------------------- | -------- | ------ |
| US-001 | §6 step 1, §7.1 | Authenticated users access platform | BRD §7.1 | Covered |
| US-002 | §7.1, §8 | Secure session termination | BRD §8 Security | Covered |
| US-003 | §7.1 | Authentication required | BRD §7.1; GR-030 | Covered |
| US-004 | §8 Security | Role-based access | BRD §8; GR-031 | Covered (OQ-05) |
| US-005 | §7.2 | Secure Figma API connection | BRD §7.2, §8 | Covered (OQ-04) |
| US-006 | §7.2 | Connection status visibility | BRD §7.2 | Covered |
| US-007 | §8 Security | Secure token management | BRD §8 | Covered |
| US-008 | §4, §6 step 2, §7.2 | Accept/validate Figma URLs; extract file/node ID | BRD §7.2 | Covered |
| US-009 | §4; user request July 5, 2026 | Figma frame selection with rendered preview display | BRD §4; user request | Covered (OQ-07) |
| US-010 | §7.3 | Extract frames, groups, hierarchy | BRD §7.3 | Covered |
| US-011 | §7.3, §7.5 | Extract typography | BRD §7.3 | Covered |
| US-012 | §7.3, §7.5 | Extract colors | BRD §7.3 | Covered |
| US-013 | §7.3, §7.5 | Extract layout, auto layout, constraints | BRD §7.3 | Covered |
| US-014 | §7.3 | Extract images, icons, constraints | BRD §7.3 | Covered |
| US-015 | §7.3 | Extract variables, component instances | BRD §7.3 | Covered |
| US-016 | §7.4 | Classify buttons, inputs, forms | BRD §7.4 | Covered |
| US-017 | §7.4 | Classify nav, cards, dialogs, modals, tabs, menus | BRD §7.4 | Covered |
| US-018 | §7.4 | Classify lists, tables, badges, chips, alerts, avatars, images, icons | BRD §7.4 | Covered |
| US-019 | §7.5, §9 | Typography validation | BRD §7.5, §9 | Covered |
| US-020 | §7.5, §9 | Color validation | BRD §7.5, §9 | Covered |
| US-021 | §7.5, §9 | Layout validation | BRD §7.5, §9 | Covered |
| US-022 | §7.5, §9 | Spacing validation | BRD §7.5, §9 | Covered |
| US-023 | §9, §3 | Accessibility validation | BRD §9, §3 | Covered |
| US-024 | §7.5, §9 | Form validation | BRD §7.5, §9 | Covered |
| US-025 | §7.5, §9 | Button validation | BRD §7.5, §9 | Covered |
| US-026 | §7.5, §9 | Navigation validation | BRD §7.5, §9 | Covered |
| US-027 | §9, §7.6 | Visual hierarchy validation | BRD §9 | Covered |
| US-028 | §9, §7.6 | Content validation | BRD §9 | Covered |
| US-029 | §7.5, §9, §3 | Consistency validation | BRD §7.5, §9 | Covered |
| US-030 | §9, §7.7 | UX heuristics validation | BRD §9 | Covered |
| US-031 | §7.6, §10, §12 | AI UX review dimensions | BRD §7.6, §10 | Covered (OQ-02) |
| US-032 | §10 | AI explanations, recommendations, prioritization | BRD §10 | Covered (OQ-02) |
| US-033 | §7.7 | Six scores 0–100 | BRD §7.7 | Covered |
| US-034 | §7.8 | Finding severity and fields | BRD §7.8 | Covered |
| US-035 | §6, §8, §14 | Async validation pipeline | BRD §8, §14 | Covered |
| US-036 | §6, §8 | Job progress visibility | BRD §6; GR-011 | Covered |
| US-037 | §6 | Validation history | PROPOSED api-contract | Covered |
| US-038 | §7.9, §8 | Interactive report all sections | BRD §7.9 | Covered |
| US-039 | §7.9 | PDF export | BRD §7.9 | Covered |
| US-040 | §7.9 | JSON export | BRD §7.9 | Covered |
| US-041 | §7.8, §9 | Filter findings | BRD §7.8, §9 | Covered |
| US-042 | §8 Security | Ephemeral design storage | BRD §8; ADR-004 | Covered |
| US-043 | §8 Security | Consent for permanent storage | BRD §8; ADR-004 | Covered (OQ-06) |
| US-044 | §7.2, §8 | Graceful failures, retries, logging | BRD §7.2, §8 | Covered |
| US-045 | §7.9 | Category score breakdown | BRD §7.9 | Covered |

---

## MVP Stories

The following **39 stories** constitute the Phase 1 MVP — the minimum set required to deliver the core business outcome (automated Figma UX validation with rule + AI analysis, scoring, and report export):

`US-001, US-003, US-004, US-005, US-006, US-008, US-009, US-010, US-011, US-012, US-013, US-014, US-015, US-016, US-017, US-018, US-019, US-020, US-021, US-022, US-023, US-024, US-025, US-026, US-027, US-028, US-029, US-030, US-031, US-032, US-033, US-034, US-035, US-036, US-038, US-039, US-040, US-042, US-044`

**Non-MVP (P2/P3):** US-002, US-007, US-037, US-041, US-043, US-045

---

## Quality Validation Summary

| Check | Result |
|-------|--------|
| Every BRD §7 functional requirement covered | Pass |
| All 12 MVP validation categories have stories | Pass (US-019–US-030) |
| All 6 scores and 5 severities addressed | Pass (US-033, US-034) |
| Out-of-scope items excluded from MVP | Pass |
| Stories follow INVEST (independent, testable) | Pass |
| No duplicate stories | Pass |
| Traceability matrix complete | Pass |
| Blocking open questions visible | Pass (7 questions) |
| No implementation tasks included | Pass |
| Assumptions separated from confirmed facts | Pass |

---

*Generated by User Story Generator Agent — July 3, 2026*
