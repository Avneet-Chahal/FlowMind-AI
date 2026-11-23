import apiClient, { aiClient } from './api';
import type { ApiResponse } from '@/types';

export interface BackendHealthResponse {
  service: string;
  status: string;
  version: string;
}

export interface AIHealthResponse {
  status: string;
  service: string;
  version: string;
  gemini_configured: boolean;
}

export interface SystemHealthState {
  backend: {
    status: 'OPERATIONAL' | 'DOWN';
    latencyMs: number | null;
    service: string;
    version: string;
    rawStatus: string;
    error?: string;
  };
  aiGateway: {
    status: 'OPERATIONAL' | 'DOWN';
    latencyMs: number | null;
    service: string;
    version: string;
    rawStatus: string;
    geminiConfigured: boolean;
    error?: string;
  };
  lastChecked: string;
}

/**
 * Fetch Spring Boot Backend Health: GET /api/health
 */
export async function fetchBackendHealth(): Promise<{
  data: BackendHealthResponse;
  latencyMs: number;
}> {
  const start = performance.now();
  const response = await apiClient.get<ApiResponse<BackendHealthResponse>>('/health');
  const latencyMs = Math.round(performance.now() - start);
  return {
    data: response.data.data,
    latencyMs,
  };
}

/**
 * Fetch FastAPI AI Gateway Health: GET /ai/health
 */
export async function fetchAIHealth(): Promise<{
  data: AIHealthResponse;
  latencyMs: number;
}> {
  const start = performance.now();
  const response = await aiClient.get<AIHealthResponse>('/health');
  const latencyMs = Math.round(performance.now() - start);
  return {
    data: response.data,
    latencyMs,
  };
}

/**
 * Check combined system health across both microservices
 */
export async function checkFullSystemHealth(): Promise<SystemHealthState> {
  const [backendResult, aiResult] = await Promise.allSettled([
    fetchBackendHealth(),
    fetchAIHealth(),
  ]);

  const backend: SystemHealthState['backend'] =
    backendResult.status === 'fulfilled'
      ? {
          status:
            backendResult.value.data.status?.toLowerCase() === 'running' ||
            backendResult.value.data.status?.toLowerCase() === 'up'
              ? 'OPERATIONAL'
              : 'DOWN',
          latencyMs: backendResult.value.latencyMs,
          service: backendResult.value.data.service || 'flowmind-backend',
          version: backendResult.value.data.version || '0.1.0',
          rawStatus: backendResult.value.data.status || 'unknown',
        }
      : {
          status: 'DOWN',
          latencyMs: null,
          service: 'flowmind-backend',
          version: 'Spring Boot 3.4 / JDK 17',
          rawStatus: 'unreachable',
          error:
            backendResult.reason instanceof Error
              ? backendResult.reason.message
              : 'Failed to connect to Spring Boot API',
        };

  const aiGateway: SystemHealthState['aiGateway'] =
    aiResult.status === 'fulfilled'
      ? {
          status:
            aiResult.value.data.status?.toLowerCase() === 'running' ||
            aiResult.value.data.status?.toLowerCase() === 'up'
              ? 'OPERATIONAL'
              : 'DOWN',
          latencyMs: aiResult.value.latencyMs,
          service: aiResult.value.data.service || 'flowmind-ai-service',
          version: aiResult.value.data.version || '0.1.0',
          rawStatus: aiResult.value.data.status || 'unknown',
          geminiConfigured: Boolean(aiResult.value.data.gemini_configured),
        }
      : {
          status: 'DOWN',
          latencyMs: null,
          service: 'flowmind-ai-service',
          version: 'Python 3.13 / FastAPI',
          rawStatus: 'unreachable',
          geminiConfigured: false,
          error:
            aiResult.reason instanceof Error
              ? aiResult.reason.message
              : 'Failed to connect to FastAPI AI gateway',
        };

  return {
    backend,
    aiGateway,
    lastChecked: new Date().toLocaleTimeString(),
  };
}
