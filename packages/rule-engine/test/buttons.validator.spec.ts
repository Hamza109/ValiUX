import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ColorDataset, LayoutDataset, VariablesComponentsDataset } from '@ux-validator/design-extractor';
import { runButtonRules } from '../src/validators/buttons/buttons.validator';

const buttonsDir = join(__dirname, 'fixtures', 'buttons');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(buttonsDir, name), 'utf-8')) as T;
}

describe('runButtonRules', () => {
  it('returns empty findings when no buttons are classified', () => {
    const result = runButtonRules({
      classification: {
        interactive: {
          fileId: 'f',
          rootNodeId: '1:1',
          hierarchyRootNodeId: '1:1',
          classifiedComponents: [],
          formGroupings: [],
          classifiedAt: '2026-07-06T00:00:00.000Z',
        },
        navigation: {
          fileId: 'f',
          rootNodeId: '1:1',
          hierarchyRootNodeId: '1:1',
          classifiedComponents: [],
          classifiedAt: '2026-07-06T00:00:00.000Z',
        },
        content: {
          fileId: 'f',
          rootNodeId: '1:1',
          hierarchyRootNodeId: '1:1',
          classifiedComponents: [],
          classifiedAt: '2026-07-06T00:00:00.000Z',
        },
      },
    });

    expect(result).toEqual({ success: true, findings: [], ruleSetVersion: 'buttons/v1' });
  });

  it('aggregates all five button violation types', () => {
    const size = runButtonRules({
      classification: loadJson('small-button-classification.json'),
      layout: loadJson('small-button-layout.json'),
    });
    const visibility = runButtonRules({
      classification: loadJson('low-visibility-classification.json'),
      colors: loadJson('low-visibility-colors.json'),
    });
    const radius = runButtonRules({
      classification: loadJson('inconsistent-radius-classification.json'),
      layout: loadJson('inconsistent-radius-layout.json'),
    });
    const disabled = runButtonRules({
      classification: loadJson('missing-disabled-classification.json'),
      variablesComponents: loadJson('missing-disabled-components.json'),
    });
    const hover = runButtonRules({
      classification: loadJson('missing-hover-classification.json'),
      variablesComponents: loadJson('missing-hover-components.json'),
    });

    expect(size.success && size.findings.some((f) => f.ruleId === 'buttons.size.below_minimum')).toBe(
      true,
    );
    expect(
      visibility.success && visibility.findings.some((f) => f.ruleId === 'buttons.cta.low_visibility'),
    ).toBe(true);
    expect(
      radius.success && radius.findings.some((f) => f.ruleId === 'buttons.radius.inconsistent'),
    ).toBe(true);
    expect(
      disabled.success && disabled.findings.some((f) => f.ruleId === 'buttons.state.disabled_missing'),
    ).toBe(true);
    expect(
      hover.success && hover.findings.some((f) => f.ruleId === 'buttons.state.hover_missing'),
    ).toBe(true);

    const allFindings = [
      ...(size.success ? size.findings : []),
      ...(visibility.success ? visibility.findings : []),
      ...(radius.success ? radius.findings : []),
      ...(disabled.success ? disabled.findings : []),
      ...(hover.success ? hover.findings : []),
    ];

    expect(allFindings.every((finding) => finding.category === 'Buttons')).toBe(true);
  });
});

describe('buttons.size.below_minimum', () => {
  it('flags buttons below configured minimum dimensions', () => {
    const result = runButtonRules({
      classification: loadJson<ComponentClassificationDataset>('small-button-classification.json'),
      layout: loadJson<LayoutDataset>('small-button-layout.json'),
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.some((f) => f.ruleId === 'buttons.size.below_minimum')).toBe(true);
    expect(result.findings.every((f) => f.category === 'Buttons')).toBe(true);
  });
});
