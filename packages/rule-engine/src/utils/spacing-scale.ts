export function isOnScale(value: number, scale: number[], tolerancePx = 0): boolean {
  return scale.some((allowed) => Math.abs(value - allowed) <= tolerancePx);
}

export function compareSiblingSpacing(values: number[], maxDeltaPx: number): boolean {
  if (values.length < 2) {
    return true;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  return max - min <= maxDeltaPx;
}
