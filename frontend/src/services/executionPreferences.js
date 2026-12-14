export const EXECUTION_TIMEOUT_OPTIONS = Object.freeze([30, 60, 120, 300]);

export function createExecutionPreferencesPayload(autoRetry, defaultTimeoutSeconds) {
  const timeoutSeconds = Number(defaultTimeoutSeconds);
  if (!EXECUTION_TIMEOUT_OPTIONS.includes(timeoutSeconds)) {
    throw new Error('Select a supported execution timeout.');
  }
  return { autoRetry: Boolean(autoRetry), defaultTimeoutSeconds: timeoutSeconds };
}
