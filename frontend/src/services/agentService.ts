import axios from 'axios';
import apiClient from './api';
import type { ApiResponse } from '@/types';
import type { AgentToolName } from './ai';

export interface BackendAgentRequest {
  name: string;
  description: string;
  instructions: string;
  enabledTools: string[];
  status?: string;
}

export interface BackendAgentResponse {
  id: string;
  name: string;
  description: string | null;
  instructions: string | null;
  enabledTools: string[] | null;
  status: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AgentModel {
  id: string;
  name: string;
  description: string;
  instructions: string;
  tools: AgentToolName[];
  isCustom: boolean;
  model: string;
  status: 'active' | 'idle' | 'testing';
  temperature: number;
}

interface ApiErrorBody {
  message?: unknown;
  detail?: unknown;
}

export function mapAgentResponse(res: BackendAgentResponse): AgentModel {
  const statusStr = (res.status || 'ACTIVE').toLowerCase();
  const validStatus: 'active' | 'idle' | 'testing' =
    statusStr === 'active' ? 'active' : 'idle';

  const validTools = (res.enabledTools || []).filter(
    (t): t is AgentToolName =>
      t === 'knowledge_search' ||
      t === 'document_analysis' ||
      t === 'workflow_information',
  );

  return {
    id: res.id,
    name: res.name,
    description: res.description || '',
    instructions: res.instructions || '',
    tools: validTools,
    isCustom: true,
    model: 'gemini-1.5-pro',
    status: validStatus,
    temperature: 0.3,
  };
}

export async function fetchAgents(): Promise<AgentModel[]> {
  const response = await apiClient.get<ApiResponse<BackendAgentResponse[]>>('/agents');
  return (response.data.data || []).map(mapAgentResponse);
}

export async function fetchAgentById(id: string): Promise<AgentModel> {
  const response = await apiClient.get<ApiResponse<BackendAgentResponse>>(`/agents/${id}`);
  return mapAgentResponse(response.data.data);
}

export async function createAgent(agent: {
  name: string;
  description: string;
  instructions: string;
  tools: AgentToolName[];
  status?: string;
}): Promise<AgentModel> {
  const payload: BackendAgentRequest = {
    name: agent.name.trim(),
    description: agent.description.trim(),
    instructions: agent.instructions.trim(),
    enabledTools: agent.tools,
    status: agent.status ? agent.status.toUpperCase() : 'ACTIVE',
  };

  const response = await apiClient.post<ApiResponse<BackendAgentResponse>>('/agents', payload);
  return mapAgentResponse(response.data.data);
}

export async function updateAgent(
  id: string,
  agent: {
    name: string;
    description: string;
    instructions: string;
    tools: AgentToolName[];
    status?: string;
  },
): Promise<AgentModel> {
  const payload: BackendAgentRequest = {
    name: agent.name.trim(),
    description: agent.description.trim(),
    instructions: agent.instructions.trim(),
    enabledTools: agent.tools,
    status: agent.status ? agent.status.toUpperCase() : 'ACTIVE',
  };

  const response = await apiClient.put<ApiResponse<BackendAgentResponse>>(`/agents/${id}`, payload);
  return mapAgentResponse(response.data.data);
}

export async function deleteAgent(id: string): Promise<void> {
  await apiClient.delete<ApiResponse<null>>(`/agents/${id}`);
}

export function getAgentErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const body = error.response?.data;
    if (typeof body?.message === 'string') return body.message;
    if (typeof body?.detail === 'string') return body.detail;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
