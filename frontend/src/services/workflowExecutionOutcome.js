export function getExecutionFailureMessage(status, error, workflowName) {
  if (status === 'COMPLETED') return null;

  const backendError = typeof error === 'string' ? error.trim() : '';
  return backendError || `Workflow "${workflowName}" ended with status ${status.toLowerCase()}.`;
}

export function isTriggerTypeAvailable(triggerType) {
  return typeof triggerType === 'string' && triggerType.toLowerCase() === 'manual';
}
