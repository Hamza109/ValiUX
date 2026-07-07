export function exceedsNumericTolerance(
  baseline: number,
  value: number,
  tolerance: number,
): boolean {
  return Math.abs(value - baseline) > tolerance;
}

export function normalizeHexColor(hex: string): string {
  return hex.trim().toLowerCase().replace(/^#/, '');
}

export function hexColorsDiffer(hexA: string, hexB: string, tolerance: number): boolean {
  if (tolerance > 0) {
    return normalizeHexColor(hexA) !== normalizeHexColor(hexB);
  }

  return normalizeHexColor(hexA) !== normalizeHexColor(hexB);
}

export function valuesAreDifferent(left: unknown, right: unknown): boolean {
  if (left === right) {
    return false;
  }

  if (typeof left === 'object' || typeof right === 'object') {
    return JSON.stringify(left) !== JSON.stringify(right);
  }

  return String(left) !== String(right);
}
