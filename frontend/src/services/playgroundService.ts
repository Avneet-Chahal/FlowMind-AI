import apiClient from './api';
import type { ApiResponse } from '@/types';
import type { SourceReference } from './ai';

export interface PlaygroundMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources: SourceReference[];
  createdAt: string;
}

export interface PlaygroundSessionSummary {
  id: string;
  title: string;
  knowledgeBaseId: string | null;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlaygroundSession extends PlaygroundSessionSummary {
  messages: PlaygroundMessage[];
}

export interface PlaygroundExchangeResponse {
  session: PlaygroundSessionSummary;
  messages: PlaygroundMessage[];
}

export async function fetchPlaygroundSessions(): Promise<PlaygroundSessionSummary[]> {
  const response = await apiClient.get<ApiResponse<PlaygroundSessionSummary[]>>(
    '/playground/sessions',
  );
  return response.data.data;
}

export async function fetchPlaygroundSession(sessionId: string): Promise<PlaygroundSession> {
  const response = await apiClient.get<ApiResponse<PlaygroundSession>>(
    `/playground/sessions/${sessionId}`,
  );
  return response.data.data;
}

export async function createPlaygroundSession(
  knowledgeBaseId: string,
): Promise<PlaygroundSession> {
  const response = await apiClient.post<ApiResponse<PlaygroundSession>>(
    '/playground/sessions',
    { knowledgeBaseId },
  );
  return response.data.data;
}

export async function savePlaygroundExchange(
  sessionId: string,
  question: string,
  answer: string,
  sources: SourceReference[],
): Promise<PlaygroundExchangeResponse> {
  const response = await apiClient.post<ApiResponse<PlaygroundExchangeResponse>>(
    `/playground/sessions/${sessionId}/exchanges`,
    { question, answer, sources },
  );
  return response.data.data;
}
