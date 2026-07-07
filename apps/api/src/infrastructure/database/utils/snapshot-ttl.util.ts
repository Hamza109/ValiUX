export function computeExpiresAt(ttlHours: number, from: Date = new Date()): Date {
  const hours = Number.isFinite(ttlHours) && ttlHours > 0 ? ttlHours : 48;
  return new Date(from.getTime() + hours * 60 * 60 * 1000);
}

export function resolveSnapshotTtlHours(envValue?: string): number {
  const parsed = Number(envValue);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 48;
}
