import { api, unwrap } from './api';
import type {
  FigmaFramePreviewResponse,
  ListFigmaFramesResponse,
} from '@ux-validator/shared-types';

export async function listFigmaFrames(fileId: string): Promise<ListFigmaFramesResponse> {
  const response = await api.get(`/figma/files/${encodeURIComponent(fileId)}/frames`);
  return unwrap(response);
}

export async function getFigmaFramePreview(
  fileId: string,
  nodeId: string,
): Promise<FigmaFramePreviewResponse> {
  const response = await api.get(
    `/figma/files/${encodeURIComponent(fileId)}/preview`,
    { params: { nodeId }, timeout: 30_000 },
  );
  return unwrap(response);
}
