# Validation Entry Workflow (Product Decision)

**Status**: Active  
**Effective**: July 6, 2026  
**Applies to**: All user stories and features after US-008 / US-009

---

## Primary workflow (MANDATORY for new features)

Users validate designs by **copying a frame link from Figma** and pasting it into the dashboard.

1. In Figma, select the **target frame** (screen/section to validate).
2. Right-click → **Copy link to selection** (or Share → copy link with `node-id`).
3. Paste the URL in UX Validator → **Validate design**.
4. System parses `fileId` + `nodeId`, verifies frame access, queues job, shows **frame preview** when available.

**URL requirement**: HTTPS Figma design/file URL **with `node-id`** query parameter.

Example:

```text
https://www.figma.com/design/{fileKey}/{File-Name}?node-id=1-1634
```

---

## What downstream features MUST assume

| Assumption | Detail |
|------------|--------|
| **Target frame is known at submit** | Every `validation_jobs` row has `figmaFileId` + `figmaNodeId` before pipeline runs |
| **Single-frame focus** | Extraction, rules, and AI operate on the **subtree of the linked node** — not whole-file discovery (A-09; BRD §12) |
| **Figma fetch** | Use `GET /v1/files/{fileId}/nodes?ids={nodeId}` (or equivalent node-scoped fetch) — **not** full-file document download |
| **No frame enumeration required** | New features MUST NOT depend on listing all frames in a file unless explicitly scoped as legacy/optional |

---

## Secondary workflow (legacy / optional)

**File-only URL → frame picker (US-009)** remains implemented for edge cases but is **not** the product default:

- Large community files may fail frame-list API calls.
- UX preference: designers already know which frame they want in Figma.
- New specs, tasks, and acceptance criteria should **not** require file-only picker flows unless marked `LEGACY`.

File-only URLs may still open the inline picker where supported; new E2E critical paths should use **frame URLs with `node-id`**.

---

## Impact on epics

| Epic / area | Guidance |
|-------------|----------|
| **EPIC-02** (Figma integration) | Frame URL submit + preview is complete path; de-emphasize file-level frame discovery in new AC |
| **EPIC-03** (Design extraction) | Input = job `figmaNodeId` + node subtree JSON (US-010, US-011, US-012+) |
| **EPIC-08** (Validation workflow) | Worker stages consume resolved `nodeId`; no re-selection step |
| **Future UI** | Do not add “pick a frame from file” unless product explicitly reopens OQ-07 |

---

## Traceability

- Resolves product direction on **OQ-07** (frame selection UX): primary = copy frame link; file picker = secondary.
- Aligns with **A-08** (file-level URLs may need selection) without making selection the default path.
- US-009 artifacts remain for reference; new work cites this document in `Stakeholder Decisions` sections.

---

## Spec Kit convention

When authoring `spec.md` for features after US-009:

```markdown
**Stakeholder Decisions** (Validation entry workflow — docs/product/validation-entry-workflow.md):
- Primary input: frame URL with `node-id` from Figma “Copy link to selection”.
- Scope assumes `figmaFileId` + `figmaNodeId` on the validation job; node-scoped Figma fetch only.
- File-only frame picker (US-009) is out of scope unless explicitly marked LEGACY.
```
