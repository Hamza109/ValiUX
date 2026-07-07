import {
  FigmaApiError,
  FigmaAuthError,
  FigmaFileNotFoundError,
  type FigmaConnector,
  type FigmaFrameSummary,
  type FigmaVerifyResult,
} from './figma-connector.interface';

const MOCK_FRAMES: FigmaFrameSummary[] = [
  {
    id: '1:2',
    name: 'Login Screen',
    pageName: 'Mobile',
    previewUrl: 'https://figma-alpha-api.s3.us-west-2.amazonaws.com/mock/1-2.png',
  },
  {
    id: '2:3',
    name: 'Dashboard',
    pageName: 'Mobile',
    previewUrl: 'https://figma-alpha-api.s3.us-west-2.amazonaws.com/mock/2-3.png',
  },
  {
    id: '3:4',
    name: 'Settings',
    pageName: 'Desktop',
    previewUrl: 'https://figma-alpha-api.s3.us-west-2.amazonaws.com/mock/3-4.png',
  },
];

const MOCK_FRAMES_NO_PREVIEW: FigmaFrameSummary[] = [
  { id: '1:2', name: 'Login Screen', pageName: 'Mobile' },
  { id: '2:3', name: 'Dashboard', pageName: 'Desktop' },
];

/** Test double — accepts `figd_valid_*` tokens, rejects `figd_invalid_*`, simulates upstream errors with `figd_upstream_*`. */
export class MockFigmaConnector implements FigmaConnector {
  private assertToken(token: string): void {
    if (token.startsWith('figd_invalid_') || token === 'figd_invalid_test') {
      throw new FigmaAuthError('Invalid or expired Figma personal access token');
    }

    if (token.startsWith('figd_upstream_') || token === 'figd_upstream_test') {
      throw new FigmaApiError('Figma API is temporarily unavailable');
    }

    if (!(token.startsWith('figd_valid_') || token === 'figd_valid_test')) {
      throw new FigmaAuthError('Invalid or expired Figma personal access token');
    }
  }

  async verifyConnection(token: string): Promise<FigmaVerifyResult> {
    this.assertToken(token);

    return {
      figmaUserId: 'mock-figma-user',
      email: 'designer@figma.test',
      handle: 'mock-designer',
    };
  }

  async verifyFileAccess(token: string, fileId: string, nodeId?: string): Promise<void> {
    if (token === 'figd_valid_connect_invalid_file') {
      throw new FigmaAuthError('Invalid or expired Figma personal access token');
    }

    this.assertToken(token);

    if (fileId === 'notfound' || fileId.startsWith('missing')) {
      throw new FigmaFileNotFoundError('Figma file not found or inaccessible');
    }

    if (nodeId === 'missing' || nodeId?.startsWith('missing:')) {
      throw new FigmaFileNotFoundError('Figma frame not found or inaccessible');
    }
  }

  async listTopLevelFrames(token: string, fileId: string): Promise<FigmaFrameSummary[]> {
    await this.verifyFileAccess(token, fileId);

    if (fileId === 'noframes' || fileId.startsWith('empty')) {
      return [];
    }

    if (fileId === 'previewfail') {
      return MOCK_FRAMES_NO_PREVIEW.map((frame) => ({ ...frame }));
    }

    return MOCK_FRAMES.map((frame) => ({ ...frame }));
  }

  async getFramePreviewUrls(
    token: string,
    fileId: string,
    nodeIds: string[],
  ): Promise<Map<string, string | null>> {
    await this.verifyFileAccess(token, fileId);

    const result = new Map<string, string | null>();

    if (fileId === 'previewfail' || token === 'figd_valid_preview_fail') {
      for (const nodeId of nodeIds) {
        result.set(nodeId, null);
      }
      return result;
    }

    for (const nodeId of nodeIds) {
      const frame = MOCK_FRAMES.find((item) => item.id === nodeId);
      result.set(nodeId, frame?.previewUrl ?? null);
    }

    return result;
  }
}
