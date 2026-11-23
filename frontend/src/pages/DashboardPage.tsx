import { useState, useEffect } from 'react';
import WelcomeSection from '@/components/dashboard/WelcomeSection';
import MetricsGrid from '@/components/dashboard/MetricsGrid';
import QuickActions from '@/components/dashboard/QuickActions';
import WorkflowActivityTable from '@/components/dashboard/WorkflowActivity';
import ExecutionChart from '@/components/dashboard/ExecutionChart';
import ActivityTimeline from '@/components/dashboard/ActivityTimeline';
import { fetchDashboardOverview, fetchRecentWorkflows, fetchExecutionAnalytics, fetchRecentActivity } from '@/services/dashboardService';
import type { DashboardOverview, WorkflowActivity, ExecutionDataPoint, ActivityEvent } from '@/types/dashboard';

export default function DashboardPage() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [workflows, setWorkflows] = useState<WorkflowActivity[]>([]);
  const [executions, setExecutions] = useState<ExecutionDataPoint[]>([]);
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
          fetchExecutionAnalytics(),
          fetchRecentActivity(),
        ]);

        if (results[0].status === 'fulfilled') setOverview(results[0].value);
        if (results[1].status === 'fulfilled') setWorkflows(results[1].value);
        if (results[2].status === 'fulfilled') setExecutions(results[2].value);
        if (results[3].status === 'fulfilled') setActivity(results[3].value);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-[1400px]">
      <WelcomeSection />
      <MetricsGrid data={overview} isLoading={loading} />
      <QuickActions />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <WorkflowActivityTable data={workflows} isLoading={loading} />
        </div>
        <div>
          <ActivityTimeline data={activity} isLoading={loading} />
        </div>
      </div>

      <ExecutionChart data={executions} isLoading={loading} />
    </div>
  );
}

