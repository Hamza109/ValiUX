import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import { inferRoleFromName } from '../src/utils/naming-heuristics';
import { inferTextRoles } from '../src/utils/role-inference';

function loadFixture(name: string): TypographyDataset {
  const path = join(__dirname, 'fixtures', name);
  return JSON.parse(readFileSync(path, 'utf-8')) as TypographyDataset;
}

describe('naming heuristics', () => {
  it('infers roles from node names', () => {
    expect(inferRoleFromName('Page Heading')).toBe('heading');
    expect(inferRoleFromName('h2 Title')).toBe('heading');
    expect(inferRoleFromName('Body Copy')).toBe('body');
    expect(inferRoleFromName('Caption text')).toBe('caption');
    expect(inferRoleFromName('Field Label')).toBe('label');
    expect(inferRoleFromName('Random Node')).toBeUndefined();
  });
});

describe('inferTextRoles', () => {
  it('assigns heading/body/caption from clean scale fixture', () => {
    const dataset = loadFixture('clean-typography-scale.json');
    const roles = inferTextRoles(dataset.entries);

    expect(roles.get('10:110')).toBe('heading');
    expect(roles.get('10:120')).toBe('body');
    expect(roles.get('10:130')).toBe('caption');
  });

  it('detects heading and body on flat scale fixture', () => {
    const dataset = loadFixture('hierarchy-flat-sizes.json');
    const roles = inferTextRoles(dataset.entries);

    expect(roles.get('20:110')).toBe('heading');
    expect(roles.get('20:120')).toBe('body');
  });

  it('defaults single-node frame to body', () => {
    const roles = inferTextRoles([
      {
        nodeId: '1:1',
        name: 'Solo',
        parentNodeId: '0:1',
        fontSize: 14,
      },
    ]);

    expect(roles.get('1:1')).toBe('body');
  });
});
