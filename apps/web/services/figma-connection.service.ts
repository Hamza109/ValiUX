import type { FigmaConnectionResponse, PutFigmaConnectionRequest } from '@ux-validator/shared-types';
import { api, unwrap } from './api';

export async function getConnection(): Promise<FigmaConnectionResponse> {
  const response = await api.get('/figma/connection');
  return unwrap<FigmaConnectionResponse>(response);
}

export async function connectFigma(
  payload: PutFigmaConnectionRequest,
): Promise<FigmaConnectionResponse> {
  const response = await api.put('/figma/connection', payload, { timeout: 45_000 });
  return unwrap<FigmaConnectionResponse>(response);
}

export async function disconnectFigma(): Promise<void> {
  await api.delete('/figma/connection');
}
