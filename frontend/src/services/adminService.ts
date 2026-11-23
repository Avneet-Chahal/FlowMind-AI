import axios from 'axios';
import apiClient from './api';
import type { ApiResponse, User } from '@/types';

export interface UserAdminResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoleUpdateRequest {
  role: string;
}

interface ApiErrorBody {
  message?: unknown;
  detail?: unknown;
}

export function getAdminErrorMessage(error: unknown, fallbackMessage = 'Admin request failed'): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 403) {
      return 'Access forbidden. Administrator privileges are required for this action.';
    }
    const data = error.response?.data as ApiErrorBody | undefined;
    if (typeof data?.message === 'string' && data.message.trim()) {
      return data.message;
    }
    if (typeof data?.detail === 'string' && data.detail.trim()) {
      return data.detail;
    }
    if (error.message) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallbackMessage;
}

/**
 * Fetch all workspace users (Admin only)
 * GET /api/users
 */
export async function fetchUsers(): Promise<User[]> {
  const response = await apiClient.get<ApiResponse<UserAdminResponse[]>>('/users');
  const items = response.data.data || [];
  return items.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: (u.role || 'member').toLowerCase() as User['role'],
    avatarUrl: u.avatarUrl,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  }));
}

/**
 * Update user role (Admin only)
 * PATCH /api/users/{id}/role
 */
export async function updateUserRole(id: string, role: string): Promise<User> {
  const response = await apiClient.patch<ApiResponse<UserAdminResponse>>(`/users/${id}/role`, {
    role,
  });
  const u = response.data.data;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: (u.role || 'member').toLowerCase() as User['role'],
    avatarUrl: u.avatarUrl,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

/**
 * Delete a user by ID (Admin only)
 * DELETE /api/users/{id}
 */
export async function deleteUser(id: string): Promise<void> {
  await apiClient.delete<ApiResponse<void>>(`/users/${id}`);
}
