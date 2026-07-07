# Implementation Plan: Validate Content UX Rules

**Branch**: `028-validate-content-ux-rules` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/content-ux-rules/spec.md`

**Prerequisites**: US-011 **COMPLETE**; US-016–US-018 **COMPLETE**; US-035 **COMPLETE**; US-019 **COMPLETE**; US-024 **COMPLETE**

## Summary

Extend `@ux-validator/rule-engine` with **content clarity validators** providing deterministic baseline for BRD §9 category 10. BRD §7.6 covers content clarity in AI review — v1 defines `content.clarity.*` family. Deliver `runContentRules(input)`, extend category union with `'Content'`, register in orchestrator (ADR-005), config at `rule-sets/content/v1.json`.

**US-028 vs US-019 boundary:**

| Concern | Category | Rule prefix |
|---------|----------|-------------|
| Font system (scale, consistency, readability) | Typography | `typography.*` |
| Text clarity (labels, headings, placeholders) | Content | `content.clarity.*` |

**US-028 vs US-024 boundary:**

| Concern | Category | Rule prefix |
|---------|----------|-------------|
| Form UX patterns (placeholder-as-label, required, errors) | Forms | `forms.*` |
| General content clarity (missing labels, placeholder copy) | Content | `content.clarity.*` |

---

## Technical Context

**Dependencies**: `@ux-validator/design-extractor` (typography, hierarchy, layout), `@ux-validator/component-classifier` (interactive + content slices)

**Scale/Scope**: ~18–24 new source files

**Classification targets**: `button`, `input_field` (interactive); optional `list`, `table`, `alert` (content slice) for placeholder scan

---

## Project Structure (PROPOSED)

```text
packages/rule-engine/src/
├── types/content-rule.types.ts
├── rule-sets/content/v1.json
├── config/load-content-config.ts
├── utils/
│   ├── label-associate.ts     # match text nodes to interactive components
│   └── placeholder-match.ts   # pattern matching for placeholder copy
├── validators/content/
│   ├── content.validator.ts
│   ├── label-clarity.rule.ts
│   ├── heading-clarity.rule.ts
│   └── placeholder-clarity.rule.ts
```

---

## Content Validators

| Rule ID | Input |
|---------|-------|
| `content.clarity.label_missing` | classification interactive + typography/hierarchy |
| `content.clarity.label_too_short` | typography on label/button text |
| `content.clarity.heading_empty` | typography heading roles |
| `content.clarity.heading_too_long` | typography heading roles |
| `content.clarity.placeholder_like_text` | all typography entries |
| `content.clarity.abbreviation_unexpanded` | label/heading typography |

---

## Config (PROPOSED v1)

```json
{
  "version": "1",
  "minLabelLength": 2,
  "maxHeadingLength": 120,
  "placeholderPatterns": ["lorem ipsum", "^Label$", "^Title$", "^Button$", "text here"],
  "abbreviationAllowlist": ["API", "URL", "ID", "OK"],
  "headingRoles": ["heading", "title"]
}
```

---

## Testing Strategy

Fixtures from `packages/component-classifier/test/fixtures/labeled/content-recall.manifest.json`; new labeled manifests under `packages/rule-engine/test/fixtures/labeled/content-*.manifest.json`.

```bash
npm run test -w @ux-validator/rule-engine -- --testPathPattern=content
npm run test -w @ux-validator/worker -- --testPathPattern=rule-validation
```

---

## Risks

| Risk | Mitigation |
|------|------------|
| Overlap with US-024 form label rules | Distinct ruleIds; Forms targets form UX; Content targets general clarity |
| Icon-only buttons false positives | Document as expected deterministic limitation; AI complements in US-031 |
| Placeholder pattern false positives on legitimate short labels | Configurable patterns; case-insensitive exact match for generic terms |

**Recommended implementation order**: US-028 third (after US-026, US-027).
