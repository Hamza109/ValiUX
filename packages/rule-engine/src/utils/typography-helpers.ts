import type { TypographyEntry } from '@ux-validator/design-extractor';

export function getLineHeightRatio(entry: TypographyEntry): number | undefined {
  if (!entry.lineHeight || typeof entry.fontSize !== 'number' || entry.fontSize <= 0) {
    return undefined;
  }

  if (entry.lineHeight.unit === 'PERCENT') {
    return entry.lineHeight.value / 100;
  }

  return entry.lineHeight.value / entry.fontSize;
}

export function isDisplayFont(fontFamily: string | undefined, displayFonts: string[]): boolean {
  if (!fontFamily) {
    return false;
  }

  const normalized = fontFamily.toLowerCase();
  return displayFonts.some((font) => normalized.includes(font.toLowerCase()));
}
