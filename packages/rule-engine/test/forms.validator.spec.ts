import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { DesignHierarchy, VariablesComponentsDataset } from '@ux-validator/design-extractor';
import { runFormRules } from '../src/validators/forms/forms.validator';

const formsDir = join(__dirname, 'fixtures', 'forms');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(formsDir, name), 'utf-8')) as T;
}

describe('runFormRules', () => {
  it('returns empty findings when no input fields are classified', () => {
    const result = runFormRules({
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

    expect(result).toEqual({ success: true, findings: [], ruleSetVersion: 'forms/v1' });
  });

  it('aggregates all five form violation types', () => {
    const missingLabel = runFormRules({
      classification: loadJson('missing-label-classification.json'),
      hierarchy: loadJson('missing-label-hierarchy.json'),
    });
    const placeholder = runFormRules({
      classification: loadJson('placeholder-classification.json'),
      hierarchy: loadJson('placeholder-hierarchy.json'),
    });
    const required = runFormRules({
      classification: loadJson('required-indicator-classification.json'),
      hierarchy: loadJson('required-indicator-hierarchy.json'),
    });
    const errorState = runFormRules({
      classification: loadJson('error-state-classification.json'),
      variablesComponents: loadJson('error-state-components.json'),
    });
    const validationMessage = runFormRules({
      classification: loadJson('validation-message-classification.json'),
      hierarchy: loadJson('validation-message-hierarchy.json'),
    });

    expect(missingLabel.success && missingLabel.findings.some((f) => f.ruleId === 'forms.label.missing')).toBe(
      true,
    );
    expect(
      placeholder.success &&
        placeholder.findings.some((f) => f.ruleId === 'forms.placeholder.as_label'),
    ).toBe(true);
    expect(
      required.success &&
        required.findings.some((f) => f.ruleId === 'forms.required_indicator.missing'),
    ).toBe(true);
    expect(
      errorState.success && errorState.findings.some((f) => f.ruleId === 'forms.error_state.missing'),
    ).toBe(true);
    expect(
      validationMessage.success &&
        validationMessage.findings.some((f) => f.ruleId === 'forms.validation_message.missing'),
    ).toBe(true);

    const allFindings = [
      ...(missingLabel.success ? missingLabel.findings : []),
      ...(placeholder.success ? placeholder.findings : []),
      ...(required.success ? required.findings : []),
      ...(errorState.success ? errorState.findings : []),
      ...(validationMessage.success ? validationMessage.findings : []),
    ];

    expect(allFindings.every((finding) => finding.category === 'Forms')).toBe(true);
  });
});

describe('forms.label.missing', () => {
  it('flags input fields without associated labels', () => {
    const result = runFormRules({
      classification: loadJson<ComponentClassificationDataset>('missing-label-classification.json'),
      hierarchy: loadJson<DesignHierarchy>('missing-label-hierarchy.json'),
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.filter((f) => f.ruleId === 'forms.label.missing')).toHaveLength(1);
    expect(result.findings[0].componentRef.nodeId).toBe('200:110');
  });
});
