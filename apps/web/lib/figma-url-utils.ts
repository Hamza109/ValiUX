export function buildFrameUrl(fileUrl: string, nodeId: string): string {
  const url = new URL(fileUrl.trim());
  const normalizedNodeId = nodeId.includes(':') ? nodeId.replace(/:/g, '-') : nodeId;
  url.searchParams.set('node-id', normalizedNodeId);
  return url.toString();
}
