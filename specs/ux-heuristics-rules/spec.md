# Feature Specification: Validate UX Heuristics Rules

**Feature Branch**: `030-validate-ux-heuristics-rules`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- UX heuristic rules evaluate **cross-cutting usability anti-patterns** using extracted design data and classified components — meta-patterns not owned by category-specific validators (Forms, Buttons, Navigation, Content, etc.).
- **Backlog clarification resolved (PROPOSED v1)**: BRD §9 category 12 lists UX Heuristics; BRD §7.5 does not enumerate heuristic sub-rules; BRD §7.7 defines Heuristic Score. The rule engine provides a **deterministic Nielsen-inspired baseline** via `heuristics.*` rule family defined in this spec.
- **US-030 vs category-specific boundary**: Form errors (`forms.*`), button states (`buttons.*`), content clarity (`content.clarity.*`), and navigation patterns (`navigation.*`) remain in their categories. US-030 owns **meta-level heuristic anti-patterns** spanning multiple element types under `category: UX Heuristics`.

**Input**: User description: "As a UX Researcher, I want the system to validate designs against UX heuristics so that common usability anti-patterns are detected systematically."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Detect Unmarked Destructive Actions (Priority: P1)

Given classified interactive components with text matching destructive patterns (delete, remove, discard), the system evaluates whether they use warning/error visual treatment and produces findings when destructive actions appear visually indistinguishable from primary actions.

**Why this priority**: US-030 AC1; error prevention heuristic (PROPOSED v1; Nielsen #5).

**Independent Test**: Provide fixture with "Delete" button using primary/neutral styling; run heuristic rules; verify finding with `ruleId` `heuristics.error_prevention.destructive_unmarked` and `category: UX Heuristics`.

**Acceptance Scenarios**:

1. **Given** classified `button` with destructive label pattern and no warning/error color treatment, **When** heuristic rules execute, **Then** findings are generated with `ruleId` `heuristics.error_prevention.destructive_unmarked` (US-030 AC1; PROPOSED).
2. **Given** destructive button with warning/error fill or stroke, **When** heuristic rules execute, **Then** no destructive-unmarked finding is generated (PROPOSED — positive control).
3. **Given** US-025 evaluates `buttons.cta.low_visibility`, **When** heuristic rules run, **Then** distinct ruleIds — Buttons vs UX Heuristics (US-025 boundary; PROPOSED).

---

### User Story 2 — Detect Missing Exit Affordance in Modal/Dialog Patterns (Priority: P1)

Given classified container components matching modal/dialog patterns, the system evaluates dismiss affordances (close button, cancel action) and produces findings when no exit path is detected.

**Why this priority**: US-030 AC1; user control and freedom heuristic (PROPOSED v1; Nielsen #3).

**Independent Test**: Provide fixture with `modal` or dialog-classified container without close/cancel child; run heuristic rules; verify finding with `ruleId` `heuristics.user_control.exit_affordance_missing`.

**Acceptance Scenarios**:

1. **Given** modal/dialog-classified container without close icon, cancel button, or overlay dismiss pattern, **When** heuristic rules execute, **Then** findings are generated with `ruleId` `heuristics.user_control.exit_affordance_missing` (US-030 AC1; PROPOSED).
2. **Given** modal with visible close or cancel affordance, **When** heuristic rules execute, **Then** no exit-affordance finding is generated (PROPOSED — positive control).

---

### User Story 3 — Detect Excessive Primary CTAs in Same Section (Priority: P1)

Given classified buttons and layout hierarchy within a section container, the system counts high-emphasis actions and produces findings when more than configured maximum compete for attention.

**Why this priority**: US-030 AC1; cognitive load / aesthetic minimalism heuristic (PROPOSED v1).

**Independent Test**: Provide fixture with three primary-styled buttons in same parent frame; run heuristic rules; verify finding with `ruleId` `heuristics.cognitive_load.multiple_primary_ctas`.

**Acceptance Scenarios**:

1. **Given** a section with more than `maxPrimaryCtasPerSection` high-emphasis buttons, **When** heuristic rules execute, **Then** findings are generated with `ruleId` `heuristics.cognitive_load.multiple_primary_ctas` (US-030 AC1; PROPOSED).
2. **Given** one primary and secondary buttons with clear hierarchy, **When** heuristic rules execute, **Then** no multiple-primary finding is generated (PROPOSED — positive control).
3. **Given** US-027 flags `visual_hierarchy.emphasis.cta_not_prominent`, **When** heuristic rules run, **Then** emphasis delta rules stay Visual Hierarchy; count-based anti-pattern stays UX Heuristics (US-027 boundary; PROPOSED).

---

### User Story 4 — Detect Icon-Only Control Clusters Without Labels (Priority: P1)

Given classified interactive components in the same parent group, the system evaluates label coverage and produces findings when a cluster of icon-only controls lacks text labels.

**Why this priority**: US-030 AC1; recognition over recall heuristic (PROPOSED v1; Nielsen #6).

**Independent Test**: Provide fixture with ≥3 icon-only buttons in same toolbar parent; run heuristic rules; verify finding with `ruleId` `heuristics.recognition.icon_only_cluster`.

**Acceptance Scenarios**:

1. **Given** ≥ configured `minIconOnlyClusterSize` interactive components in same parent without visible text labels, **When** heuristic rules execute, **Then** findings are generated with `ruleId` `heuristics.recognition.icon_only_cluster` (US-030 AC1; PROPOSED).
2. **Given** US-028 flags `content.clarity.label_missing` on individual controls, **When** heuristic rules run, **Then** per-control clarity stays Content; cluster pattern stays UX Heuristics (US-028 boundary; PROPOSED).

---

### User Story 5 — Detect Destructive Flow Without Cancel/Secondary Action (Priority: P1)

Given destructive-labeled primary action in a flow section, the system evaluates nearby secondary/cancel actions and produces findings when user cannot easily abort.

**Why this priority**: US-030 AC1; error prevention and user control (PROPOSED v1).

**Independent Test**: Provide fixture with lone "Delete account" button without Cancel nearby; run heuristic rules; verify finding with `ruleId` `heuristics.error_prevention.no_cancel_path`.

**Acceptance Scenarios**:

1. **Given** destructive primary action without cancel/secondary button within same section, **When** heuristic rules execute, **Then** findings are generated with `ruleId` `heuristics.error_prevention.no_cancel_path` (US-030 AC1; PROPOSED).
2. **Given** destructive action paired with Cancel/Back secondary, **When** heuristic rules execute, **Then** no cancel-path finding is generated (PROPOSED — positive control).

---

### User Story 6 — Detect List/Table Without Empty-State Pattern (Priority: P2)

Given classified `list` or `table` components with zero child content rows, the system evaluates empty-state affordances and produces findings when no placeholder or guidance pattern is present.

**Why this priority**: US-030 AC1; visibility of system status heuristic (PROPOSED v1; Nielsen #1).

**Independent Test**: Provide fixture with empty `table` and no empty-state text/icon child; run heuristic rules; verify finding with `ruleId` `heuristics.system_status.empty_state_missing`.

**Acceptance Scenarios**:

1. **Given** classified `list` or `table` with zero data children and no empty-state pattern child, **When** heuristic rules execute, **Then** findings are generated with `ruleId` `heuristics.system_status.empty_state_missing` (US-030 AC1; PROPOSED).
2. **Given** empty list with "No items" or equivalent guidance text, **When** heuristic rules execute, **Then** no empty-state finding is generated (PROPOSED — positive control).

---

### User Story 7 — Detect Affordance Mismatch Within Same Component Type (Priority: P2)

Given classified components of the same `componentType` with divergent visual affordance (filled vs text-only, link-styled vs button-styled), the system produces findings when users may confuse interaction models.

**Why this priority**: US-030 AC1; consistency and standards heuristic (PROPOSED v1; Nielsen #4) — distinct from US-029 design-token consistency.

**Independent Test**: Provide fixture with two `button` instances — one filled, one text-only — in same section; run heuristic rules; verify finding with `ruleId` `heuristics.consistency.affordance_mismatch`.

**Acceptance Scenarios**:

1. **Given** same-type interactive components in same section with incompatible affordance signals (fill vs ghost/link), **When** heuristic rules execute, **Then** findings are generated with `ruleId` `heuristics.consistency.affordance_mismatch` (US-030 AC1; PROPOSED).
2. **Given** US-029 flags `consistency.color.application_mismatch` on token drift, **When** heuristic rules run, **Then** token consistency stays Consistency; affordance confusion stays UX Heuristics (US-029 boundary; PROPOSED).

---

### User Story 8 — Detect Excessive Competing Emphasis in Container (Priority: P2)

Given typography and classified interactive elements within a container, the system counts competing emphasis elements (headings + primary buttons) and produces findings when visual noise exceeds threshold.

**Why this priority**: US-030 AC1; aesthetic and minimalist design heuristic (PROPOSED v1; Nielsen #8).

**Independent Test**: Provide fixture with multiple headings and CTAs at equal emphasis in one card; run heuristic rules; verify finding with `ruleId` `heuristics.aesthetic.visual_noise`.

**Acceptance Scenarios**:

1. **Given** container with emphasis element count exceeding `maxEmphasisElementsPerContainer`, **When** heuristic rules execute, **Then** findings are generated with `ruleId` `heuristics.aesthetic.visual_noise` (US-030 AC1; PROPOSED).

---

### User Story 9 — Categorize Findings Under UX Heuristics (Priority: P1)

Every heuristic rule violation produces a normalized finding categorized under UX Heuristics per BRD §9 category 12.

**Why this priority**: US-030 AC2.

**Independent Test**: Trigger any heuristic violation; verify `category: UX Heuristics`.

**Acceptance Scenarios**:

1. **Given** a heuristic rule violation, **When** a finding is created, **Then** it is categorized under `UX Heuristics` (US-030 AC2; BRD §9 category 12).
2. **Given** all heuristic findings, **When** inspected, **Then** `category` is always `'UX Heuristics'` (US-030 AC2).

---

### User Story 10 — Consume Extraction and Classification Datasets (Priority: P1)

Heuristic rules operate on classification, typography, colors, layout, and hierarchy — without re-implementing extraction.

**Acceptance Scenarios**:

1. **Given** `ComponentClassificationDataset`, **When** heuristic rules run, **Then** interactive, navigation, and content slices used (US-016–US-018).
2. **Given** `LayoutDataset` and `DesignHierarchy`, **When** section-scoped rules run, **Then** parent-child grouping uses hierarchy (US-010, US-013).

---

### User Story 11 — Register Heuristics Validator in Orchestrator (Priority: P1)

Register UX Heuristics category validator in `runRuleValidation()` (ADR-005).

**Acceptance Scenarios**:

1. **Given** `classification` present, **When** `runRuleValidation()` executes, **Then** it delegates to `runHeuristicRules()` and merges heuristic findings (ADR-005).
2. **Given** empty classification, **When** rules run, **Then** zero findings — not an error (PROPOSED).

---

### User Story 12 — Wire Worker Integration (Priority: P1)

Worker passes extraction and classification to heuristic rules via orchestrator (US-035).

**Acceptance Scenarios**:

1. **Given** `ctx.extraction` and `ctx.classification`, **When** `RuleValidationStage` runs, **Then** heuristic rules receive required inputs.

---

### Edge Cases

- **Ambiguous modal detection**: Best-effort via classified `modal` type or overlay + centered frame heuristic (PROPOSED).
- **Non-English destructive labels**: Configurable pattern list; v1 English baseline (PROPOSED).
- **Intentional multi-primary dashboards**: May produce findings — document as heuristic signal not hard failure (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Heuristic rule validators**

- **FR-001**: System MUST expose `runHeuristicRules(input)` accepting classification, typography, colors, layout, hierarchy, and heuristic rule config.
- **FR-002**: System MUST evaluate destructive actions for warning visual treatment (US-030 AC1; PROPOSED).
- **FR-003**: System MUST evaluate modal/dialog patterns for exit affordances (US-030 AC1; PROPOSED).
- **FR-004**: System MUST evaluate primary CTA density per section (US-030 AC1; PROPOSED).
- **FR-005**: System MUST evaluate icon-only control clusters for missing labels (US-030 AC1; PROPOSED).
- **FR-006**: System MUST evaluate destructive flows for cancel/secondary paths (US-030 AC1; PROPOSED).
- **FR-007**: System MUST evaluate empty list/table for missing empty-state patterns (US-030 AC1; PROPOSED).
- **FR-008**: System MUST evaluate affordance mismatch among same-type interactives (US-030 AC1; PROPOSED).
- **FR-009**: System MUST evaluate visual noise from competing emphasis elements (US-030 AC1; PROPOSED).
- **FR-010**: System MUST assign `category: 'UX Heuristics'` on every heuristic finding (US-030 AC2; BRD §9 category 12).
- **FR-011**: System MUST populate ADR-013 fields on each finding (ADR-013).
- **FR-012**: System MUST load config from `rule-sets/heuristics/v1.json` (A-07).

**Orchestrator**

- **FR-013**: System MUST extend `RuleFinding.category` with `'UX Heuristics'`.
- **FR-014**: System MUST register heuristics validator in `runRuleValidation()` when classification present (ADR-005).

**Worker**

- **FR-015**: System MUST pass extraction + classification via orchestrator (US-035).
- **FR-016**: System MUST merge heuristic findings into `ctx.ruleFindings`.

**Testing & Docs**

- **FR-017**: Unit tests with labeled fixtures per rule (GR-040).
- **FR-018**: Integration tests for orchestrator and worker (GR-041).
- **FR-019**: Update `rule-engine-integration.md` (GR-073).

**Boundaries**

- **FR-020**: System MUST NOT duplicate form, button, content, or navigation category-specific rules under UX Heuristics.
- **FR-021**: System MUST NOT implement design-token consistency — US-029.
- **FR-022**: System MUST NOT implement AI heuristic reasoning — US-031.

### Key Entities

- **HeuristicRuleConfig**: destructive patterns, warning color roles, maxPrimaryCtasPerSection, minIconOnlyClusterSize, maxEmphasisElementsPerContainer, empty-state patterns (PROPOSED).
- **HeuristicRuleInput**: `classification`, optional `typography`, `colors`, `layout`, `hierarchy`, `config?`.

### PROPOSED v1 Rule IDs

| Rule ID | Heuristic area |
|---------|----------------|
| `heuristics.error_prevention.destructive_unmarked` | Error prevention |
| `heuristics.error_prevention.no_cancel_path` | Error prevention |
| `heuristics.user_control.exit_affordance_missing` | User control |
| `heuristics.cognitive_load.multiple_primary_ctas` | Cognitive load |
| `heuristics.recognition.icon_only_cluster` | Recognition over recall |
| `heuristics.system_status.empty_state_missing` | Visibility of system status |
| `heuristics.consistency.affordance_mismatch` | Consistency & standards |
| `heuristics.aesthetic.visual_noise` | Aesthetic & minimalist design |

## Success Criteria

- **SC-001**: Destructive-unmarked fixture → `heuristics.error_prevention.destructive_unmarked` (US-030 AC1).
- **SC-002**: Each heuristic rule produces findings on violation fixtures (US-030 AC1).
- **SC-003**: 100% `category: 'UX Heuristics'` (US-030 AC2).
- **SC-004**: Orchestrator merge test passes (ADR-005).
- **SC-005**: Worker integration test passes (US-035).
- **SC-006**: ≥80% coverage on heuristics modules (GR-040).

## Confirmed Facts

- **CF-001**: US-016–US-018 **COMPLETE** — classification slices.
- **CF-002**: US-010–US-013 **COMPLETE** — hierarchy, typography, colors, layout.
- **CF-003**: BRD §9 category 12 = **UX Heuristics**.
- **CF-004**: BRD §7.7 — Heuristic Score aligns with this category.
- **CF-005**: US-035 **COMPLETE** — worker pipeline.
- **CF-006**: BRD §7.5 does **not** enumerate heuristic sub-rules — PROPOSED v1 baseline required.

## Dependencies

| Dependency | Status |
|------------|--------|
| US-016–US-018 | **COMPLETE** |
| US-035 | **COMPLETE** |
| US-019–US-028 | **COMPLETE** — boundary reference |
| US-029 | **Recommended before** — affordance vs token consistency boundary |

## Out Of Scope

- AI-driven heuristic analysis (US-031)
- Full Nielsen heuristic coverage (v1 baseline only)
- User testing or qualitative research workflows
- Localization of destructive pattern detection beyond config

## Requirement Traceability

| Requirement ID | Source |
| -------------- | ------ |
| FR-001–FR-012 | US-030 AC1–AC2; BRD §9, §7.7; PROPOSED v1 |
| FR-013–FR-022 | ADR-005; scope boundaries |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-024 | Sibling — form UX stays Forms |
| US-025 | Sibling — button states stay Buttons |
| US-027 | Sibling — emphasis delta stays Visual Hierarchy |
| US-028 | Sibling — per-control labels stay Content |
| US-029 | Sibling — token consistency stays Consistency |
| US-031 | Downstream — AI complements heuristic gaps |
