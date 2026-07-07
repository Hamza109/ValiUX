import type { ContentComponentType } from '../types/classified-component.types';

export const LIST_PATTERN =
  /\b(list|list[\s-]?item|list[\s-]?view|vertical[\s-]?list)\b/i;
export const TABLE_PATTERN =
  /\b(table|data[\s-]?table|grid|datagrid|spreadsheet)\b/i;
export const BADGE_PATTERN =
  /\b(badge|notification[\s-]?badge|count[\s-]?badge|status[\s-]?badge|indicator)\b/i;
export const CHIP_PATTERN =
  /\b(chip|tag|filter[\s-]?chip|removable[\s-]?tag|pill)\b/i;
export const ALERT_PATTERN =
  /\b(alert|banner|callout|toast|snackbar|notice|warning|info[\s-]?banner|validation[\s-]?message)\b/i;
export const AVATAR_PATTERN =
  /\b(avatar|profile[\s-]?pic|user[\s-]?avatar|profile[\s-]?image|user[\s-]?photo)\b/i;
export const IMAGE_PATTERN = /\b(image|photo|picture|thumbnail|hero[\s-]?image)\b/i;
export const ICON_PATTERN = /\b(icon|glyph|symbol|vector[\s-]?icon)\b/i;

const CONTENT_PATTERNS: Array<{
  type: ContentComponentType;
  pattern: RegExp;
}> = [
  { type: 'list', pattern: LIST_PATTERN },
  { type: 'table', pattern: TABLE_PATTERN },
  { type: 'badge', pattern: BADGE_PATTERN },
  { type: 'chip', pattern: CHIP_PATTERN },
  { type: 'alert', pattern: ALERT_PATTERN },
  { type: 'avatar', pattern: AVATAR_PATTERN },
  { type: 'image', pattern: IMAGE_PATTERN },
  { type: 'icon', pattern: ICON_PATTERN },
];

function matchesPattern(value: string, pattern: RegExp): boolean {
  return pattern.test(value);
}

export function resolveContentNamingPattern(
  name: string,
  key?: string,
): ContentComponentType | null {
  const values = [name, key].filter(Boolean) as string[];
  const matches: ContentComponentType[] = [];

  for (const { type, pattern } of CONTENT_PATTERNS) {
    if (values.some((value) => matchesPattern(value, pattern))) {
      matches.push(type);
    }
  }

  if (matches.length !== 1) {
    return null;
  }

  return matches[0];
}
