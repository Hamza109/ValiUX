import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ColorDataset } from '@ux-validator/design-extractor';
import { loadAccessibilityConfig } from '../src/config/load-accessibility-config';
import { evaluateAccessibilityContrast } from '../src/validators/accessibility/contrast.rule';
import { runColorRules } from '../src/validators/color/color.validator';
import { runRuleValidation } from '../src/orchestrator/run-rule-validation';

function loadColorFixture(name: string): ColorDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as ColorDataset;
}

describe('evaluateAccessibilityContrast', () => {
  it('emits accessibility.contrast.below_wcag_aa for low contrast pair', () => {
    const config = loadAccessibilityConfig();
    if ('success' in config) {
      throw new Error('config load failed');
    }

    const findings = evaluateAccessibilityContrast(
      loadColorFixture('low-contrast-accessibility.json').contrastPairs,
      config,
    );

    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe('accessibility.contrast.below_wcag_aa');
    expect(findings[0].category).toBe('Accessibility');
    expect(findings[0].componentRef.nodeId).toBe('30:110');
  });

  it('returns no findings when contrast meets WCAG AA', () => {
    const config = loadAccessibilityConfig();
    if ('success' in config) {
      throw new Error('config load failed');
    }

    const findings = evaluateAccessibilityContrast(
      [
        {
          pairId: 'pass',
          textNodeId: '1:1',
          foregroundNodeId: '1:1',
          backgroundNodeId: '1:0',
          foregroundColor: { hex: '#000000', rgba: { r: 0, g: 0, b: 0, a: 1 }, opacity: 1 },
          backgroundColor: { hex: '#FFFFFF', rgba: { r: 255, g: 255, b: 255, a: 1 }, opacity: 1 },
          pairType: 'text-on-background',
        },
      ],
      config,
    );

    expect(findings).toHaveLength(0);
  });
});

describe('dual contrast emission with US-020', () => {
  it('returns both Colors and Accessibility findings for the same contrast pair', () => {
    const colors = loadColorFixture('low-contrast-accessibility.json');

    const colorResult = runColorRules({ colors });
    const orchestratorResult = runRuleValidation({ jobId: 'job-dual', colors });

    expect(colorResult.success).toBe(true);
    expect(orchestratorResult.success).toBe(true);

    if (!colorResult.success || !orchestratorResult.success) {
      return;
    }

    expect(colorResult.findings.some((f) => f.ruleId === 'color.contrast.below_wcag_aa')).toBe(true);
    expect(
      orchestratorResult.findings.some((f) => f.ruleId === 'accessibility.contrast.below_wcag_aa'),
    ).toBe(true);
    expect(
      orchestratorResult.findings.some((f) => f.ruleId === 'color.contrast.below_wcag_aa'),
    ).toBe(true);
  });
});
