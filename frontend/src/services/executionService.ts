import axios from 'axios';
import apiClient from './api';
import type { ApiResponse } from '@/types';
import type {
  WorkflowExecution,
  NodeExecutionResult,
  ExecutionStatus,
  RawExecutionDto,
  ExecutionPageResponse,
} from '@/types/execution';
import { normalizeWorkflowNodeType } from './workflowNodeTypes.js';
import { preserveExecutionOutput } from './executionOutput.js';

interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

interface ApiErrorBody {
  message?: unknown;
  detail?: unknown;
}

export const WORKFLOW_EXECUTION_EVENT = 'flowmind:workflow-execution';

function parseDuration(startStr?: string | null, finishStr?: string | null): number | undefined {
  if (!startStr || !finishStr) return undefined;
  try {
    const diff = new Date(finishStr).getTime() - new Date(startStr).getTime();
    return Math.max(0, diff);
  } catch {
    return undefined;
  }
}

export function mapExecutionDto(raw: RawExecutionDto): WorkflowExecution {
  const statusUpper = (raw.status || 'PENDING').toUpperCase() as ExecutionStatus;
  const validStatus: ExecutionStatus =
    ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'].includes(statusUpper)
      ? statusUpper
      : 'PENDING';

  return {
    id: raw.id,
    workflowId: raw.workflowId,
    workflowName: raw.workflowName || 'Workflow Execution',
    status: validStatus,
    triggerType: raw.triggerType || 'manual',
    startedAt: raw.startedAt,
    finishedAt: raw.finishedAt,
    durationMs: parseDuration(raw.startedAt, raw.finishedAt),
    input:
      raw.input && typeof raw.input === 'object'
        ? (raw.input as Record<string, unknown>)
        : {},
    output: preserveExecutionOutput(raw.output),
    error: raw.error,
    nodeResults: (raw.nodeResults || []).map((node): NodeExecutionResult => {
      const nodeStatusUpper = (node.status || 'PENDING').toUpperCase() as ExecutionStatus;
      const validNodeStatus: ExecutionStatus =
        ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'].includes(nodeStatusUpper)
          ? nodeStatusUpper
          : 'PENDING';

      const nodeType = normalizeWorkflowNodeType(node.nodeType);

      return {
        id: node.id,
        nodeId: node.nodeId,
        nodeType,
        sequence: node.sequence,
        status: validNodeStatus,
        startedAt: node.startedAt,
        finishedAt: node.finishedAt,
        durationMs: parseDuration(node.startedAt, node.finishedAt),
        input: node.input,
        output: node.output,
        error: node.error,
      };
    }),
  };
}

export async function executeWorkflow(
  workflowId: string,
  input: Record<string, unknown> = {},
  triggerType: string = 'manual',
): Promise<WorkflowExecution> {
  const response = await apiClient.post<ApiResponse<RawExecutionDto>>(
    `/workflows/${workflowId}/execute`,
    {
      input,
      triggerType: triggerType || 'manual',
    },
  );
  const execution = mapExecutionDto(response.data.data);
  window.dispatchEvent(new CustomEvent<WorkflowExecution>(WORKFLOW_EXECUTION_EVENT, {
    detail: execution,
  }));
  return execution;
}

export async function fetchExecutions(params?: {
  workflowId?: string;
  page?: number;
  size?: number;
}): Promise<ExecutionPageResponse> {
  const response = await apiClient.get<ApiResponse<SpringPage<RawExecutionDto>>>(
    '/workflow-executions',
    {
      params: {
        workflowId: params?.workflowId || undefined,
        page: params?.page ?? 0,
        size: params?.size ?? 20,
      },
    },
  );
  const data = response.data.data;
  return {
    content: (data.content || []).map(mapExecutionDto),
    totalElements: data.totalElements,
    totalPages: data.totalPages,
    number: data.number,
    size: data.size,
  };
}

export async function fetchExecutionById(executionId: string): Promise<WorkflowExecution> {
  const response = await apiClient.get<ApiResponse<RawExecutionDto>>(
    `/workflow-executions/${executionId}`,
  );
  return mapExecutionDto(response.data.data);
}

export async function cancelExecution(executionId: string): Promise<WorkflowExecution> {
  const response = await apiClient.post<ApiResponse<RawExecutionDto>>(
    `/workflow-executions/${executionId}/cancel`,
  );
  return mapExecutionDto(response.data.data);
}

export function getExecutionErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const body = error.response?.data;
    if (typeof body?.message === 'string') return body.message;
    if (typeof body?.detail === 'string') return body.detail;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
