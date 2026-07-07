export function matchesAnyPattern(value: string, patterns: string[]): boolean {
  const normalized = value.toLowerCase();
  return patterns.some((pattern) => normalized.includes(pattern.toLowerCase()));
}

export function isDestructiveLabel(label: string, patterns: string[]): boolean {
  return matchesAnyPattern(label, patterns);
}

export function isCancelLabel(label: string, patterns: string[]): boolean {
  return matchesAnyPattern(label, patterns);
}

export function isCloseAffordanceName(name: string): boolean {
  const normalized = name.toLowerCase();
  return /\b(close|dismiss|x)\b/.test(normalized) || normalized === '×';
}
