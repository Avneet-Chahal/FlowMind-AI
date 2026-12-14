import type { ExecutionStatus } from '@/types/execution';

export declare function getExecutionFailureMessage(
  status: ExecutionStatus,
  error: string | null | undefined,
  workflowName: string,
): string | null;

export declare function isTriggerTypeAvailable(triggerType: string): boolean;
