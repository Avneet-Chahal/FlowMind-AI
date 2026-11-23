import axios from 'axios';
import apiClient from './api';
import type { ApiResponse } from '@/types';
import {
  uploadKnowledgeDocument,
  queryKnowledgeBase,
  getAIErrorMessage,
  type DocumentUploadResult,
  type RAGQueryRequest,
  type RAGQueryResult,
} from './ai';

export interface KnowledgeBaseModel {
  id: string;
  name: string;
  externalId: string;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeDocumentModel {
  id: string;
  externalId: string;
  filename: string;
  chunks: number;
  status: 'indexed' | 'indexing' | 'deleted' | 'error';
  createdAt: string;
  updatedAt: string;
}

interface ApiErrorBody {
  message?: unknown;
  detail?: unknown;
}

export async function fetchKnowledgeBases(): Promise<KnowledgeBaseModel[]> {
  const response = await apiClient.get<ApiResponse<KnowledgeBaseModel[]>>('/knowledge-bases');
  return response.data.data || [];
}

export async function createKnowledgeBase(payload: {
  name: string;
  externalId?: string;
}): Promise<KnowledgeBaseModel> {
  const response = await apiClient.post<ApiResponse<KnowledgeBaseModel>>(
    '/knowledge-bases',
    payload,
  );
  return response.data.data;
}

export async function fetchKnowledgeBaseById(id: string): Promise<KnowledgeBaseModel> {
  const response = await apiClient.get<ApiResponse<KnowledgeBaseModel>>(
    `/knowledge-bases/${id}`,
  );
  return response.data.data;
}

export async function fetchBaseDocuments(baseId: string): Promise<KnowledgeDocumentModel[]> {
  const response = await apiClient.get<ApiResponse<KnowledgeDocumentModel[]>>(
    `/knowledge-bases/${baseId}/documents`,
  );
  return response.data.data || [];
}

export async function deleteBaseDocument(
  baseId: string,
  documentId: string,
): Promise<KnowledgeDocumentModel> {
  const response = await apiClient.delete<ApiResponse<KnowledgeDocumentModel>>(
    `/knowledge-bases/${baseId}/documents/${documentId}`,
  );
  return response.data.data;
}

export async function reindexBaseDocument(
  baseId: string,
  documentId: string,
): Promise<KnowledgeDocumentModel> {
  const response = await apiClient.post<ApiResponse<KnowledgeDocumentModel>>(
    `/knowledge-bases/${baseId}/documents/${documentId}/reindex`,
  );
  return response.data.data;
}

export async function uploadDocument(
  knowledgeBaseExternalId: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<DocumentUploadResult> {
  return uploadKnowledgeDocument(knowledgeBaseExternalId, file, (e) => {
    if (e.total && onProgress) {
      onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
    }
  });
}

export async function queryRAG(request: RAGQueryRequest): Promise<RAGQueryResult> {
  return queryKnowledgeBase(request);
}

export function getKnowledgeErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const body = error.response?.data;
    if (typeof body?.message === 'string') return body.message;
    if (typeof body?.detail === 'string') return body.detail;
  }
  return getAIErrorMessage(error, fallback);
}
