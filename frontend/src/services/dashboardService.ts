import apiClient from './api';
import type {
  DashboardOverview,
  WorkflowActivity,
  ExecutionDataPoint,
  ActivityEvent,
  ExecutionAnalyticsRange,
} from '@/types/dashboard';
import type { AnalyticsRange, AnalyticsSummary } from '@/types/analytics';
import type { WorkflowIncident } from '@/types/monitoring';

interface ApiEnvelope<T> {
  data: T;
  message: string;
  success: boolean;
  timestamp: string;
}

export async function fetchDashboardOverview(): Promise<DashboardOverview> {
  const res = await apiClient.get<ApiEnvelope<DashboardOverview>>('/dashboard/overview');
  return res.data.data;
}

export async function fetchRecentWorkflows(): Promise<WorkflowActivity[]> {
  const res = await apiClient.get<ApiEnvelope<WorkflowActivity[]>>('/dashboard/workflows/recent');
  return res.data.data;
}

export async function fetchExecutionAnalytics(
  range: ExecutionAnalyticsRange = '30d',
): Promise<ExecutionDataPoint[]> {
  const res = await apiClient.get<ApiEnvelope<ExecutionDataPoint[]>>('/dashboard/analytics', {
    params: { range },
  });
  return res.data.data;
}

export async function fetchAnalyticsSummary(range: AnalyticsRange): Promise<AnalyticsSummary> {
  const res = await apiClient.get<ApiEnvelope<AnalyticsSummary>>('/dashboard/analytics/summary', {
    params: { range },
  });
  return res.data.data;
}

export async function fetchRecentActivity(): Promise<ActivityEvent[]> {
  const res = await apiClient.get<ApiEnvelope<ActivityEvent[]>>('/dashboard/activity');
  return res.data.data;
}

export async function fetchRecentIncidents(): Promise<WorkflowIncident[]> {
  const res = await apiClient.get<ApiEnvelope<WorkflowIncident[]>>('/dashboard/incidents');
  return res.data.data;
}

