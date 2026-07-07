import type { ColorValue } from '@ux-validator/design-extractor';

export function normalizeHex(hex: string): string {
  const trimmed = hex.trim().toUpperCase();
  const withoutHash = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;

  if (withoutHash.length === 3) {
    return withoutHash
      .split('')
      .map((char) => `${char}${char}`)
      .join('');
  }

  return withoutHash;
}

export function colorsMatch(a: ColorValue | undefined, b: ColorValue | undefined): boolean {
  if (!a || !b) {
    return false;
  }

  return normalizeHex(a.hex) === normalizeHex(b.hex);
}

export function isColorInPalette(color: ColorValue | undefined, palette: string[]): boolean {
  if (!color) {
    return false;
  }

  const normalized = normalizeHex(color.hex);
  return palette.some((entry) => normalizeHex(entry) === normalized);
}
