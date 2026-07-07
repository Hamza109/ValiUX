import { FigmaUrlParseError } from './figma-connector.interface';
import { parseFigmaUrl } from './figma-url.parser';

describe('parseFigmaUrl', () => {
  it('parses design URL with node-id', () => {
    const result = parseFigmaUrl(
      'https://www.figma.com/design/ABC123/My-Design?node-id=1-2',
    );
    expect(result).toEqual({
      fileId: 'ABC123',
      nodeId: '1:2',
      rawUrl: 'https://www.figma.com/design/ABC123/My-Design?node-id=1-2',
    });
  });

  it('parses file URL with node-id', () => {
    const result = parseFigmaUrl(
      'https://www.figma.com/file/XYZ789/Title?node-id=10-20',
    );
    expect(result.fileId).toBe('XYZ789');
    expect(result.nodeId).toBe('10:20');
  });

  it('parses branch design URL with node-id', () => {
    const result = parseFigmaUrl(
      'https://figma.com/design/branch-key-99/Branch-Title?node-id=5-6',
    );
    expect(result.fileId).toBe('branch-key-99');
    expect(result.nodeId).toBe('5:6');
  });

  it('returns nodeId null for file-only design URL', () => {
    const result = parseFigmaUrl('https://www.figma.com/design/ABC123/MyFile');
    expect(result.fileId).toBe('ABC123');
    expect(result.nodeId).toBeNull();
  });

  it('returns nodeId null for file-only file URL', () => {
    const result = parseFigmaUrl('https://www.figma.com/file/ABC123/MyFile');
    expect(result.fileId).toBe('ABC123');
    expect(result.nodeId).toBeNull();
  });

  it('trims leading and trailing whitespace', () => {
    const result = parseFigmaUrl(
      '  https://www.figma.com/design/ABC123/Title?node-id=1-2  ',
    );
    expect(result.rawUrl).toBe('https://www.figma.com/design/ABC123/Title?node-id=1-2');
    expect(result.nodeId).toBe('1:2');
  });

  it('rejects invalid host', () => {
    expect(() => parseFigmaUrl('https://example.com/design/ABC/Title')).toThrow(
      FigmaUrlParseError,
    );
  });

  it('rejects non-HTTPS URLs', () => {
    expect(() => parseFigmaUrl('http://www.figma.com/design/ABC/Title')).toThrow(
      FigmaUrlParseError,
    );
  });

  it('rejects FigJam board URLs', () => {
    expect(() => parseFigmaUrl('https://www.figma.com/board/ABC123/Board')).toThrow(
      FigmaUrlParseError,
    );
  });

  it('rejects Figma Make URLs', () => {
    expect(() => parseFigmaUrl('https://www.figma.com/make/ABC123/Project')).toThrow(
      FigmaUrlParseError,
    );
  });

  it('rejects URLs exceeding max length', () => {
    const longPath = 'a'.repeat(2049);
    expect(() => parseFigmaUrl(`https://www.figma.com/design/${longPath}`)).toThrow(
      FigmaUrlParseError,
    );
  });

  it('rejects malformed URLs', () => {
    expect(() => parseFigmaUrl('not-a-url')).toThrow(FigmaUrlParseError);
  });

  it('rejects empty string', () => {
    expect(() => parseFigmaUrl('   ')).toThrow(FigmaUrlParseError);
  });
});
