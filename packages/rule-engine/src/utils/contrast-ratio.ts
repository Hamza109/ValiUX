import type { ColorValue } from '@ux-validator/design-extractor';

function linearizeChannel(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(color: ColorValue): number {
  const r = linearizeChannel(color.rgba.r);
  const g = linearizeChannel(color.rgba.g);
  const b = linearizeChannel(color.rgba.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foreground: ColorValue, background: ColorValue): number {
  const l1 = relativeLuminance(foreground);
  const l2 = relativeLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}
