import { Workflow, Bot, CheckCircle2, FileText } from 'lucide-react';
import MetricCard from './MetricCard';
import type { DashboardOverview } from '@/types/dashboard';

interface MetricsGridProps {
  data: DashboardOverview | null;
  isLoading: boolean;
}

export default function MetricsGrid({ data, isLoading }: MetricsGridProps) {
  const metrics = [
    {
      label: 'Total Workflows',
      value: data?.totalWorkflows ?? 0,
      icon: Workflow,
      accentColor: '#A78BFA',
      glowColor: 'rgba(139, 92, 246, 0.2)',
    },
    {
      label: 'Active AI Agents',
      value: data?.activeAgents ?? 0,
      icon: Bot,
      accentColor: '#60A5FA',
      glowColor: 'rgba(59, 130, 246, 0.2)',
    },
    {
      label: 'Successful Executions',
      value: data?.successfulExecutions ?? 0,
      icon: CheckCircle2,
      accentColor: '#22D3EE',
      glowColor: 'rgba(34, 211, 238, 0.2)',
    },
    {
      label: 'Total Documents',
      value: data?.totalDocuments ?? 0,
      icon: FileText,
      accentColor: '#C4B5FD',
      glowColor: 'rgba(167, 139, 250, 0.2)',
    },
  ];

  if (isLoading) {
    return (
      <div className="fm-dash-metrics-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="fm-dash-panel rounded-2xl bg-bg-card border border-border-default p-5 animate-pulse">
            <div className="w-10 h-10 rounded-xl bg-bg-elevated mb-4" />
            <div className="h-8 w-16 bg-bg-elevated rounded mb-2" />
            <div className="h-4 w-24 bg-bg-elevated rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="fm-dash-metrics-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {metrics.map((m, i) => (
        <MetricCard key={m.label} {...m} index={i} />
      ))}
    </div>
  );
}
