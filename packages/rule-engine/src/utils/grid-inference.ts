export function isOnGrid(value: number, gridStepPx: number, tolerancePx = 0): boolean {
  if (gridStepPx <= 0) {
    return true;
  }

  const remainder = Math.abs(value % gridStepPx);
  return remainder <= tolerancePx || Math.abs(remainder - gridStepPx) <= tolerancePx;
}

export function isOffGridPosition(
  x: number,
  y: number,
  gridStepPx: number,
  tolerancePx = 0,
): boolean {
  return !isOnGrid(x, gridStepPx, tolerancePx) || !isOnGrid(y, gridStepPx, tolerancePx);
}
