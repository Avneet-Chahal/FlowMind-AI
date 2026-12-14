import axios from 'axios';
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

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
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

interface ApiErrorBody {
  message?: unknown;
  detail?: unknown;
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

export async function changePasswordApi(payload: ChangePasswordPayload): Promise<void> {
  await apiClient.post<ApiEnvelope<void>>('/auth/change-password', payload);
}

export function getAuthErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const body = error.response?.data;
    if (typeof body?.message === 'string' && body.message.trim()) return body.message;
    if (typeof body?.detail === 'string' && body.detail.trim()) return body.detail;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export async function logoutApi(): Promise<void> {
  try {
    await apiClient.post('/auth/logout');
  } catch {
    // Logout endpoint is best-effort; always clear local state
  }
}

