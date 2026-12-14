// ============================================================
// FlowMind AI — Dashboard Types
// ============================================================

export interface DashboardMetric {
  label: string;
  value: number;
  previousValue?: number;
  changePercent?: number;
  icon: string;
}

export interface DashboardOverview {
  totalWorkflows: number;
  activeAgents: number;
  successfulExecutions: number;
  totalDocuments: number;
}

export interface WorkflowActivity {
  id: string;
  name: string;
  status: 'completed' | 'running' | 'failed' | 'pending' | 'cancelled';
  triggeredAt: string;
  duration?: number;
  executionCount: number;
}

export interface ExecutionDataPoint {
  date: string;
  successful: number;
  failed: number;
  total: number;
}

export type ExecutionAnalyticsRange = '7d' | '30d' | '90d';

export interface ActivityEvent {
  id: string;
  type:
    | 'workflow_created'
    | 'agent_configured'
    | 'document_uploaded'
    | 'workflow_executed'
    | 'workflow_completed'
    | 'workflow_failed'
    | 'workflow_running'
    | 'workflow_cancelled';
  title: string;
  description: string;
  timestamp: string;
}

