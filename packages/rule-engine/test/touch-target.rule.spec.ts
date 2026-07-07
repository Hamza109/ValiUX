import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import { loadAccessibilityConfig } from '../src/config/load-accessibility-config';
import { evaluateTouchTargets } from '../src/validators/accessibility/touch-target.rule';

function loadLayoutFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as LayoutDataset;
}

function loadClassificationFixture(name: string): ComponentClassificationDataset {
  return JSON.parse(
    readFileSync(join(__dirname, 'fixtures', name), 'utf-8'),
  ) as ComponentClassificationDataset;
}

describe('evaluateTouchTargets', () => {
  it('flags button and input_field below 44x44 minimum', () => {
    const config = loadAccessibilityConfig();
    if ('success' in config) {
      throw new Error('config load failed');
    }

    const layout = loadLayoutFixture('small-touch-target-layout.json');
    const classification = loadClassificationFixture('small-touch-target-classification.json');

    const findings = evaluateTouchTargets(
      classification.interactive.classifiedComponents,
      layout,
      config,
    );

    expect(findings).toHaveLength(2);
    expect(findings.every((f) => f.ruleId === 'accessibility.touch_target.below_minimum')).toBe(true);
    expect(findings.every((f) => f.category === 'Accessibility')).toBe(true);
    expect(findings.map((f) => f.componentRef.nodeId).sort()).toEqual(['70:110', '70:120']);
  });

  it('skips interactive nodes missing layout dimensions', () => {
    const config = loadAccessibilityConfig();
    if ('success' in config) {
      throw new Error('config load failed');
    }

    const classification = loadClassificationFixture('small-touch-target-classification.json');

    const findings = evaluateTouchTargets(
      classification.interactive.classifiedComponents,
      undefined,
      config,
    );

    expect(findings).toHaveLength(0);
  });

  it('ignores non-interactive component types', () => {
    const config = loadAccessibilityConfig();
    if ('success' in config) {
      throw new Error('config load failed');
    }

    const layout = loadLayoutFixture('small-touch-target-layout.json');

    const findings = evaluateTouchTargets(
      [
        {
          nodeId: '70:110',
          componentType: 'card',
          name: 'Card',
          parentNodeId: '70:100',
          classificationMethod: 'heuristic',
        },
      ],
      layout,
      config,
    );

    expect(findings).toHaveLength(0);
  });
});
