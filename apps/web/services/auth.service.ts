import type { LoginRequest, LoginResponseData, MeResponseData } from '@ux-validator/shared-types';
import { api, unwrap } from './api';

export async function login(credentials: LoginRequest): Promise<LoginResponseData> {
  const response = await api.post('/auth/login', credentials);
  return unwrap<LoginResponseData>(response);
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout');
}

export async function getMe(): Promise<MeResponseData> {
  const response = await api.get('/auth/me');
  return unwrap<MeResponseData>(response);
}
