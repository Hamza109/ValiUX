import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import { loadTypographyConfig } from '../src/config/load-typography-config';
import { inferTextRoles } from '../src/utils/role-inference';
import { evaluateFontUsage } from '../src/validators/typography/font-usage.rule';

function loadFixture(name: string): TypographyDataset {
  return JSON.parse(
    readFileSync(join(__dirname, 'fixtures', name), 'utf-8'),
  ) as TypographyDataset;
}

describe('evaluateFontUsage', () => {
  const config = loadTypographyConfig();
  if ('success' in config) {
    throw new Error('Config failed to load');
  }

  it('flags display font on body text', () => {
    const dataset = loadFixture('display-font-body.json');
    const roles = inferTextRoles(dataset.entries);
    const findings = evaluateFontUsage(dataset.entries, roles, config);

    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe('typography.font_usage.display_on_body');
  });

  it('allows display font on short heading text', () => {
    const findings = evaluateFontUsage(
      [
        {
          nodeId: '1:1',
          name: 'Heading',
          parentNodeId: '0:1',
          fontFamily: 'Pacifico',
          fontSize: 32,
          characters: 'Hi',
        },
      ],
      new Map([['1:1', 'heading']]),
      config,
    );

    expect(findings).toHaveLength(0);
  });
});
