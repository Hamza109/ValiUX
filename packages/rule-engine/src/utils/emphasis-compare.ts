export function sizeRatio(larger: number, smaller: number): number {
  if (smaller <= 0) {
    return larger > 0 ? Number.POSITIVE_INFINITY : 1;
  }

  return larger / smaller;
}

export function meetsHeadingEmphasis(
  headingSize: number,
  bodySize: number,
  minRatio: number,
): boolean {
  return sizeRatio(headingSize, bodySize) >= minRatio;
}

export function meetsCtaSizeProminence(
  primaryDimension: number,
  secondaryDimension: number,
  minDeltaPx: number,
): boolean {
  return primaryDimension - secondaryDimension >= minDeltaPx;
}

export function maxLayoutDimension(width: number, height: number): number {
  return Math.max(width, height);
}

export function typographyVisualSignature(
  fontSize: number,
  fontWeight: number,
  colorKey?: string,
): string {
  return `${fontSize}:${fontWeight}:${colorKey ?? 'none'}`;
}
