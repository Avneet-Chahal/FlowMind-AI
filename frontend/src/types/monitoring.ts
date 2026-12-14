export interface WorkflowIncident {
  id: string;
  executionId: string;
  workflowId: string;
  workflowName: string;
  nodeId?: string | null;
  nodeType?: string | null;
  status: string;
  severity?: string | null;
  timestamp: string;
  error?: string | null;
}
