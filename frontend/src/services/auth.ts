import apiClient from './api';
import type { User } from '@/types';

// --- Request types ---
export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

// --- Response types ---
interface AuthData {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: User['role'];
    avatarUrl?: string | null;
    createdAt: string;
    updatedAt: string;
  };
}

interface ApiEnvelope<T> {
  data: T;
  message: string;
  success: boolean;
  timestamp: string;
}

// --- API calls ---

export async function loginApi(payload: LoginPayload): Promise<AuthData> {
  const res = await apiClient.post<ApiEnvelope<AuthData>>('/auth/login', payload);
  return res.data.data;
}

export async function registerApi(payload: RegisterPayload): Promise<AuthData> {
  const res = await apiClient.post<ApiEnvelope<AuthData>>('/auth/register', payload);
  return res.data.data;
}

export async function fetchCurrentUser(): Promise<User> {
  const res = await apiClient.get<ApiEnvelope<User>>('/auth/me');
  return res.data.data;
}

export async function logoutApi(): Promise<void> {
  try {
    await apiClient.post('/auth/logout');
  } catch {
    // Logout endpoint is best-effort; always clear local state
  }
}

