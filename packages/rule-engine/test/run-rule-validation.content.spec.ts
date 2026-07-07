import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';
import { runRuleValidation } from '../src/orchestrator/run-rule-validation';

const contentDir = join(__dirname, 'fixtures', 'content');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(contentDir, name), 'utf-8')) as T;
}

describe('runRuleValidation content integration', () => {
  it('merges content findings when typography is present', () => {
    const result = runRuleValidation({
      jobId: 'job-content',
      typography: loadJson<TypographyDataset>('placeholder-lorem-text-typography.json'),
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.some((f) => f.category === 'Content')).toBe(true);
    expect(result.findings.some((f) => f.ruleId === 'content.clarity.placeholder_like_text')).toBe(
      true,
    );
    expect(result.ruleSetVersion).toContain('content/v1');
  });
});

describe('content boundary with US-019 and US-024', () => {
  it('uses content.clarity ruleIds with Content category', () => {
    const result = runRuleValidation({
      jobId: 'job-content-boundary',
      typography: loadJson<TypographyDataset>('empty-heading-typography.json'),
      classification: loadJson<ComponentClassificationDataset>(
        'missing-interactive-label-classification.json',
      ),
      hierarchy: loadJson<DesignHierarchy>('missing-interactive-label-hierarchy.json'),
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    const contentFindings = result.findings.filter((f) => f.category === 'Content');
    expect(contentFindings.length).toBeGreaterThan(0);
    expect(contentFindings.every((f) => f.ruleId.startsWith('content.clarity.'))).toBe(true);
    expect(contentFindings.some((f) => f.ruleId.startsWith('typography.'))).toBe(false);
    expect(contentFindings.some((f) => f.ruleId.startsWith('forms.'))).toBe(false);
  });
});
