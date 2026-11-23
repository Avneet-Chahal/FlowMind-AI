// ============================================================
// FlowMind AI — Core Type Definitions
// ============================================================

// --- Auth ---
export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role: 'admin' | 'member' | 'viewer';
  createdAt: string;
  updatedAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// --- Agents ---
export interface Agent {
  id: string;
  name: string;
  description: string;
  type: 'conversational' | 'task' | 'rag' | 'custom';
  status: 'active' | 'inactive' | 'error';
  model: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  knowledgeBaseIds: string[];
  createdAt: string;
  updatedAt: string;
}

// --- Workflows ---
export interface WorkflowNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: Record<string, unknown>;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  type?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string | null;
  status: 'draft' | 'active' | 'inactive' | 'archived';
  triggerType: string | null;
  workflowDefinition: string | null;
  createdAt: string;
  updatedAt: string;
}

// --- Knowledge Base ---
export interface Document {
  id: string;
  name: string;
  type: string;
  size: number;
  status: 'processing' | 'indexed' | 'error';
  chunks: number;
  knowledgeBaseId: string;
  uploadedAt: string;
}

export interface KnowledgeBase {
  id: string;
  name: string;
  description: string;
  documentCount: number;
  totalChunks: number;
  embeddingModel: string;
  createdAt: string;
  updatedAt: string;
}

// --- Chat / Playground ---
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agentId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  agentId: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

// --- Monitoring ---
export interface WorkflowExecution {
  id: string;
  workflowId: string;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  startedAt: string;
  completedAt?: string;
  duration?: number;
  logs: ExecutionLog[];
  error?: string;
}

export interface ExecutionLog {
  id: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  nodeId?: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

// --- API Response ---
export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
  timestamp: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

