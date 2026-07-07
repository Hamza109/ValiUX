export interface ValidationJobSummary {
  id: string;
  status: string;
  figmaFileId: string;
  figmaUrl: string;
  createdAt: string;
  reportId?: string;
}

export interface ValidationJobListResponse {
  items: ValidationJobSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface ValidationJobListQuery {
  page?: number;
  limit?: number;
}

export interface CreateValidationRequest {
  figmaUrl: string;
}

export interface ValidationJobCreated {
  jobId: string;
  status: 'queued';
  figmaFileId: string;
  figmaNodeId: string;
  pollUrl: string;
}

export type CreateValidationResponse = ValidationJobCreated;

export type ValidationJobStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface ValidationJobProgress {
  stage: string;
  percentComplete: number;
}

export interface ValidationJobDetail {
  jobId: string;
  status: ValidationJobStatus;
  progress?: ValidationJobProgress;
  reportId?: string;
  startedAt?: string;
  completedAt?: string;
  error?: { code: string; message: string };
}
