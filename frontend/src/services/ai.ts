import axios, { type AxiosProgressEvent } from 'axios';
import { aiClient } from './api';

export interface SourceReference {
  document_id: string;
  document_name: string;
  chunk_index: number;
  page: number | null;
  reference: string;
  relevance_score: number;
}

export interface KnowledgeDocument {
  document_id: string;
  filename: string;
  chunks: number;
}

export interface DocumentUploadResult extends KnowledgeDocument {
  knowledge_base_id: string;
  status: string;
  message: string;
}

export interface AgentChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export type AgentToolName =
  | 'knowledge_search'
  | 'document_analysis'
  | 'workflow_information';

export interface AgentExecutionStep {
  node: 'reasoning' | 'tool' | 'final';
  status: 'completed';
  description: string;
  tool_name?: string | null;
}

export interface AgentExecutionRequest {
  message: string;
  agent_id: string;
  agent_name: string;
  instructions?: string;
  session_id: string;
  knowledge_base_id?: string;
  enabled_tools: AgentToolName[];
  history: AgentChatTurn[];
}

export interface AgentExecutionResult {
  answer: string;
  agent_id: string;
  session_id: string;
  sources: SourceReference[];
  tools_executed: Array<{ name: string; query: string }>;
  execution_steps: AgentExecutionStep[];
  timestamp: string;
}

export interface RAGQueryRequest {
  query: string;
  knowledge_base_id: string;
  top_k: number;
  include_sources: boolean;
}

export interface RAGQueryResult {
  answer: string;
  sources: SourceReference[];
  query: string;
  knowledge_base_id: string;
  timestamp: string;
}

export const MAX_KNOWLEDGE_UPLOAD_BYTES = 20 * 1024 * 1024;

export function getUserKnowledgeBaseId(userId: string): string {
  const normalizedUserId = userId.trim().toLowerCase();
  if (!normalizedUserId) {
    throw new Error('A signed-in user is required to select a knowledge base.');
  }
  return `flowmind-user-${normalizedUserId.replace(/[^a-z0-9._:-]/g, '-')}`;
}

export async function uploadKnowledgeDocument(
  knowledgeBaseId: string,
  file: File,
  onUploadProgress?: (progress: AxiosProgressEvent) => void,
): Promise<DocumentUploadResult> {
  const body = new FormData();
  body.append('knowledge_base_id', knowledgeBaseId);
  body.append('file', file);
  const response = await aiClient.post<DocumentUploadResult>('/rag/documents', body, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

export async function fetchKnowledgeDocuments(
  knowledgeBaseId: string,
): Promise<KnowledgeDocument[]> {
  const response = await aiClient.get<KnowledgeDocument[]>('/rag/documents', {
    params: { knowledge_base_id: knowledgeBaseId },
  });
  return response.data;
}

export async function queryKnowledgeBase(
  request: RAGQueryRequest,
): Promise<RAGQueryResult> {
  const response = await aiClient.post<RAGQueryResult>('/rag/query', request);
  return response.data;
}

export async function executeAgent(
  input: AgentExecutionRequest,
): Promise<AgentExecutionResult> {
  const response = await aiClient.post<AgentExecutionResult>('/agents/execute', input);
  return response.data;
}

export function getAIErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ detail?: unknown; message?: unknown }>(error)) {
    const responseData = error.response?.data;
    if (typeof responseData?.detail === 'string') return responseData.detail;
    if (typeof responseData?.message === 'string') return responseData.message;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
