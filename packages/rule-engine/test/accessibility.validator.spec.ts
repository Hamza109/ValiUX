import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ColorDataset, LayoutDataset, TypographyDataset } from '@ux-validator/design-extractor';
import { runAccessibilityRules } from '../src/validators/accessibility/accessibility.validator';

function loadColorFixture(name: string): ColorDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as ColorDataset;
}

function loadTypographyFixture(name: string): TypographyDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as TypographyDataset;
}

function loadLayoutFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as LayoutDataset;
}

function loadClassificationFixture(name: string): ComponentClassificationDataset {
  return JSON.parse(
    readFileSync(join(__dirname, 'fixtures', name), 'utf-8'),
  ) as ComponentClassificationDataset;
}

describe('runAccessibilityRules', () => {
  it('returns success with empty findings for empty datasets', () => {
    const result = runAccessibilityRules({ colors: loadColorFixture('empty-accessibility-colors.json') });

    expect(result).toEqual({
      success: true,
      findings: [],
      ruleSetVersion: 'accessibility/v1',
    });
  });

  it('aggregates contrast, touch target, and text size violations', () => {
    const result = runAccessibilityRules({
      colors: loadColorFixture('low-contrast-accessibility.json'),
      typography: loadTypographyFixture('small-body-text.json'),
      layout: loadLayoutFixture('small-touch-target-layout.json'),
      classification: loadClassificationFixture('small-touch-target-classification.json'),
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.some((f) => f.ruleId === 'accessibility.contrast.below_wcag_aa')).toBe(true);
    expect(result.findings.some((f) => f.ruleId === 'accessibility.touch_target.below_minimum')).toBe(
      true,
    );
    expect(result.findings.some((f) => f.ruleId === 'accessibility.text_size.below_minimum')).toBe(
      true,
    );
    expect(result.findings.every((f) => f.category === 'Accessibility')).toBe(true);
  });
});
