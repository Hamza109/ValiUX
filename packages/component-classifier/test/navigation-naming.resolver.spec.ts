import { resolveNavigationNamingPattern } from '../src/resolvers/navigation-naming.resolver';

describe('resolveNavigationNamingPattern', () => {
  it('matches nav_bar patterns', () => {
    expect(resolveNavigationNamingPattern('Navbar / Primary')).toBe('nav_bar');
    expect(resolveNavigationNamingPattern('App Header')).toBe('nav_bar');
    expect(resolveNavigationNamingPattern('topbar-main')).toBe('nav_bar');
  });

  it('matches menu patterns', () => {
    expect(resolveNavigationNamingPattern('Dropdown Menu')).toBe('menu');
    expect(resolveNavigationNamingPattern('Nav Menu Links')).toBe('menu');
    expect(resolveNavigationNamingPattern('context-menu')).toBe('menu');
  });

  it('matches card, dialog, modal, and tab patterns', () => {
    expect(resolveNavigationNamingPattern('Card / Default')).toBe('card');
    expect(resolveNavigationNamingPattern('Dialog / Confirmation')).toBe('dialog');
    expect(resolveNavigationNamingPattern('Modal / Overlay')).toBe('modal');
    expect(resolveNavigationNamingPattern('Tab Bar / Primary')).toBe('tab');
  });

  it('returns null for ambiguous dual-match names', () => {
    expect(resolveNavigationNamingPattern('Modal Dialog Sheet')).toBeNull();
  });
});
