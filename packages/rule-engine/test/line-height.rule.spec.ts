import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import { loadTypographyConfig } from '../src/config/load-typography-config';
import { inferTextRoles } from '../src/utils/role-inference';
import { evaluateLineHeight } from '../src/validators/typography/line-height.rule';

function loadFixture(name: string): TypographyDataset {
  return JSON.parse(
    readFileSync(join(__dirname, 'fixtures', name), 'utf-8'),
  ) as TypographyDataset;
}

describe('evaluateLineHeight', () => {
  const config = loadTypographyConfig();
  if ('success' in config) {
    throw new Error('Config failed to load');
  }

  it('flags tight line height on body text', () => {
    const dataset = loadFixture('tight-line-height.json');
    const roles = inferTextRoles(dataset.entries);
    const findings = evaluateLineHeight(dataset.entries, roles, config);

    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe('typography.line_height.below_minimum');
  });

  it('skips entries without lineHeight', () => {
    const findings = evaluateLineHeight(
      [{ nodeId: '1:1', name: 'Body', parentNodeId: '0:1', fontSize: 16 }],
      new Map([['1:1', 'body']]),
      config,
    );

    expect(findings).toHaveLength(0);
  });
});
