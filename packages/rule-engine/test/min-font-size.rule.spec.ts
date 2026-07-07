import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import { loadTypographyConfig } from '../src/config/load-typography-config';
import { inferTextRoles } from '../src/utils/role-inference';
import { evaluateMinFontSize } from '../src/validators/typography/min-font-size.rule';

function loadFixture(name: string): TypographyDataset {
  return JSON.parse(
    readFileSync(join(__dirname, 'fixtures', name), 'utf-8'),
  ) as TypographyDataset;
}

describe('evaluateMinFontSize', () => {
  const config = loadTypographyConfig();
  if ('success' in config) {
    throw new Error('Config failed to load');
  }

  it('flags body text below threshold', () => {
    const dataset = loadFixture('body-too-small.json');
    const roles = inferTextRoles(dataset.entries);
    const findings = evaluateMinFontSize(dataset.entries, roles, config);

    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe('typography.min_size.body_below_threshold');
  });

  it('skips entries without fontSize', () => {
    const findings = evaluateMinFontSize(
      [{ nodeId: '1:1', name: 'No size', parentNodeId: '0:1' }],
      new Map([['1:1', 'body']]),
      config,
    );

    expect(findings).toHaveLength(0);
  });

  it('passes body at threshold', () => {
    const dataset = loadFixture('clean-typography-scale.json');
    const roles = inferTextRoles(dataset.entries);
    const findings = evaluateMinFontSize(dataset.entries, roles, config);

    expect(findings.filter((f) => f.ruleId === 'typography.min_size.body_below_threshold')).toHaveLength(0);
  });
});
