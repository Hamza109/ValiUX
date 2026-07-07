import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import { loadTypographyConfig } from '../src/config/load-typography-config';
import { evaluateHierarchy } from '../src/validators/typography/hierarchy.rule';
import { inferTextRoles } from '../src/utils/role-inference';

function loadFixture(name: string): TypographyDataset {
  return JSON.parse(
    readFileSync(join(__dirname, 'fixtures', name), 'utf-8'),
  ) as TypographyDataset;
}

describe('evaluateHierarchy', () => {
  const config = loadTypographyConfig();
  if ('success' in config) {
    throw new Error('Config failed to load');
  }

  it('produces flat scale finding for hierarchy-flat-sizes fixture', () => {
    const dataset = loadFixture('hierarchy-flat-sizes.json');
    const roles = inferTextRoles(dataset.entries);
    const findings = evaluateHierarchy(dataset.entries, roles, config);

    expect(findings.length).toBeGreaterThanOrEqual(1);
    expect(findings.some((f) => f.ruleId === 'typography.hierarchy.flat_scale')).toBe(true);
    expect(findings[0].componentRef.nodeId).toBeDefined();
  });

  it('produces no findings for clean typography scale', () => {
    const dataset = loadFixture('clean-typography-scale.json');
    const roles = inferTextRoles(dataset.entries);
    const findings = evaluateHierarchy(dataset.entries, roles, config);

    expect(findings).toHaveLength(0);
  });
});
