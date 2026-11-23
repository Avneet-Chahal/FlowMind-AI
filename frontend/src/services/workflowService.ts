import axios from 'axios';
import apiClient from './api';
import type { ApiResponse, Workflow } from '@/types';

export type WorkflowStatus = Workflow['status'];

export interface WorkflowPayload {
  name: string;
  description: string;
  triggerType: string;
  workflowDefinition: string;
}

interface ApiErrorBody {
  message?: unknown;
  detail?: unknown;
}

export async function fetchWorkflows(): Promise<Workflow[]> {
  const response = await apiClient.get<ApiResponse<Workflow[]>>('/workflows');
  return response.data.data;
}

export async function fetchWorkflow(id: string): Promise<Workflow> {
  const response = await apiClient.get<ApiResponse<Workflow>>(`/workflows/${id}`);
  return response.data.data;
}

export async function createWorkflow(payload: WorkflowPayload): Promise<Workflow> {
  const response = await apiClient.post<ApiResponse<Workflow>>('/workflows', payload);
  return response.data.data;
}

export async function updateWorkflow(
  id: string,
  payload: WorkflowPayload,
): Promise<Workflow> {
  const response = await apiClient.put<ApiResponse<Workflow>>(`/workflows/${id}`, payload);
  return response.data.data;
}

export async function deleteWorkflow(id: string): Promise<void> {
  await apiClient.delete<ApiResponse<null>>(`/workflows/${id}`);
}

export async function updateWorkflowStatus(
  id: string,
  status: WorkflowStatus,
): Promise<Workflow> {
  const response = await apiClient.patch<ApiResponse<Workflow>>(
    `/workflows/${id}/status`,
    { status },
  );
  return response.data.data;
}

export function getWorkflowErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const body = error.response?.data;
    if (typeof body?.message === 'string') return body.message;
    if (typeof body?.detail === 'string') return body.detail;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
