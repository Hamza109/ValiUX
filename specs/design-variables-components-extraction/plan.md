# Implementation Plan: Extract Design Variables and Component Instances

**Branch**: `015-design-variables-components-extraction` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Prerequisites**: US-010–US-012 **COMPLETE**; US-013 and US-014 **planned/implemented**.

## Summary

Extend **`packages/design-extractor`** with **variables and components extraction** — final extractor in the US-010–US-015 pipeline. Captures `boundVariables` from subtree nodes, INSTANCE overrides, and COMPONENT definitions. **Subtree-first MVP**; file-level Figma Variables API documented as PROPOSED optional enrichment for US-035 (OQ-01). Update integration doc with full pipeline.

---

## Technical Context

**Language/Version**: TypeScript strict — **CONFIRMED**

**Testing**: Jest fixtures — **CONFIRMED**

**Constraints**: Implement after US-014; final `extractDesign()` extension

---

## Constitution Check

| Gate | Status |
|------|--------|
| GR-001–GR-004 | **Pass** (planned) |
| GR-040 | **Pass** (planned) |
| GR-073 | Integration doc update planned FR-010 |

---

## Project Structure (PROPOSED)

```text
packages/design-extractor/src/
├── types/variables-components.types.ts
├── types/variables-components-extraction.types.ts
├── mappers/figma-bound-variables.mapper.ts
├── mappers/figma-component.mapper.ts
├── extractors/variables-components.extractor.ts
└── extractors/design.extractor.ts    # MODIFY — final chain link

packages/design-extractor/test/
├── figma-bound-variables.mapper.spec.ts
├── figma-component.mapper.spec.ts
├── variables-components.extractor.spec.ts
└── fixtures/
    ├── bound-variables-nodes.json
    ├── component-instance-overrides.json
    ├── component-master-and-instance.json
    └── no-variables-or-components.json
```

---

## Technical Approach

### 1. Input

```typescript
interface VariablesComponentsExtractionInput {
  fileId: string;
  rootNodeId: string;
  rootDocument: FigmaNodeDocument;
  hierarchy: DesignHierarchy;
}
```

### 2. Variable bindings

Traverse all nodes; for each `boundVariables` map entry → `VariableBindingEntry`.

### 3. Components

| Node type | Output |
|-----------|--------|
| INSTANCE | `ComponentInstanceEntry` |
| COMPONENT | `ComponentDefinitionEntry` |
| COMPONENT_SET | Definition + variant refs (OQ-03) |

### 4. Full pipeline (`extractDesign`)

```text
hierarchy → typography → colors → layout → media → variables/components
```

### 5. Integration doc (FR-010)

Update `docs/architecture/design-extraction-integration.md`:

- Steps 7–8 for layout and media
- Step 9 for variables/components
- Empty dataset table for all extractors
- US-013 vs US-014 boundary table
- US-021/US-022/US-029/US-016–US-018 handoffs

### 6. Optional variables API (OQ-01 — PROPOSED, not MVP)

Document in plan only:

```text
US-035 MAY call GET /v1/files/{file_key}/variables/local
to enrich VariableBindingEntry.resolvedValue when subtree lacks values.
```

Not implemented in US-015 unless spike proves subtree bindings insufficient.

---

## Components

| Component | Action |
|-----------|--------|
| `variables-components.types.ts` | CREATE |
| `figma-bound-variables.mapper.ts` | CREATE |
| `figma-component.mapper.ts` | CREATE |
| `variables-components.extractor.ts` | CREATE |
| `design.extractor.ts` | MODIFY — final dataset |
| `design-extraction-integration.md` | MODIFY — full pipeline |

---

## Testing Strategy

- Bound variables fixture → SC-001
- Instance overrides → SC-002
- Master + instance → SC-003
- Empty → SC-004
- Full `extractDesign()` integration test → SC-007

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| `boundVariables` absent in nodes API response | HIGH | Spike T003; OQ-01 documents API fallback |
| COMPONENT outside subtree | MEDIUM | Partial definitions acceptable (A-002) |
| US-013/014 not merged | HIGH | Enforce sequencing |

---

## Implementation Phases

1. Types & mappers (variables + components)
2. Extractor core
3. Unit tests & fixtures
4. Composer finalization
5. Integration doc — full US-010–US-015 pipeline

---

## Cross-Story Dependency Diagram

```text
US-013 layout ──► US-014 media ──► US-015 variables/components
                                        │
                                        ├──► US-016–US-018
                                        └──► US-029
```
