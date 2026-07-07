import { api, unwrap } from './api';
import type {
  CreateValidationRequest,
  CreateValidationResponse,
  ValidationJobDetail,
  ValidationJobListQuery,
  ValidationJobListResponse,
} from '@ux-validator/shared-types';

export async function createValidation(
  figmaUrl: string,
): Promise<CreateValidationResponse> {
  const body: CreateValidationRequest = { figmaUrl };
  const response = await api.post('/validations', body, { timeout: 45_000 });
  return unwrap(response);
}

export async function getValidationJob(jobId: string): Promise<ValidationJobDetail> {
  const response = await api.get(`/validations/${jobId}`);
  return unwrap(response);
}

export async function listValidationJobs(
  query: ValidationJobListQuery = {},
): Promise<ValidationJobListResponse> {
  const response = await api.get('/validations', { params: query });
  return unwrap(response);
}
