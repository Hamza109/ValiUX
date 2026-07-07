export function matchesPlaceholderPattern(text: string, patterns: string[]): boolean {
  const normalized = text.trim();
  if (!normalized) {
    return false;
  }

  return patterns.some((pattern) => {
    const looksLikeRegex = pattern.startsWith('^') || pattern.endsWith('$') || pattern.includes('[');

    if (looksLikeRegex) {
      try {
        return new RegExp(pattern, 'i').test(normalized);
      } catch {
        return normalized.toLowerCase().includes(pattern.toLowerCase());
      }
    }

    return normalized.toLowerCase().includes(pattern.toLowerCase());
  });
}

const COMMON_SHORT_WORDS = new Set([
  'A',
  'An',
  'As',
  'At',
  'Be',
  'By',
  'Do',
  'Go',
  'He',
  'If',
  'In',
  'Is',
  'It',
  'Me',
  'My',
  'No',
  'Of',
  'On',
  'Or',
  'To',
  'Up',
  'We',
]);

export function hasUnexpandedAbbreviation(text: string, allowlist: string[]): boolean {
  const normalizedAllowlist = new Set(allowlist.map((item) => item.toUpperCase()));
  const tokens = text.split(/\s+/);

  for (const token of tokens) {
    const cleaned = token.replace(/[^a-zA-Z]/g, '');
    if (!cleaned || cleaned.length < 2) {
      continue;
    }

    if (normalizedAllowlist.has(cleaned.toUpperCase())) {
      continue;
    }

    if (COMMON_SHORT_WORDS.has(cleaned)) {
      continue;
    }

    if (/^[A-Z]{2,4}$/.test(cleaned)) {
      return true;
    }

    if (/^[A-Z][a-z]{1,2}$/.test(cleaned) && cleaned.length <= 3) {
      return true;
    }
  }

  return false;
}

export function normalizedTextLength(text: string): number {
  return text.trim().length;
}
