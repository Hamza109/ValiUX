const SENSITIVE_KEYS = new Set([
  'token',
  'authorization',
  'password',
  'pat',
  'apikey',
  'api_key',
  'secret',
  'access_token',
  'refresh_token',
]);

const BEARER_PATTERN = /Bearer\s+[A-Za-z0-9._-]+/gi;
const FIGMA_TOKEN_PATTERN = /figd_[A-Za-z0-9_-]+/gi;

function redactString(value: string): string {
  return value
    .replace(BEARER_PATTERN, 'Bearer [REDACTED]')
    .replace(FIGMA_TOKEN_PATTERN, 'figd_[REDACTED]');
}

export function sanitizeForLog(value: unknown): unknown {
  if (typeof value === 'string') {
    return redactString(value);
  }

  if (Array.isArray(value)) {
    return value.map((entry) => sanitizeForLog(entry));
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactString(value.message),
      stack: value.stack ? redactString(value.stack) : undefined,
    };
  }

  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        result[key] = '[REDACTED]';
        continue;
      }
      result[key] = sanitizeForLog(nested);
    }
    return result;
  }

  return value;
}
