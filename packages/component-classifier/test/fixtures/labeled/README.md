# Labeled Interactive Classification Fixtures

Ground-truth labels for macro recall validation (SC-005).

## Categories

| Category | Description |
|----------|-------------|
| `buttons` | `nodeId`s expected to classify as `button` |
| `inputFields` | `nodeId`s expected to classify as `input_field` |
| `formGroupings` | `containerNodeId`s expected to emit a `FormGrouping` |

## Labeling conventions

- Instance-match labels use `instanceNodeId` from component instances.
- Heuristic labels use hierarchy `FRAME`/`GROUP` `nodeId`.
- Form grouping labels reference the nearest qualifying container `nodeId`.
- Ambiguous nodes (dual button/input heuristic) are labeled with empty arrays.

Update manifest entries when heuristics change — `interactive-precision.spec.ts` guards macro recall ≥ 80%.
