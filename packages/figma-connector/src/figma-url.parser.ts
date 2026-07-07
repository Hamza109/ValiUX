import { FigmaUrlParseError, type ParsedFigmaUrl } from './figma-connector.interface';

const MAX_URL_LENGTH = 2048;
const SUPPORTED_HOSTS = new Set(['figma.com', 'www.figma.com']);

export function parseFigmaUrl(input: string): ParsedFigmaUrl {
  const trimmed = input.trim();

  if (!trimmed || trimmed.length > MAX_URL_LENGTH) {
    throw new FigmaUrlParseError();
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new FigmaUrlParseError();
  }

  if (url.protocol !== 'https:') {
    throw new FigmaUrlParseError();
  }

  if (!SUPPORTED_HOSTS.has(url.hostname.toLowerCase())) {
    throw new FigmaUrlParseError();
  }

  const path = url.pathname;
  if (path.includes('/board/') || path.includes('/make/')) {
    throw new FigmaUrlParseError();
  }

  const designMatch = path.match(/^\/design\/([^/]+)/);
  const fileMatch = path.match(/^\/file\/([^/]+)/);
  const fileId = designMatch?.[1] ?? fileMatch?.[1];

  if (!fileId) {
    throw new FigmaUrlParseError();
  }

  const nodeIdParam = url.searchParams.get('node-id');
  const nodeId = nodeIdParam ? nodeIdParam.replace(/-/g, ':') : null;

  return {
    fileId,
    nodeId,
    rawUrl: trimmed,
  };
}
