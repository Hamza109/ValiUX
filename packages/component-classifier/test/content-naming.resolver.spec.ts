import { resolveContentNamingPattern } from '../src/resolvers/content-naming.resolver';

describe('resolveContentNamingPattern', () => {
  it('matches list, table, badge, chip, alert, and avatar patterns', () => {
    expect(resolveContentNamingPattern('List / Vertical')).toBe('list');
    expect(resolveContentNamingPattern('Table / DataGrid')).toBe('table');
    expect(resolveContentNamingPattern('Badge / Count')).toBe('badge');
    expect(resolveContentNamingPattern('Chip / Filter')).toBe('chip');
    expect(resolveContentNamingPattern('Alert / Banner')).toBe('alert');
    expect(resolveContentNamingPattern('Avatar / Profile')).toBe('avatar');
  });

  it('matches image and icon naming patterns', () => {
    expect(resolveContentNamingPattern('Hero Image')).toBe('image');
    expect(resolveContentNamingPattern('Search Icon')).toBe('icon');
  });

  it('returns null for ambiguous names', () => {
    expect(resolveContentNamingPattern('Badge Chip Tag')).toBeNull();
  });
});
