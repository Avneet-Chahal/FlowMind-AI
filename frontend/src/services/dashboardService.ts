import apiClient from './api';
import type { DashboardOverview, WorkflowActivity, ExecutionDataPoint, ActivityEvent } from '@/types/dashboard';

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

export async function fetchExecutionAnalytics(): Promise<ExecutionDataPoint[]> {
  const res = await apiClient.get<ApiEnvelope<ExecutionDataPoint[]>>('/dashboard/analytics');
  return res.data.data;
}

export async function fetchRecentActivity(): Promise<ActivityEvent[]> {
  const res = await apiClient.get<ApiEnvelope<ActivityEvent[]>>('/dashboard/activity');
  return res.data.data;
}

