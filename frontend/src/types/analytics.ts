export type AnalyticsRange = '24h' | '7d' | '30d' | '90d';

export interface AnalyticsTimePoint {
  date: string;
  total: number;
  successful: number;
  failed: number;
  other: number;
  averageDurationMs: number | null;
  durationSamples: number;
}

export interface TriggerDistribution {
  triggerType: string;
  executions: number;
}

export interface WorkflowRanking {
  id: string;
  name: string;
  triggerType: string;
  executions: number;
  successRate: number | null;
  averageDurationMs: number | null;
}

export interface AnalyticsSummary {
  range: AnalyticsRange;
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  successRate: number | null;
  averageDurationMs: number | null;
  durationSamples: number;
  timeline: AnalyticsTimePoint[];
  triggerDistribution: TriggerDistribution[];
  topWorkflows: WorkflowRanking[];
}
