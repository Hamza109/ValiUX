# Feature Specification: Validate Content UX Rules

**Feature Branch**: `028-validate-content-ux-rules`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — [docs/product/validation-entry-workflow.md](../../docs/product/validation-entry-workflow.md)):

- Content rules evaluate text clarity from typography extraction and classified content-bearing components within the linked frame subtree.
- **Backlog clarification resolved (PROPOSED v1)**: BRD §7.6 lists content clarity for AI review; BRD §9 category 10 requires Content findings. The rule engine provides a **deterministic baseline** via `content.clarity.*` rule family defined in this spec.
- **US-028 vs US-019 boundary**: Typography rules own font system validation (hierarchy scale, consistency, minimum size, line height, font family usage) under `category: Typography`. Content rules own **text clarity** (missing labels, placeholder-like copy, empty headings, overly terse or verbose labels) under `category: Content` — distinct ruleIds and scoring categories.

**Input**: User description: "As a Product Manager, I want the system to validate content clarity in the design so that I can identify unclear labels, headings, and text content."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Detect Missing Labels on Interactive Elements (Priority: P1)

Given classified interactive components (buttons, input fields) and typography data, the system evaluates whether interactive elements have visible text labels and produces findings when labels are absent.

**Why this priority**: US-028 AC1; core content clarity — unlabeled controls harm comprehension (PROPOSED v1).

**Independent Test**: Provide fixture with classified `button` or `input_field` without associated text node; run content rules; verify finding with `ruleId` `content.clarity.label_missing` and `category: Content`.

**Acceptance Scenarios**:

1. **Given** classified interactive components without visible text label in typography dataset or child text nodes, **When** content clarity rules execute, **Then** findings are generated with `ruleId` `content.clarity.label_missing` (US-028 AC1; PROPOSED).
2. **Given** interactive component with visible text label meeting minimum length, **When** content rules execute, **Then** no label-missing finding is generated (PROPOSED — positive control).
3. **Given** icon-only button with `aria`-equivalent text not extractable from Figma, **When** content rules execute, **Then** label-missing finding is generated — best-effort deterministic check (PROPOSED).
4. **Given** US-024 flags `forms.label.missing` on input fields, **When** content rules run, **Then** form rules use `category: Forms`; content rules use `category: Content` with `content.clarity.*` — distinct categories (US-024 boundary; PROPOSED).

---

### User Story 2 — Detect Overly Terse Labels (Priority: P1)

Given typography entries for labels and button text, the system evaluates label length and produces findings when labels are too short to convey meaning.

**Why this priority**: US-028 AC1; unclear terse labels (PROPOSED v1).

**Independent Test**: Provide fixture with button text of single character; run content rules; verify finding with `ruleId` `content.clarity.label_too_short`.

**Acceptance Scenarios**:

1. **Given** label or button text below configured minimum character length (excluding whitespace), **When** content clarity rules execute, **Then** findings are generated with `ruleId` `content.clarity.label_too_short` (US-028 AC1; PROPOSED).
2. **Given** labels meeting minimum length, **When** content rules execute, **Then** no terse-label finding is generated (PROPOSED — positive control).

---

### User Story 3 — Detect Empty or Overly Long Headings (Priority: P1)

Given typography entries with heading roles, the system evaluates heading text content and produces findings when headings are empty or exceed configured maximum length.

**Why this priority**: US-028 AC1; heading clarity (PROPOSED v1).

**Independent Test**: Provide fixture with empty heading text node; run content rules; verify finding with `ruleId` `content.clarity.heading_empty`.

**Acceptance Scenarios**:

1. **Given** heading-role typography entry with empty or whitespace-only text, **When** content clarity rules execute, **Then** findings are generated with `ruleId` `content.clarity.heading_empty` (US-028 AC1; PROPOSED).
2. **Given** heading text exceeding configured maximum character count, **When** content rules execute, **Then** findings are generated with `ruleId` `content.clarity.heading_too_long` (US-028 AC1; PROPOSED).
3. **Given** heading with meaningful text within length bounds, **When** content rules execute, **Then** no heading clarity finding is generated (PROPOSED — positive control).

---

### User Story 4 — Detect Placeholder-Like Copy (Priority: P1)

Given typography entries across the frame subtree, the system evaluates text against placeholder patterns and produces findings when production UI contains placeholder-like strings.

**Why this priority**: US-028 AC1; placeholder copy shipped to users is a common design debt signal (PROPOSED v1).

**Independent Test**: Provide fixture with text "Lorem ipsum" or generic "Label" / "Title" strings; run content rules; verify finding with `ruleId` `content.clarity.placeholder_like_text`.

**Acceptance Scenarios**:

1. **Given** text matching configured placeholder patterns (lorem ipsum, generic "Label", "Title", "Button", "Text here"), **When** content clarity rules execute, **Then** findings are generated with `ruleId` `content.clarity.placeholder_like_text` (US-028 AC1; PROPOSED).
2. **Given** meaningful non-placeholder copy, **When** content rules execute, **Then** no placeholder finding is generated (PROPOSED — positive control).

---

### User Story 5 — Detect Unexpanded Abbreviations in Labels (Priority: P2)

Given typography entries for labels and headings, the system evaluates all-caps or abbreviated strings against a configured denylist and produces findings when unexplained abbreviations appear in user-facing labels.

**Why this priority**: US-028 AC1; content comprehension (PROPOSED v1 — heuristic).

**Independent Test**: Provide fixture with label text matching abbreviation pattern (e.g., "Mgr", "Qty"); run content rules; verify finding with `ruleId` `content.clarity.abbreviation_unexpanded`.

**Acceptance Scenarios**:

1. **Given** label text matching configured abbreviation heuristic without expanded form nearby, **When** content clarity rules execute, **Then** findings are generated with `ruleId` `content.clarity.abbreviation_unexpanded` (US-028 AC1; PROPOSED).
2. **Given** common allowed abbreviations from config allowlist (e.g., "API", "URL"), **When** content rules execute, **Then** no abbreviation finding is generated (PROPOSED — positive control).

---

### User Story 6 — Categorize Findings Under Content (Priority: P1)

Every content rule violation produces a normalized finding categorized under Content per BRD §9 category 10.

**Why this priority**: US-028 AC2.

**Independent Test**: Trigger any content violation; verify `category: Content`.

**Acceptance Scenarios**:

1. **Given** a content rule violation, **When** a finding is created, **Then** it is categorized under `Content` (US-028 AC2; BRD §9 category 10).
2. **Given** all content findings, **When** inspected, **Then** `category` is always `'Content'` (US-028 AC2).

---

### User Story 7 — Consume Extraction and Classification Datasets (Priority: P1)

Content rules operate on typography, hierarchy, and classification (interactive + content slices) — without re-implementing extraction.

**Independent Test**: Pass typography + classification to `runContentRules()`; verify finding nodeIds in source datasets.

**Acceptance Scenarios**:

1. **Given** `TypographyDataset` with text content and roles, **When** content rules run, **Then** text evaluated from typography entries (US-011).
2. **Given** classified `button`, `input_field` from interactive slice, **When** label rules run, **Then** interactive components targeted (US-016).
3. **Given** classified content components (`list`, `table`, `badge`, `chip`, `alert`) from content slice, **When** content rules run, **Then** text within content-classified subtrees MAY be evaluated for placeholder patterns (US-018; PROPOSED).
4. **Given** `DesignHierarchy`, **When** label association rules run, **Then** parent-child text proximity used for label detection (US-010; PROPOSED).

---

### User Story 8 — Register Content Validator in Orchestrator (Priority: P1)

Register Content category validator in `runRuleValidation()` (ADR-005).

**Acceptance Scenarios**:

1. **Given** typography dataset, **When** `runRuleValidation()` executes, **Then** it delegates to `runContentRules()` and merges content findings (ADR-005).
2. **Given** empty typography entries, **When** rules run, **Then** zero findings — not an error (PROPOSED).

---

### User Story 9 — Wire Worker Integration (Priority: P1)

Worker passes extraction and classification to content rules via orchestrator (US-035).

**Acceptance Scenarios**:

1. **Given** `ctx.extraction.typography`, `ctx.extraction.hierarchy`, and `ctx.classification`, **When** `RuleValidationStage` runs, **Then** content rules receive required inputs.

---

### User Story 10 — Versioned Content Rule Configuration (Priority: P2)

Thresholds from `rule-sets/content/v1.json` (A-07).

**Acceptance Scenarios**:

1. **Given** config with `minLabelLength`, `maxHeadingLength`, `placeholderPatterns`, `abbreviationAllowlist`, **When** rules execute, **Then** thresholds read from config (A-07; PROPOSED).

---

### Edge Cases

- **Non-Latin scripts**: Character count uses grapheme-aware length when available; fallback to string length (PROPOSED).
- **Design system component names**: Excluded when text matches component definition name only — not user-facing copy (PROPOSED).
- **Hidden/off-canvas text**: Skipped when layout indicates zero visibility (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Content rule validators**

- **FR-001**: System MUST expose `runContentRules(input)` accepting typography, hierarchy, optional classification, and content rule config.
- **FR-002**: System MUST evaluate interactive elements for missing visible labels (US-028 AC1; PROPOSED).
- **FR-003**: System MUST evaluate label text for minimum length (US-028 AC1; PROPOSED).
- **FR-004**: System MUST evaluate heading text for empty and excessive length (US-028 AC1; PROPOSED).
- **FR-005**: System MUST evaluate text against placeholder patterns (US-028 AC1; PROPOSED).
- **FR-006**: System MUST evaluate abbreviations in labels against heuristic and allowlist (US-028 AC1; PROPOSED).
- **FR-007**: System MUST assign `category: 'Content'` on every content finding (US-028 AC2; BRD §9 category 10).
- **FR-008**: System MUST populate ADR-013 fields on each finding (ADR-013).
- **FR-009**: System MUST load config from `rule-sets/content/v1.json` (A-07).

**Orchestrator**

- **FR-010**: System MUST extend `RuleFinding.category` with `'Content'`.
- **FR-011**: System MUST register content validator in `runRuleValidation()` when typography present (ADR-005).
- **FR-012**: System MUST succeed with zero findings when no evaluable text (PROPOSED).

**Worker**

- **FR-013**: System MUST pass extraction + classification via orchestrator (US-035).
- **FR-014**: System MUST merge content findings into `ctx.ruleFindings`.

**Testing & Docs**

- **FR-015**: Unit tests with labeled fixtures per rule (GR-040).
- **FR-016**: Integration tests for orchestrator and worker (GR-041).
- **FR-017**: Update `rule-engine-integration.md` (GR-073).

**Boundaries**

- **FR-018**: System MUST NOT duplicate typography system rules under Content without distinct `content.clarity.*` ruleIds.
- **FR-019**: System MUST NOT duplicate form label rules semantics — Forms uses `forms.*`; Content uses `content.clarity.*`.
- **FR-020**: System MUST NOT implement navigation or visual hierarchy rules — US-026, US-027.

### Key Entities

- **ContentRuleConfig**: `minLabelLength`, `maxHeadingLength`, `placeholderPatterns`, `abbreviationAllowlist`, `headingRoles` (PROPOSED).
- **ContentRuleInput**: `typography`, `hierarchy`, `classification?`, `layout?`, `config?`.

### PROPOSED v1 Rule IDs

| Rule ID | Area |
|---------|------|
| `content.clarity.label_missing` | Label clarity |
| `content.clarity.label_too_short` | Label clarity |
| `content.clarity.heading_empty` | Heading clarity |
| `content.clarity.heading_too_long` | Heading clarity |
| `content.clarity.placeholder_like_text` | Placeholder copy |
| `content.clarity.abbreviation_unexpanded` | Abbreviation clarity |

## Success Criteria

- **SC-001**: Missing label fixture → `content.clarity.label_missing` finding (US-028 AC1).
- **SC-002**: Each clarity rule produces findings on violation fixtures (US-028 AC1).
- **SC-003**: 100% `category: 'Content'` (US-028 AC2).
- **SC-004**: Orchestrator merge test passes (ADR-005).
- **SC-005**: Worker integration test passes (US-035).
- **SC-006**: ≥80% coverage on content modules (GR-040).

## Confirmed Facts

- **CF-001**: US-011 **COMPLETE** — `TypographyDataset` with text content.
- **CF-002**: US-016 **COMPLETE** — interactive classification for label association.
- **CF-003**: US-018 **COMPLETE** — content slice classification (`list`, `table`, `badge`, etc.).
- **CF-004**: US-010 **COMPLETE** — `DesignHierarchy` for label proximity.
- **CF-005**: BRD §9 category 10 = **Content**.
- **CF-006**: BRD §7.6 covers content clarity in AI — rule engine provides deterministic baseline (PROPOSED).
- **CF-007**: US-035 **COMPLETE** — worker pipeline.

## Dependencies

| Dependency | Status |
|------------|--------|
| US-011 | **COMPLETE** |
| US-016–US-018 | **COMPLETE** |
| US-035 | **COMPLETE** |
| US-019 | **COMPLETE** — typography boundary reference |
| US-024 | **COMPLETE** — forms label boundary reference |

## Out Of Scope

- AI-driven content quality analysis (US-031/US-032)
- Grammar, tone, or localization review
- Navigation rules (US-026)
- Visual hierarchy rules (US-027)

## Requirement Traceability

| Requirement ID | Source |
| -------------- | ------ |
| FR-001–FR-009 | US-028 AC1–AC2; BRD §9; PROPOSED v1 |
| FR-010–FR-020 | ADR-005; scope boundaries |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-019 | Sibling — Typography font system boundary |
| US-024 | Sibling — Forms label boundary |
| US-026 | Sibling — Navigation category |
| US-027 | Sibling — Visual Hierarchy category |
