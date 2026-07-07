import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type {
  ColorDataset,
  LayoutDataset,
  TypographyDataset,
  VariablesComponentsDataset,
} from '@ux-validator/design-extractor';
import { loadConsistencyConfig } from '../src/config/load-consistency-config';
import { runConsistencyRules } from '../src/validators/consistency/consistency.validator';
import { evaluateVariableTokenMismatch } from '../src/validators/consistency/variable-token.rule';
import { evaluateComponentOverrideDrift } from '../src/validators/consistency/component-override.rule';
import { evaluateTypographyApplicationMismatch } from '../src/validators/consistency/typography-application.rule';
import { evaluateColorApplicationMismatch } from '../src/validators/consistency/color-application.rule';
import { evaluateSpacingApplicationMismatch } from '../src/validators/consistency/spacing-application.rule';
import { evaluateComponentUsageInconsistent } from '../src/validators/consistency/component-usage.rule';

const consistencyDir = join(__dirname, 'fixtures', 'consistency');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(consistencyDir, name), 'utf-8')) as T;
}

describe('consistency rule families', () => {
  const config = loadConsistencyConfig();
  if ('success' in config) {
    throw new Error('config load failed');
  }

  it('flags variable token mismatch across same-type instances', () => {
    const findings = evaluateVariableTokenMismatch(
      loadJson('token-mismatch-variables.json'),
      loadJson('token-mismatch-classification.json'),
      config,
    );

    expect(findings.some((f) => f.ruleId === 'consistency.variable.token_mismatch')).toBe(true);
    expect(findings.every((f) => f.category === 'Consistency')).toBe(true);
  });

  it('flags component override drift across same-master instances', () => {
    const findings = evaluateComponentOverrideDrift(
      loadJson('override-drift-variables.json'),
      config,
    );

    expect(findings.some((f) => f.ruleId === 'consistency.component.override_drift')).toBe(true);
  });

  it('flags typography application mismatch and uses distinct ruleIds from typography.consistency', () => {
    const findings = evaluateTypographyApplicationMismatch(
      loadJson('typography-application-typography.json'),
      loadJson('typography-application-classification.json'),
      config,
    );

    expect(findings.some((f) => f.ruleId === 'consistency.typography.application_mismatch')).toBe(
      true,
    );
    expect(findings.some((f) => f.ruleId.startsWith('typography.consistency.'))).toBe(false);
  });

  it('flags color application mismatch across badge instances', () => {
    const findings = evaluateColorApplicationMismatch(
      loadJson('color-application-colors.json'),
      loadJson('color-application-classification.json'),
      config,
    );

    expect(findings.some((f) => f.ruleId === 'consistency.color.application_mismatch')).toBe(true);
    expect(findings.some((f) => f.ruleId.startsWith('color.consistency.'))).toBe(false);
  });

  it('flags spacing application mismatch across input_field instances', () => {
    const findings = evaluateSpacingApplicationMismatch(
      loadJson('spacing-application-layout.json'),
      loadJson('spacing-application-classification.json'),
      config,
    );

    expect(findings.some((f) => f.ruleId === 'consistency.spacing.application_mismatch')).toBe(true);
    expect(findings.some((f) => f.ruleId.startsWith('spacing.consistency.'))).toBe(false);
  });

  it('flags inconsistent chip usage dimensions', () => {
    const findings = evaluateComponentUsageInconsistent(
      loadJson('component-usage-layout.json'),
      loadJson('component-usage-classification.json'),
      config,
    );

    expect(findings.some((f) => f.ruleId === 'consistency.component.usage_inconsistent')).toBe(true);
    expect(findings.some((f) => f.ruleId === 'buttons.radius.inconsistent')).toBe(false);
  });
});

describe('runConsistencyRules', () => {
  it('returns empty findings when variables or classification are missing', () => {
    expect(runConsistencyRules({})).toEqual({
      success: true,
      findings: [],
      ruleSetVersion: 'consistency/v1',
    });
  });

  it('aggregates consistency violations across rule families', () => {
    const tokenResult = runConsistencyRules({
      variablesComponents: loadJson('token-mismatch-variables.json'),
      classification: loadJson('token-mismatch-classification.json'),
    });
    const overrideResult = runConsistencyRules({
      variablesComponents: loadJson('override-drift-variables.json'),
      classification: loadJson('token-mismatch-classification.json'),
    });
    const typographyResult = runConsistencyRules({
      classification: loadJson('typography-application-classification.json'),
      typography: loadJson('typography-application-typography.json'),
      variablesComponents: loadJson<VariablesComponentsDataset>('token-mismatch-variables.json'),
    });
    const colorResult = runConsistencyRules({
      classification: loadJson('color-application-classification.json'),
      colors: loadJson('color-application-colors.json'),
      variablesComponents: loadJson('token-mismatch-variables.json'),
    });
    const spacingResult = runConsistencyRules({
      classification: loadJson('spacing-application-classification.json'),
      layout: loadJson('spacing-application-layout.json'),
      variablesComponents: loadJson('token-mismatch-variables.json'),
    });
    const usageResult = runConsistencyRules({
      classification: loadJson('component-usage-classification.json'),
      layout: loadJson('component-usage-layout.json'),
      variablesComponents: loadJson('token-mismatch-variables.json'),
    });

    expect(
      tokenResult.success &&
        tokenResult.findings.some((f) => f.ruleId === 'consistency.variable.token_mismatch'),
    ).toBe(true);
    expect(
      overrideResult.success &&
        overrideResult.findings.some((f) => f.ruleId === 'consistency.component.override_drift'),
    ).toBe(true);
    expect(
      typographyResult.success &&
        typographyResult.findings.some(
          (f) => f.ruleId === 'consistency.typography.application_mismatch',
        ),
    ).toBe(true);
    expect(
      colorResult.success &&
        colorResult.findings.some((f) => f.ruleId === 'consistency.color.application_mismatch'),
    ).toBe(true);
    expect(
      spacingResult.success &&
        spacingResult.findings.some((f) => f.ruleId === 'consistency.spacing.application_mismatch'),
    ).toBe(true);
    expect(
      usageResult.success &&
        usageResult.findings.some((f) => f.ruleId === 'consistency.component.usage_inconsistent'),
    ).toBe(true);
  });
});
