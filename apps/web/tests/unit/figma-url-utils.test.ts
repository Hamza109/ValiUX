import { describe, it, expect } from 'vitest';
import { buildFrameUrl } from '@/lib/figma-url-utils';

describe('buildFrameUrl', () => {
  it('appends node-id query param to file-only URL', () => {
    const result = buildFrameUrl('https://www.figma.com/design/abc123/My-Design', '1:2');
    expect(result).toBe('https://www.figma.com/design/abc123/My-Design?node-id=1-2');
  });

  it('replaces existing node-id with selected frame', () => {
    const result = buildFrameUrl(
      'https://www.figma.com/design/abc123/My-Design?node-id=9-9',
      '2:10',
    );
    expect(result).toBe('https://www.figma.com/design/abc123/My-Design?node-id=2-10');
  });
});
