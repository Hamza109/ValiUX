export type FigmaConnectionStatus = 'active' | 'revoked' | 'expired';

export interface FigmaConnectionData {
  connected: boolean;
  status: FigmaConnectionStatus | null;
  lastVerifiedAt: string | null;
}

export interface PutFigmaConnectionRequest {
  personalAccessToken: string;
}

export type FigmaConnectionResponse = FigmaConnectionData;
