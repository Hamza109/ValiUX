export interface FigmaFrameSummary {
  id: string;
  name: string;
  pageName: string;
  previewUrl?: string;
}

export interface ListFigmaFramesResponse {
  frames: FigmaFrameSummary[];
}

export interface FigmaFramePreviewResponse {
  previewUrl: string | null;
}
