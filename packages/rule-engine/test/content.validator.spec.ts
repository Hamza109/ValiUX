import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';
import { loadContentConfig } from '../src/config/load-content-config';
import { runContentRules } from '../src/validators/content/content.validator';
import { evaluateLabelClarity } from '../src/validators/content/label-clarity.rule';
import { evaluateHeadingClarity } from '../src/validators/content/heading-clarity.rule';
import { evaluatePlaceholderClarity } from '../src/validators/content/placeholder-clarity.rule';

const contentDir = join(__dirname, 'fixtures', 'content');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(contentDir, name), 'utf-8')) as T;
}

describe('evaluateLabelClarity', () => {
  const config = loadContentConfig();
  if ('success' in config) {
    throw new Error('config load failed');
  }

  it('flags interactive elements without visible labels', () => {
    const classification = loadJson<ComponentClassificationDataset>(
      'missing-interactive-label-classification.json',
    );
    const hierarchy = loadJson<DesignHierarchy>('missing-interactive-label-hierarchy.json');
    const typography = loadJson<TypographyDataset>('missing-interactive-label-typography.json');
    const findings = evaluateLabelClarity(
      classification.interactive.classifiedComponents,
      hierarchy,
      typography,
      config,
    );

    expect(findings.some((f) => f.ruleId === 'content.clarity.label_missing')).toBe(true);
    expect(findings.every((f) => f.category === 'Content')).toBe(true);
  });

  it('flags overly terse button labels', () => {
    const classification = loadJson<ComponentClassificationDataset>('terse-button-label-classification.json');
    const hierarchy = loadJson<DesignHierarchy>('terse-button-label-hierarchy.json');
    const typography = loadJson<TypographyDataset>('terse-button-label-typography.json');
    const findings = evaluateLabelClarity(
      classification.interactive.classifiedComponents,
      hierarchy,
      typography,
      config,
    );

    expect(findings.some((f) => f.ruleId === 'content.clarity.label_too_short')).toBe(true);
  });

  it('uses distinct ruleIds from forms.label.missing (US-024 boundary)', () => {
    const classification = loadJson<ComponentClassificationDataset>(
      'missing-interactive-label-classification.json',
    );
    const findings = evaluateLabelClarity(
      classification.interactive.classifiedComponents,
      loadJson('missing-interactive-label-hierarchy.json'),
      loadJson('missing-interactive-label-typography.json'),
      config,
    );

    expect(findings.some((f) => f.ruleId === 'content.clarity.label_missing')).toBe(true);
    expect(findings.some((f) => f.ruleId === 'forms.label.missing')).toBe(false);
  });
});

describe('evaluateHeadingClarity', () => {
  const config = loadContentConfig();
  if ('success' in config) {
    throw new Error('config load failed');
  }

  it('flags empty heading text', () => {
    const typography = loadJson<TypographyDataset>('empty-heading-typography.json');
    const findings = evaluateHeadingClarity(typography, undefined, config);

    expect(findings.some((f) => f.ruleId === 'content.clarity.heading_empty')).toBe(true);
  });

  it('flags overlong heading text', () => {
    const typography = loadJson<TypographyDataset>('overlong-heading-typography.json');
    const findings = evaluateHeadingClarity(typography, undefined, config);

    expect(findings.some((f) => f.ruleId === 'content.clarity.heading_too_long')).toBe(true);
  });
});

describe('evaluatePlaceholderClarity', () => {
  const config = loadContentConfig();
  if ('success' in config) {
    throw new Error('config load failed');
  }

  it('flags placeholder-like copy', () => {
    const typography = loadJson<TypographyDataset>('placeholder-lorem-text-typography.json');
    const findings = evaluatePlaceholderClarity(typography, undefined, config);

    expect(findings.some((f) => f.ruleId === 'content.clarity.placeholder_like_text')).toBe(true);
  });

  it('flags unexpanded abbreviations in labels', () => {
    const typography = loadJson<TypographyDataset>('unexpanded-abbreviation-label-typography.json');
    const findings = evaluatePlaceholderClarity(typography, undefined, config);

    expect(findings.some((f) => f.ruleId === 'content.clarity.abbreviation_unexpanded')).toBe(true);
  });
});

describe('runContentRules', () => {
  it('returns empty findings when no typography entries and no interactive targets', () => {
    const result = runContentRules({});

    expect(result).toEqual({ success: true, findings: [], ruleSetVersion: 'content/v1' });
  });

  it('aggregates content clarity violations across rule families', () => {
    const missingLabel = runContentRules({
      classification: loadJson('missing-interactive-label-classification.json'),
      hierarchy: loadJson('missing-interactive-label-hierarchy.json'),
      typography: loadJson('missing-interactive-label-typography.json'),
    });
    const terseLabel = runContentRules({
      classification: loadJson('terse-button-label-classification.json'),
      hierarchy: loadJson('terse-button-label-hierarchy.json'),
      typography: loadJson('terse-button-label-typography.json'),
    });
    const emptyHeading = runContentRules({
      typography: loadJson('empty-heading-typography.json'),
    });
    const overlongHeading = runContentRules({
      typography: loadJson('overlong-heading-typography.json'),
    });
    const placeholder = runContentRules({
      typography: loadJson('placeholder-lorem-text-typography.json'),
    });
    const abbreviation = runContentRules({
      typography: loadJson('unexpanded-abbreviation-label-typography.json'),
    });

    expect(
      missingLabel.success &&
        missingLabel.findings.some((f) => f.ruleId === 'content.clarity.label_missing'),
    ).toBe(true);
    expect(
      terseLabel.success &&
        terseLabel.findings.some((f) => f.ruleId === 'content.clarity.label_too_short'),
    ).toBe(true);
    expect(
      emptyHeading.success &&
        emptyHeading.findings.some((f) => f.ruleId === 'content.clarity.heading_empty'),
    ).toBe(true);
    expect(
      overlongHeading.success &&
        overlongHeading.findings.some((f) => f.ruleId === 'content.clarity.heading_too_long'),
    ).toBe(true);
    expect(
      placeholder.success &&
        placeholder.findings.some((f) => f.ruleId === 'content.clarity.placeholder_like_text'),
    ).toBe(true);
    expect(
      abbreviation.success &&
        abbreviation.findings.some((f) => f.ruleId === 'content.clarity.abbreviation_unexpanded'),
    ).toBe(true);
  });
});
