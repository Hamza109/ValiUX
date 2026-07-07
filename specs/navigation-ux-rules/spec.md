# Feature Specification: Validate Navigation UX Rules

**Feature Branch**: `026-validate-navigation-ux-rules`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- Navigation rules evaluate classified navigation components (`nav_bar`, `menu`, `tab`) within the linked frame subtree.
- **US-023 vs US-026 touch target boundary**: Accessibility rules flag undersized interactive elements under `category: Accessibility` with `accessibility.touch_target.*`; navigation rules evaluate nav-specific touch targets under `category: Navigation` with `navigation.touch_target.*` — distinct ruleIds and scoring categories. Findings MAY coexist when the same nav item violates both thresholds.
- **Active state detection (PROPOSED)**: Compare variant properties, fill/stroke differences, and typography weight among sibling nav items within the same `nav_bar`, `menu`, or `tab` container.

**Input**: User description: "As a UX Designer, I want the system to validate navigation design patterns so that I can ensure navigation is consistent, accessible, and well-structured."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Detect Navigation Consistency Violations (Priority: P1)

Given classified navigation components (`nav_bar`, `menu`, `tab`) with layout and typography context, the system evaluates style and spacing consistency across sibling nav items and produces findings when nav items are visually inconsistent.

**Why this priority**: US-026 AC1; BRD §7.5 Navigation — navigation consistency.

**Independent Test**: Provide fixture with `nav_bar` containing nav items with mixed font sizes or spacing; run navigation rules; verify finding with `ruleId` matching `navigation.consistency.*` and `category: Navigation`.

**Acceptance Scenarios**:

1. **Given** sibling nav items within a classified `nav_bar` with inconsistent typography (font size or weight), **When** navigation consistency rules execute, **Then** findings are generated with `ruleId` `navigation.consistency.style_mismatch` (US-026 AC1; BRD §7.5; PROPOSED).
2. **Given** sibling nav items with spacing exceeding configured tolerance, **When** consistency rules execute, **Then** findings are generated with `ruleId` `navigation.consistency.spacing_mismatch` (US-026 AC1; BRD §7.5; PROPOSED).
3. **Given** nav items with consistent style and spacing, **When** consistency rules execute, **Then** no consistency finding is generated (PROPOSED — positive control).
4. **Given** a single nav item in a container, **When** consistency rules execute, **Then** zero consistency findings — insufficient siblings (PROPOSED).

---

### User Story 2 — Detect Missing or Ambiguous Active States (Priority: P1)

Given classified navigation components with variant or visual metadata, the system evaluates whether the active/current nav item is visually distinguishable and produces findings when active states are missing or ambiguous.

**Why this priority**: US-026 AC1; BRD §7.5 Navigation — active states.

**Independent Test**: Provide fixture with `tab` group where no tab has active-state styling; run navigation rules; verify finding with `ruleId` `navigation.active_state.missing`.

**Acceptance Scenarios**:

1. **Given** a classified `nav_bar`, `menu`, or `tab` with multiple items and no item exhibiting active-state visual distinction, **When** active-state rules execute, **Then** findings are generated with `ruleId` `navigation.active_state.missing` (US-026 AC1; BRD §7.5; PROPOSED).
2. **Given** multiple nav items each exhibiting active-state styling simultaneously, **When** active-state rules execute, **Then** findings are generated with `ruleId` `navigation.active_state.ambiguous` (US-026 AC1; BRD §7.5; PROPOSED).
3. **Given** exactly one nav item with active-state distinction among siblings, **When** active-state rules execute, **Then** no active-state finding is generated (PROPOSED — positive control).

---

### User Story 3 — Detect Navigation Touch Target Violations (Priority: P1)

Given classified navigation components joined with layout dimensions, the system evaluates minimum touch target size for nav items and produces findings when targets fall below configured thresholds.

**Why this priority**: US-026 AC1; BRD §7.5 Navigation — touch target size.

**Independent Test**: Provide fixture with `menu` items whose layout bounds are below 44×44px; run navigation rules; verify finding with `ruleId` `navigation.touch_target.below_minimum` and `category: Navigation`.

**Acceptance Scenarios**:

1. **Given** classified nav items (`nav_bar`, `menu`, `tab`) with layout dimensions below configured minimum touch target, **When** navigation touch target rules execute, **Then** findings are generated with `category: Navigation` (US-026 AC1; BRD §7.5; PROPOSED).
2. **Given** nav items meeting minimum touch target dimensions, **When** touch target rules execute, **Then** no navigation touch target finding is generated (PROPOSED — positive control).
3. **Given** the same undersized nav item evaluated by US-023 accessibility rules, **When** both validators run, **Then** US-023 MAY emit `accessibility.touch_target.below_minimum` and US-026 emits `navigation.touch_target.below_minimum` — distinct categories and ruleIds (US-023 vs US-026 boundary).
4. **Given** nav item without layout entry, **When** touch target rules execute, **Then** node skipped — best-effort (PROPOSED).

---

### User Story 4 — Detect Menu Hierarchy Violations (Priority: P1)

Given classified navigation components and design hierarchy, the system evaluates menu nesting depth and structural organization and produces findings when hierarchy exceeds thresholds or lacks expected parent structure.

**Why this priority**: US-026 AC1; BRD §7.5 Navigation — menu hierarchy.

**Independent Test**: Provide fixture with deeply nested `menu` items exceeding configured max depth; run navigation rules; verify finding with `ruleId` `navigation.hierarchy.too_deep`.

**Acceptance Scenarios**:

1. **Given** classified `menu` structures with nesting depth exceeding configured maximum, **When** hierarchy rules execute, **Then** findings are generated with `ruleId` `navigation.hierarchy.too_deep` (US-026 AC1; BRD §7.5; PROPOSED).
2. **Given** nav items that appear detached from a parent `nav_bar` or `menu` container per hierarchy traversal, **When** hierarchy rules execute, **Then** findings are generated with `ruleId` `navigation.hierarchy.missing_parent` (US-026 AC1; BRD §7.5; PROPOSED).
3. **Given** flat nav structure within configured depth, **When** hierarchy rules execute, **Then** no hierarchy finding is generated (PROPOSED — positive control).

---

### User Story 5 — Categorize Findings Under Navigation (Priority: P1)

Every navigation rule violation produces a normalized finding categorized under Navigation per BRD §9 category 8.

**Why this priority**: US-026 AC2.

**Independent Test**: Trigger any navigation violation; verify `category: Navigation`.

**Acceptance Scenarios**:

1. **Given** a navigation rule violation, **When** a finding is created, **Then** it is categorized under `Navigation` (US-026 AC2; BRD §9 category 8).
2. **Given** all navigation rule findings, **When** inspected, **Then** `category` is always `'Navigation'` (US-026 AC2).

---

### User Story 6 — Consume Classification and Extraction Datasets (Priority: P1)

Navigation rules operate on classified `nav_bar`, `menu`, and `tab` components joined with layout, hierarchy, and optional typography — without re-implementing classification or extraction.

**Independent Test**: Pass classification + layout + hierarchy to `runNavigationRules()`; verify finding nodeIds in source datasets.

**Acceptance Scenarios**:

1. **Given** `ComponentClassificationResult` with navigation slice (`nav_bar`, `menu`, `tab`), **When** navigation rules run, **Then** only navigation-classified nodes are evaluated (US-017).
2. **Given** `LayoutDataset` entries joined by nodeId, **When** touch target and spacing rules run, **Then** dimensions sourced from layout — not re-extracted (US-013).
3. **Given** `DesignHierarchy`, **When** hierarchy rules run, **Then** parent-child relationships sourced from hierarchy (US-010).

---

### User Story 7 — Register Navigation Validator in Orchestrator (Priority: P1)

Register Navigation category validator in `runRuleValidation()` (ADR-005).

**Acceptance Scenarios**:

1. **Given** classification + layout datasets, **When** `runRuleValidation()` executes, **Then** it delegates to `runNavigationRules()` and merges navigation findings (ADR-005).
2. **Given** zero classified navigation components, **When** rules run, **Then** zero findings — not an error (PROPOSED).

---

### User Story 8 — Wire Worker Integration (Priority: P1)

Worker passes classification and extraction datasets to navigation rules via orchestrator (US-035).

**Acceptance Scenarios**:

1. **Given** `ctx.classification` and `ctx.extraction` (layout, hierarchy, typography), **When** `RuleValidationStage` runs, **Then** navigation rules receive required inputs.

---

### User Story 9 — Versioned Navigation Rule Configuration (Priority: P2)

Thresholds from `rule-sets/navigation/v1.json` (A-07).

**Acceptance Scenarios**:

1. **Given** config with `minTouchTargetPx`, `maxMenuDepth`, `spacingTolerancePx`, `activeStateVariantNames`, **When** rules execute, **Then** thresholds read from config (A-07; PROPOSED).

---

### Edge Cases

- **Icon-only nav items**: Touch target evaluated on layout bounds; consistency uses typography when text absent (PROPOSED).
- **Tabs without variant metadata**: Active state uses fill/stroke/weight heuristics among siblings (PROPOSED).
- **Breadcrumb patterns**: Out of scope unless classified as `nav_bar` or `menu` (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Navigation rule validators**

- **FR-001**: System MUST expose `runNavigationRules(input)` accepting classification, layout, hierarchy, optional typography, and navigation rule config.
- **FR-002**: System MUST evaluate navigation style consistency across sibling nav items (US-026 AC1; BRD §7.5).
- **FR-003**: System MUST evaluate spacing consistency among sibling nav items (US-026 AC1; BRD §7.5; PROPOSED).
- **FR-004**: System MUST evaluate active-state presence and uniqueness among nav items (US-026 AC1; BRD §7.5; PROPOSED).
- **FR-005**: System MUST evaluate nav item touch targets against configured minimum (US-026 AC1; BRD §7.5; PROPOSED).
- **FR-006**: System MUST evaluate menu nesting depth and parent structure (US-026 AC1; BRD §7.5; PROPOSED).
- **FR-007**: System MUST assign `category: 'Navigation'` on every navigation finding (US-026 AC2; BRD §9 category 8).
- **FR-008**: System MUST populate ADR-013 fields on each finding (ADR-013).
- **FR-009**: System MUST load config from `rule-sets/navigation/v1.json` (A-07).

**Orchestrator**

- **FR-010**: System MUST extend `RuleFinding.category` with `'Navigation'`.
- **FR-011**: System MUST register navigation validator in `runRuleValidation()` when classification present (ADR-005).
- **FR-012**: System MUST succeed with zero findings when no classified navigation components (PROPOSED).

**Worker**

- **FR-013**: System MUST pass classification + extraction via orchestrator (US-035).
- **FR-014**: System MUST merge navigation findings into `ctx.ruleFindings`.

**Testing & Docs**

- **FR-015**: Unit tests with labeled fixtures per rule (GR-040).
- **FR-016**: Integration tests for orchestrator and worker (GR-041).
- **FR-017**: Update `rule-engine-integration.md` (GR-073).

**Boundaries**

- **FR-018**: System MUST NOT duplicate accessibility touch target semantics under Navigation without distinct `navigation.touch_target.*` ruleIds.
- **FR-019**: System MUST NOT implement visual hierarchy rules — US-027.
- **FR-020**: System MUST NOT implement content clarity rules — US-028.

### Key Entities

- **NavigationRuleConfig**: `minTouchTargetPx`, `maxMenuDepth`, `spacingTolerancePx`, `styleTolerancePx`, `activeStateVariantNames` (PROPOSED).
- **NavigationRuleInput**: `classification`, `layout`, `hierarchy`, `typography?`, `config?`.

### PROPOSED v1 Rule IDs

| Rule ID | Area |
|---------|------|
| `navigation.consistency.style_mismatch` | Navigation consistency |
| `navigation.consistency.spacing_mismatch` | Navigation consistency |
| `navigation.active_state.missing` | Active states |
| `navigation.active_state.ambiguous` | Active states |
| `navigation.touch_target.below_minimum` | Touch target size |
| `navigation.hierarchy.too_deep` | Menu hierarchy |
| `navigation.hierarchy.missing_parent` | Menu hierarchy |

## Success Criteria

- **SC-001**: Consistency violation fixture → `navigation.consistency.*` finding (US-026 AC1).
- **SC-002**: Active state, touch target, and hierarchy rules produce findings on violation fixtures (US-026 AC1).
- **SC-003**: 100% `category: 'Navigation'` (US-026 AC2).
- **SC-004**: Orchestrator merge test passes (ADR-005).
- **SC-005**: Worker integration test passes (US-035).
- **SC-006**: ≥80% coverage on navigation modules (GR-040).

## Confirmed Facts

- **CF-001**: US-017 **COMPLETE** — `nav_bar`, `menu`, `tab` classification.
- **CF-002**: US-013 **COMPLETE** — `LayoutDataset` for dimensions and spacing.
- **CF-003**: US-010 **COMPLETE** — `DesignHierarchy` for menu structure.
- **CF-004**: BRD §7.5 Navigation: consistency, active states, touch target size, menu hierarchy.
- **CF-005**: BRD §9 category 8 = **Navigation**.
- **CF-006**: US-035 **COMPLETE** — worker passes classification + extraction to `runRuleValidation()`.

## Dependencies

| Dependency | Status |
|------------|--------|
| US-017 | **COMPLETE** |
| US-013 | **COMPLETE** |
| US-010 | **COMPLETE** |
| US-035 | **COMPLETE** |
| US-023 | **COMPLETE** — touch target boundary reference |

## Out Of Scope

- Visual hierarchy rules (US-027)
- Content clarity rules (US-028)
- Breadcrumb-specific heuristics unless classified as navigation types

## Requirement Traceability

| Requirement ID | Source |
| -------------- | ------ |
| FR-001–FR-009 | US-026 AC1–AC2; BRD §7.5, §9 |
| FR-010–FR-020 | ADR-005; scope boundaries |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-017 | Upstream navigation classification |
| US-023 | Sibling — Accessibility touch target boundary |
| US-027 | Sibling — Visual Hierarchy category |
| US-028 | Sibling — Content category |
