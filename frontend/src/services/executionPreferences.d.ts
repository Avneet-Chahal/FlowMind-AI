export interface ExecutionPreferences {
  autoRetry: boolean;
  defaultTimeoutSeconds: number;
}

export interface ExecutionPreferencesUpdate {
  autoRetry: boolean;
  defaultTimeoutSeconds: number;
}

export const EXECUTION_TIMEOUT_OPTIONS: readonly number[];
export function createExecutionPreferencesPayload(
  autoRetry: boolean,
  defaultTimeoutSeconds: number | string,
): ExecutionPreferencesUpdate;
