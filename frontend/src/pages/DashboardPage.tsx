import { useState, useEffect } from 'react';
import WelcomeSection from '@/components/dashboard/WelcomeSection';
import MetricsGrid from '@/components/dashboard/MetricsGrid';
import QuickActions from '@/components/dashboard/QuickActions';
import WorkflowActivityTable from '@/components/dashboard/WorkflowActivity';
import ExecutionChart from '@/components/dashboard/ExecutionChart';
import ActivityTimeline from '@/components/dashboard/ActivityTimeline';
import { fetchDashboardOverview, fetchRecentWorkflows, fetchExecutionAnalytics, fetchRecentActivity } from '@/services/dashboardService';
import type {
  DashboardOverview,
  WorkflowActivity,
  ExecutionDataPoint,
  ActivityEvent,
  ExecutionAnalyticsRange,
} from '@/types/dashboard';
import '@/styles/dashboard.css';

export default function DashboardPage() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [workflows, setWorkflows] = useState<WorkflowActivity[]>([]);
  const [executions, setExecutions] = useState<ExecutionDataPoint[]>([]);
  const [executionRange, setExecutionRange] = useState<ExecutionAnalyticsRange>('30d');
  const [executionLoading, setExecutionLoading] = useState(true);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [executionRetry, setExecutionRetry] = useState(0);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        // Fetch all dashboard data in parallel.
        // If any endpoint is not yet implemented (404/500), gracefully fall back to empty state.
        const results = await Promise.allSettled([
          fetchDashboardOverview(),
          fetchRecentWorkflows(),
          fetchRecentActivity(),
        ]);

        if (results[0].status === 'fulfilled') setOverview(results[0].value);
        if (results[1].status === 'fulfilled') setWorkflows(results[1].value);
        if (results[2].status === 'fulfilled') setActivity(results[2].value);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    let active = true;

    fetchExecutionAnalytics(executionRange)
      .then((latestExecutions) => {
        if (active) {
          setExecutions(latestExecutions);
          setExecutionError(null);
        }
      })
      .catch(() => {
        if (active) {
          setExecutions([]);
          setExecutionError('Unable to load workflow execution data for this period. Please retry.');
        }
      })
      .finally(() => {
        if (active) setExecutionLoading(false);
      });

    return () => {
      active = false;
    };
  }, [executionRange, executionRetry]);

  useEffect(() => {
    let active = true;

    async function refreshExecutions() {
      if (document.visibilityState === 'hidden') return;
      try {
        const latestExecutions = await fetchExecutionAnalytics(executionRange);
        if (active) {
          setExecutions(latestExecutions);
          setExecutionError(null);
        }
      } catch {
        if (active) {
          setExecutionError('Unable to refresh workflow execution data. The last loaded results are shown.');
        }
      }
    }

    const intervalId = window.setInterval(() => void refreshExecutions(), 30_000);
    window.addEventListener('focus', refreshExecutions);
    document.addEventListener('visibilitychange', refreshExecutions);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refreshExecutions);
      document.removeEventListener('visibilitychange', refreshExecutions);
    };
  }, [executionRange]);

  function handleExecutionRangeChange(range: ExecutionAnalyticsRange) {
    if (range === executionRange) return;
    setExecutions([]);
    setExecutionError(null);
    setExecutionLoading(true);
    setExecutionRange(range);
  }

  function retryExecutionAnalytics() {
    setExecutions([]);
    setExecutionError(null);
    setExecutionLoading(true);
    setExecutionRetry((retry) => retry + 1);
  }

  return (
    <div className="fm-dashboard mx-auto w-full max-w-[1560px] space-y-6 p-4 sm:space-y-7 sm:p-6 xl:p-8">
      <WelcomeSection />
      <MetricsGrid data={overview} isLoading={loading} />

      <div className="fm-dashboard-grid fm-dashboard-overview-grid">
        <QuickActions />
        <ActivityTimeline data={activity} isLoading={loading} />
      </div>

      <div className="fm-dashboard-grid fm-dashboard-data-grid">
        <ExecutionChart
          data={executions}
          isLoading={executionLoading}
          error={executionError}
          range={executionRange}
          onRangeChange={handleExecutionRangeChange}
          onRetry={retryExecutionAnalytics}
        />
        <WorkflowActivityTable data={workflows} isLoading={loading} />
      </div>
    </div>
  );
}

