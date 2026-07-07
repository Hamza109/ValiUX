import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import { loadAccessibilityConfig } from '../src/config/load-accessibility-config';
import { evaluateTextSize } from '../src/validators/accessibility/text-size.rule';

function loadTypographyFixture(name: string): TypographyDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as TypographyDataset;
}

describe('evaluateTextSize', () => {
  it('flags body text below minimum readable size', () => {
    const config = loadAccessibilityConfig();
    if ('success' in config) {
      throw new Error('config load failed');
    }

    const typography = loadTypographyFixture('small-body-text.json');
    const findings = evaluateTextSize(typography, config);

    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe('accessibility.text_size.below_minimum');
    expect(findings[0].category).toBe('Accessibility');
    expect(findings[0].componentRef.nodeId).toBe('80:110');
  });

  it('excludes heading roles from text size checks', () => {
    const config = loadAccessibilityConfig();
    if ('success' in config) {
      throw new Error('config load failed');
    }

    const typography = loadTypographyFixture('small-body-text.json');
    const findings = evaluateTextSize(typography, config);

    expect(findings.some((f) => f.componentRef.nodeId === '80:120')).toBe(false);
  });
});
