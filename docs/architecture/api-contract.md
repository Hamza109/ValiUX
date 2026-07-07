# API Contract — AI UX Validator Platform (Phase 1)

**Version:** 1.0  
**Date:** July 3, 2026  
**Status:** Proposed  
**Evidence:** `docs/ux-validator-brd.md` (v1.0); `.specify/memory/constitution.md` (GR-020, GR-021, GR-022, GR-023, GR-030)

---

## Evidence Classification

- **CONFIRMED:** Behavior required by BRD.
- **PROPOSED:** Endpoint design not specified in BRD; derived from user journey and functional requirements.
- **NOT EVIDENCED:** Authentication mechanism, exact role names, rate limits.

---

## Base URL

**PROPOSED:** `https://api.{environment}.ux-validator.example.com/v1`

---

## Authentication

| Item | Detail |
|------|--------|
| Requirement | **CONFIRMED** — authenticated users only (BRD §7.1) |
| Mechanism | **NOT EVIDENCED** — PROPOSED: Bearer JWT or session cookie via auth adapter (OQ-01) |
| Protected routes | All endpoints except `POST /auth/login` and `GET /health` |
| Governance | GR-030, GR-031 |

### Headers (PROPOSED)

```
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

---

## Standard Response Envelope (GR-021)

### Success

```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "uuid",
    "timestamp": "2026-07-03T10:00:00Z"
  }
}
```

### Error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message (GR-012)",
    "details": []
  },
  "meta": {
    "requestId": "uuid",
    "timestamp": "2026-07-03T10:00:00Z"
  }
}
```

### Standard HTTP Status Codes

| Code | Usage |
|------|-------|
| 200 | Success |
| 201 | Resource created |
| 400 | Validation error (GR-020) |
| 401 | Unauthenticated (GR-030) |
| 403 | Unauthorized (GR-031) |
| 404 | Resource not found |
| 409 | Conflict |
| 422 | Semantic validation failure |
| 429 | Rate limited (PROPOSED) |
| 500 | Unhandled server error (GR-022 — must be mapped, not leaked) |
| 502 | Upstream failure (Figma / AI provider) |
| 503 | Service unavailable |

---

## Endpoints

### Health

#### `GET /health`

**PROPOSED** — operational readiness.

| Auth | None |
|------|------|

**Response 200**

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "version": "1.0.0"
  }
}
```

---

### Authentication

#### `POST /auth/login`

**CONFIRMED** — local email/password + JWT; supports BRD §7.1 login journey (stakeholder decision July 3, 2026).

| Auth | None |
|------|------|

**Request Body (CONFIRMED — local email/password)**

```json
{
  "email": "user@example.com",
  "password": "string"
}
```

**Response 200**

```json
{
  "success": true,
  "data": {
    "accessToken": "jwt",
    "expiresIn": 86400,
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "displayName": "Jane Designer",
      "roles": ["user"]
    }
  }
}
```

**Errors:** 401 invalid credentials

---

#### `POST /auth/logout`

**PROPOSED**

| Auth | Required |

**Response 204** — No content

---

#### `GET /auth/me`

**PROPOSED**

| Auth | Required |

**Response 200**

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "displayName": "Jane Designer",
    "roles": ["user"]
  }
}
```

---

### Figma Connection

#### `GET /figma/connection`

**PROPOSED** — supports secure Figma API access (BRD §7.2, §8 Security).

| Auth | Required |

**Response 200**

```json
{
  "success": true,
  "data": {
    "connected": true,
    "status": "active",
    "lastVerifiedAt": "2026-07-03T09:00:00Z"
  }
}
```

Token value is **never** returned (GR-033).

---

#### `PUT /figma/connection`

**PROPOSED** — ASSUMPTION A-01: user-provided Figma PAT.

| Auth | Required |

**Request Body**

```json
{
  "personalAccessToken": "figd_..."
}
```

**Validation (GR-020)**

- `personalAccessToken`: required, non-empty string, max 512 chars

**Response 200**

```json
{
  "success": true,
  "data": {
    "connected": true,
    "status": "active",
    "lastVerifiedAt": "2026-07-03T09:05:00Z"
  }
}
```

**Errors**

| Code | HTTP | Message context |
|------|------|-----------------|
| `FIGMA_AUTH_FAILED` | 401 | BRD §7.2 — authentication failures handled gracefully |
| `FIGMA_TOKEN_INVALID` | 422 | Invalid token format |

---

#### `DELETE /figma/connection`

**PROPOSED**

| Auth | Required |

**Response 204**

---

#### `GET /figma/files/{fileId}/frames`

**CONFIRMED (US-009, July 5, 2026)** — resolves OQ-07 frame picker endpoint. Returns top-level frames with optional Figma-rendered preview URLs (display-only; not used for analysis).

| Auth | Required |

**Path params**

| Param | Validation |
|-------|------------|
| `fileId` | Non-empty alphanumeric Figma file key (GR-020) |

**Response 200**

```json
{
  "success": true,
  "data": {
    "frames": [
      {
        "id": "1:234",
        "name": "Login Screen",
        "pageName": "Mobile",
        "previewUrl": "https://figma-alpha-api.s3.us-west-2.amazonaws.com/..."
      }
    ]
  }
}
```

`previewUrl` is optional per frame when Figma Images API generation fails (US-009 AC5).

**Errors**

| Code | HTTP | When |
|------|------|------|
| `FIGMA_NOT_CONNECTED` | 400 | No active Figma connection |
| `FIGMA_AUTH_FAILED` | 401 | PAT invalid or expired |
| `FIGMA_FILE_NOT_FOUND` | 404 | File inaccessible to user's token |
| `FIGMA_NO_FRAMES` | 404 | Zero top-level FRAME children discovered |
| `FIGMA_API_ERROR` | 502 | Upstream Figma failure |

Token value is **never** returned (GR-033). Preview URLs are ephemeral Figma CDN links — not persisted as analysis artifacts.

**OQ-07 status:** **Resolved** — inline dashboard frame picker consumes this endpoint for file-only URLs; frame URLs with `node-id` continue direct `POST /validations` submit (US-008).

---

### Validation Jobs

#### `POST /validations`

**CONFIRMED** journey steps 2–4 (BRD §6); **PROPOSED** REST shape.

| Auth | Required |

**Request Body**

```json
{
  "figmaUrl": "https://www.figma.com/design/{fileKey}/...?node-id=1-2"
}
```

**Validation (GR-020)**

| Field | Rules |
|-------|-------|
| `figmaUrl` | Required; valid HTTPS URL; must match Figma file/design URL patterns; extractable file ID (BRD §7.2) |

**Response 202 Accepted (PROPOSED async)**

```json
{
  "success": true,
  "data": {
    "jobId": "uuid",
    "status": "queued",
    "figmaFileId": "abc123",
    "figmaNodeId": "1:2",
    "pollUrl": "/v1/validations/uuid"
  }
}
```

**Errors**

| Code | HTTP | BRD Reference |
|------|------|---------------|
| `INVALID_FIGMA_URL` | 400 | §7.2 URL validation |
| `FIGMA_NOT_CONNECTED` | 400 | §7.2 API connection |
| `FIGMA_AUTH_FAILED` | 401 | §7.2 auth failures |
| `FIGMA_FILE_NOT_FOUND` | 404 | §7.2 |
| `FIGMA_API_ERROR` | 502 | §8 Reliability |

---

#### `GET /validations/{jobId}`

**PROPOSED** — poll validation status (BRD §6 steps 5–9; performance < 30s).

| Auth | Required |
|------|----------|
| Authorization | User must own job (GR-031) |

**Response 200 (in progress)**

```json
{
  "success": true,
  "data": {
    "jobId": "uuid",
    "status": "running",
    "progress": {
      "stage": "rule_validation",
      "percentComplete": 60
    },
    "startedAt": "2026-07-03T10:00:00Z"
  }
}
```

**Response 200 (completed)**

```json
{
  "success": true,
  "data": {
    "jobId": "uuid",
    "status": "completed",
    "reportId": "uuid",
    "completedAt": "2026-07-03T10:00:25Z"
  }
}
```

**Response 200 (failed)**

```json
{
  "success": true,
  "data": {
    "jobId": "uuid",
    "status": "failed",
    "error": {
      "code": "FIGMA_API_ERROR",
      "message": "Unable to retrieve design from Figma. Please verify URL and permissions."
    }
  }
}
```

---

#### `GET /validations`

**PROPOSED** — list user's validation history.

| Auth | Required |

**Query Parameters (PROPOSED)**

| Param | Type | Default |
|-------|------|---------|
| `page` | integer | 1 |
| `pageSize` | integer | 20 (max 100) |
| `status` | enum | optional filter |

**Response 200**

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "jobId": "uuid",
        "figmaUrl": "https://...",
        "status": "completed",
        "reportId": "uuid",
        "createdAt": "2026-07-03T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "totalItems": 42,
      "totalPages": 3
    }
  }
}
```

---

### Reports

#### `GET /reports/{reportId}`

**CONFIRMED** — interactive report (BRD §7.9); load < 5s (BRD §8).

| Auth | Required |
|------|----------|
| Authorization | User must own report (GR-031) |

**Response 200**

```json
{
  "success": true,
  "data": {
    "reportId": "uuid",
    "jobId": "uuid",
    "executiveSummary": "string",
    "scores": {
      "overallUx": 78,
      "accessibility": 65,
      "visualDesign": 82,
      "consistency": 74,
      "content": 70,
      "heuristic": 76
    },
    "strengths": ["string"],
    "improvementAreas": ["string"],
    "recommendations": [
      {
        "title": "string",
        "description": "string",
        "priority": "high"
      }
    ],
    "findings": [
      {
        "id": "uuid",
        "source": "rule_engine",
        "category": "typography",
        "severity": "high",
        "title": "Font size below minimum",
        "description": "string",
        "reason": "string",
        "recommendation": "string",
        "impact": "string",
        "affectedComponentRef": "node-id-or-path"
      }
    ],
    "componentAnalysis": [
      {
        "componentRef": "string",
        "componentType": "button",
        "findingCount": 3,
        "summary": "string"
      }
    ],
    "validationSummary": {
      "rulesExecuted": 48,
      "rulesPassed": 40,
      "rulesFailed": 8,
      "categories": ["typography", "layout", "color"]
    },
    "createdAt": "2026-07-03T10:00:25Z"
  }
}
```

**Field evidence**

| Field | BRD Ref |
|-------|---------|
| `scores.*` (6 types, 0–100) | §7.7 |
| `findings.severity` | §7.8 (Critical, High, Medium, Low, Informational) |
| `findings` fields | §7.8 |
| Report sections | §7.9 |

---

#### `GET /reports/{reportId}/export`

**CONFIRMED** — PDF and JSON export (BRD §7.9).

| Auth | Required |

**Query Parameters**

| Param | Required | Values |
|-------|----------|--------|
| `format` | Yes | `json`, `pdf` |

**Response 200 (format=json)**

- `Content-Type: application/json`
- `Content-Disposition: attachment; filename="ux-report-{reportId}.json"`
- Body: same structure as `GET /reports/{reportId}` data object

**Response 200 (format=pdf)**

- `Content-Type: application/pdf`
- `Content-Disposition: attachment; filename="ux-report-{reportId}.pdf"`
- Body: binary PDF

**Errors:** 400 invalid format; 404 report not found

---

## Webhooks

**NOT EVIDENCED** in BRD. Not included in Phase 1 contract.

---

## Rate Limiting

**NOT EVIDENCED** in BRD.

**PROPOSED:** 60 requests/minute per user; validation job creation 10/minute per user.

---

## Idempotency

**NOT EVIDENCED** in BRD.

**PROPOSED:** `POST /validations` accepts optional `Idempotency-Key` header to prevent duplicate jobs for identical URL within 24h.

---

## Open API Documentation

**PROPOSED:** OpenAPI 3.1 specification generated from code or maintained alongside this contract (GR-023).

---

## Requirement Traceability

| Endpoint Group | BRD Section |
|----------------|-------------|
| Auth | §7.1, §6 step 1 |
| Figma connection | §7.2, §8 Security |
| Validations | §6 steps 2–9, §7.2–§7.8, §14 |
| Reports | §7.9 |
| Export | §7.9 |

---

## Open Questions Affecting API

| ID | Question | API Impact |
|----|----------|------------|
| OQ-01 | Auth provider | Login request/response shape |
| OQ-04 | Figma token model | Connection endpoints |
| OQ-05 | RBAC roles | Role-based endpoint restrictions |
| OQ-07 | Frame selection UX | **Resolved (US-009)** — `GET /figma/files/{fileId}/frames`; inline dashboard picker |
