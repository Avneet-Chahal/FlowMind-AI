import axios from 'axios';
import apiClient from './api';
import type { ExecutionPreferences, ExecutionPreferencesUpdate } from './executionPreferences.js';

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

export async function fetchExecutionPreferences(): Promise<ExecutionPreferences> {
  const response = await apiClient.get<ApiEnvelope<ExecutionPreferences>>('/settings/preferences');
  return response.data.data;
}

export async function saveExecutionPreferences(
  preferences: ExecutionPreferencesUpdate,
): Promise<ExecutionPreferences> {
  const response = await apiClient.put<ApiEnvelope<ExecutionPreferences>>(
    '/settings/preferences',
    preferences,
  );
  return response.data.data;
}

export function getSettingsErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const body = error.response?.data;
    if (typeof body?.message === 'string' && body.message.trim()) return body.message;
    if (typeof body?.detail === 'string' && body.detail.trim()) return body.detail;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
