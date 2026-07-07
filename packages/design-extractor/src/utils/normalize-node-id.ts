/**
 * Normalizes Figma node IDs to colon form (matches figma-connector convention).
 */
export function normalizeNodeId(id: string): string {
  return id.includes(':') ? id : id.replace(/-/g, ':');
}
