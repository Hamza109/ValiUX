# Secure Logging Audit — US-009 Select Target Frame and Preview

**Date:** July 5, 2026  
**Scope:** `GET /figma/files/{fileId}/frames`, frame discovery, preview fetch (FR-033, GR-033)  
**Pattern reference:** `specs/figma-url-submit/secure-logging-audit.md`

## Findings

| Area | Status | Evidence |
|------|--------|----------|
| Frames API request | **Pass** | Path param `fileId` only — never PAT in request body |
| Frames API response | **Pass** | Returns `id`, `name`, `pageName`, optional `previewUrl` — no token fields |
| Error responses | **Pass** | `FIGMA_NO_FRAMES`, `FIGMA_AUTH_FAILED`, etc. use generic copy |
| Server-side PAT resolution | **Pass** | `TokenVaultService.resolveToken` in `FigmaFramesService`; not returned to client |
| Connector API calls | **Pass** | PAT passed as `X-Figma-Token` header server-side only in `figma-api.client.ts` |
| Integration test | **Pass** | `figma-frames.spec.ts` asserts response JSON does not contain PAT substring |
| Dashboard frames fetch | **Pass** | Client calls authenticated API via Axios; no PAT in browser |
| Preview URLs | **Pass** | Ephemeral Figma CDN URLs returned; not logged in custom loggers |
| Request logging | **Pass (N/A)** | No custom body logger in Nest bootstrap |

## Conclusion

No PAT exposure identified in US-009 frame discovery or preview flow. Meets FR-033 and GR-033.
