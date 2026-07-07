import { resolveNamingPattern } from '../src/resolvers/naming-pattern.resolver';

describe('resolveNamingPattern', () => {
  it('matches button patterns', () => {
    expect(resolveNamingPattern('Primary Button')).toBe('button');
    expect(resolveNamingPattern('btn-primary')).toBe('button');
    expect(resolveNamingPattern('cta-banner')).toBe('button');
    expect(resolveNamingPattern('submit-action')).toBe('button');
  });

  it('matches input field patterns', () => {
    expect(resolveNamingPattern('TextField / Email')).toBe('input_field');
    expect(resolveNamingPattern('password-input')).toBe('input_field');
    expect(resolveNamingPattern('Search Field')).toBe('input_field');
    expect(resolveNamingPattern('email-field')).toBe('input_field');
  });

  it('matches form patterns', () => {
    expect(resolveNamingPattern('Login Form')).toBe('form');
    expect(resolveNamingPattern('signup-page')).toBe('form');
    expect(resolveNamingPattern('checkout-flow')).toBe('form');
  });

  it('returns null for ambiguous dual-match names', () => {
    expect(resolveNamingPattern('Submit Input Button')).toBeNull();
  });

  it('returns null for non-matching names', () => {
    expect(resolveNamingPattern('Heading')).toBeNull();
    expect(resolveNamingPattern('Card Container')).toBeNull();
  });

  it('uses definition key when provided', () => {
    expect(resolveNamingPattern('Component', 'button-primary')).toBe('button');
  });
});
