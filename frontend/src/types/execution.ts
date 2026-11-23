export type ExecutionStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

export interface NodeExecutionResult {
  id: string;
  nodeId: string;
  nodeType: 'trigger' | 'llm' | 'retrieval' | 'transformation' | 'action' | 'condition';
  sequence: number;
  status: ExecutionStatus;
  startedAt: string;
  finishedAt: string | null;
  durationMs?: number;
  input: Record<string, unknown> | unknown;
  output: Record<string, unknown> | unknown | null;
  error?: string | null;
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  workflowName: string;
  status: ExecutionStatus;
  triggerType: string;
  startedAt: string;
  finishedAt: string | null;
  durationMs?: number;
  input: Record<string, unknown>;
  output: Record<string, unknown> | null;
  error?: string | null;
  nodeResults: NodeExecutionResult[];
}

export interface RunWorkflowPayload {
  triggerType: string;
  input: Record<string, unknown>;
}
