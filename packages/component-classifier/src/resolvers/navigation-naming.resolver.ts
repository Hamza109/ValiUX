import type { NavigationComponentType } from '../types/classified-component.types';

export const NAV_BAR_PATTERN =
  /\b(nav[\s-]?bar|navbar|navigation|header|topbar|app[\s-]?bar)\b/i;
export const MENU_PATTERN =
  /\b(menu|dropdown|popover|context[\s-]?menu|nav[\s-]?menu|submenu)\b/i;
export const CARD_PATTERN = /\b(card|tile|panel|content[\s-]?card)\b/i;
export const DIALOG_PATTERN =
  /\b(dialog|alert[\s-]?dialog|sheet|drawer|prompt|confirmation)\b/i;
export const MODAL_PATTERN = /\b(modal|overlay|lightbox|popup|fullscreen)\b/i;
export const TAB_PATTERN =
  /\b(tab|tabs|tab[\s-]?bar|tab[\s-]?group|tab[\s-]?list)\b/i;

const NAVIGATION_PATTERNS: Array<{
  type: NavigationComponentType;
  pattern: RegExp;
}> = [
  { type: 'nav_bar', pattern: NAV_BAR_PATTERN },
  { type: 'menu', pattern: MENU_PATTERN },
  { type: 'card', pattern: CARD_PATTERN },
  { type: 'dialog', pattern: DIALOG_PATTERN },
  { type: 'modal', pattern: MODAL_PATTERN },
  { type: 'tab', pattern: TAB_PATTERN },
];

function matchesPattern(value: string, pattern: RegExp): boolean {
  return pattern.test(value);
}

export function resolveNavigationNamingPattern(
  name: string,
  key?: string,
): NavigationComponentType | null {
  const values = [name, key].filter(Boolean) as string[];
  const matches: NavigationComponentType[] = [];

  for (const { type, pattern } of NAVIGATION_PATTERNS) {
    if (values.some((value) => matchesPattern(value, pattern))) {
      matches.push(type);
    }
  }

  if (matches.length !== 1) {
    return null;
  }

  return matches[0];
}

export function resolveNavigationNamingPatterns(
  name: string,
  key?: string,
): NavigationComponentType[] {
  const values = [name, key].filter(Boolean) as string[];
  const matches: NavigationComponentType[] = [];

  for (const { type, pattern } of NAVIGATION_PATTERNS) {
    if (values.some((value) => matchesPattern(value, pattern))) {
      matches.push(type);
    }
  }

  return matches;
}
