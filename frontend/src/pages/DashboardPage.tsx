import { useState, useEffect } from 'react';
import WelcomeSection from '@/components/dashboard/WelcomeSection';
import MetricsGrid from '@/components/dashboard/MetricsGrid';
import QuickActions from '@/components/dashboard/QuickActions';
import WorkflowActivityTable from '@/components/dashboard/WorkflowActivity';
import ActivityTimeline from '@/components/dashboard/ActivityTimeline';
import { fetchDashboardOverview, fetchRecentWorkflows, fetchRecentActivity } from '@/services/dashboardService';
import type {
  DashboardOverview,
  WorkflowActivity,
  ActivityEvent,
} from '@/types/dashboard';
import '@/styles/dashboard.css';

export default function DashboardPage() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [workflows, setWorkflows] = useState<WorkflowActivity[]>([]);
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

  return (
    <div className="fm-dashboard mx-auto w-full max-w-[1560px] space-y-6 p-4 sm:space-y-7 sm:p-6 xl:p-8">
      <WelcomeSection />
      <MetricsGrid data={overview} isLoading={loading} />

      <div className="fm-dashboard-grid fm-dashboard-overview-grid">
        <QuickActions />
        <ActivityTimeline data={activity} isLoading={loading} />
      </div>

      <WorkflowActivityTable data={workflows} isLoading={loading} />
    </div>
  );
}

