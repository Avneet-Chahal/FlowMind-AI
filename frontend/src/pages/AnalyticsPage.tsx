import { useState, useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Clock,
  Zap,
  Layers,
  Download,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';

type TimeRange = '24h' | '7d' | '30d' | '90d';

interface DailyVolumePoint {
  date: string;
  total: number;
  successful: number;
  failed: number;
  avgDurationMs: number;
}

const ANALYTICS_DATA: Record<TimeRange, DailyVolumePoint[]> = {
  '24h': [
    { date: '00:00', total: 142, successful: 141, failed: 1, avgDurationMs: 420 },
    { date: '04:00', total: 89, successful: 89, failed: 0, avgDurationMs: 380 },
    { date: '08:00', total: 612, successful: 608, failed: 4, avgDurationMs: 650 },
    { date: '12:00', total: 840, successful: 831, failed: 9, avgDurationMs: 720 },
    { date: '16:00', total: 720, successful: 715, failed: 5, avgDurationMs: 590 },
    { date: '20:00', total: 410, successful: 408, failed: 2, avgDurationMs: 480 },
  ],
  '7d': [
    { date: 'Nov 18', total: 2410, successful: 2390, failed: 20, avgDurationMs: 640 },
    { date: 'Nov 19', total: 2890, successful: 2865, failed: 25, avgDurationMs: 590 },
    { date: 'Nov 20', total: 3120, successful: 3098, failed: 22, avgDurationMs: 710 },
    { date: 'Nov 21', total: 3450, successful: 3422, failed: 28, avgDurationMs: 680 },
    { date: 'Nov 22', total: 2980, successful: 2962, failed: 18, avgDurationMs: 610 },
    { date: 'Nov 23', total: 1840, successful: 1832, failed: 8, avgDurationMs: 520 },
    { date: 'Nov 24', total: 2150, successful: 2138, failed: 12, avgDurationMs: 580 },
  ],
  '30d': [
    { date: 'Week 1', total: 18400, successful: 18250, failed: 150, avgDurationMs: 620 },
    { date: 'Week 2', total: 21200, successful: 21010, failed: 190, avgDurationMs: 650 },
    { date: 'Week 3', total: 24800, successful: 24610, failed: 190, avgDurationMs: 580 },
    { date: 'Week 4', total: 22900, successful: 22760, failed: 140, avgDurationMs: 610 },
  ],
  '90d': [
    { date: 'Sep 2026', total: 78000, successful: 77300, failed: 700, avgDurationMs: 640 },
    { date: 'Oct 2026', total: 89400, successful: 88720, failed: 680, avgDurationMs: 610 },
    { date: 'Nov 2026', total: 94200, successful: 93550, failed: 650, avgDurationMs: 590 },
  ],
};

const TOP_WORKFLOWS = [
  {
    name: 'Weekly Telemetry Digest',
    executions: 8420,
    successRate: '99.8%',
    avgLatency: '1.24s',
    trigger: 'Schedule',
  },
  {
    name: 'Customer Onboarding Agent',
    executions: 5120,
    successRate: '98.9%',
    avgLatency: '2.85s',
    trigger: 'Webhook',
  },
  {
    name: 'Security Vulnerability Scan',
    executions: 3240,
    successRate: '99.5%',
    avgLatency: '3.62s',
    trigger: 'Schedule',
  },
  {
    name: 'Document Vector Ingestion',
    executions: 2890,
    successRate: '97.4%',
    avgLatency: '4.10s',
    trigger: 'Manual',
  },
  {
    name: 'Lead Scoring & Enrichment',
    executions: 1940,
    successRate: '99.1%',
    avgLatency: '980ms',
    trigger: 'Webhook',
  },
];

function VolumeTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-bg-elevated border border-border-default px-3.5 py-2.5 shadow-xl text-xs space-y-1">
      <p className="font-mono text-fm-text-muted mb-1">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-4 font-mono">
          <span className="flex items-center gap-1.5 text-fm-text-secondary capitalize">
            <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            {p.name}:
          </span>
          <span className="text-fm-text-primary font-bold">{p.value.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState<TimeRange>('7d');
  const chartData = useMemo(() => ANALYTICS_DATA[timeRange], [timeRange]);

  const totalRuns = useMemo(
    () => chartData.reduce((acc, d) => acc + d.total, 0),
    [chartData]
  );
  const totalSuccess = useMemo(
    () => chartData.reduce((acc, d) => acc + d.successful, 0),
    [chartData]
  );
  const totalFailed = useMemo(
    () => chartData.reduce((acc, d) => acc + d.failed, 0),
    [chartData]
  );
  const successPercentage = totalRuns > 0 ? ((totalSuccess / totalRuns) * 100).toFixed(1) : '100';

  const avgDuration = useMemo(() => {
    if (chartData.length === 0) return 0;
    const sum = chartData.reduce((acc, d) => acc + d.avgDurationMs, 0);
    return Math.round(sum / chartData.length);
  }, [chartData]);

  function handleExport() {
    toast.success(`Exporting ${timeRange.toUpperCase()} workflow analytics dataset (CSV)`);
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-5 sm:p-6 lg:p-8">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
              <BarChart3 size={14} />
            </span>
            <p className="text-sm font-medium text-brand-emerald">Workflow Intelligence</p>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-fm-text-primary sm:text-3xl tracking-tight">
            Execution Performance & Analytics
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-fm-text-muted">
            High-resolution metrics across throughput, reliability rates, duration distributions, and trigger volumes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Time range selector pills */}
          <div className="flex items-center p-1 rounded-xl bg-bg-card border border-border-default text-xs font-semibold">
            {(
              [
                { id: '24h', label: '24 Hours' },
                { id: '7d', label: '7 Days' },
                { id: '30d', label: '30 Days' },
                { id: '90d', label: '90 Days' },
              ] as const
            ).map((range) => (
              <button
                key={range.id}
                type="button"
                onClick={() => setTimeRange(range.id)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  timeRange === range.id
                    ? 'bg-brand-emerald text-white shadow-sm'
                    : 'text-fm-text-muted hover:text-fm-text-primary'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>

          <Button type="button" variant="secondary" size="sm" onClick={handleExport}>
            <Download size={15} />
            Export
          </Button>
        </div>
      </header>

      {/* KPI Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Volume */}
        <div className="rounded-2xl border border-border-default bg-bg-card p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-fm-text-muted mb-3">
            <span>Total Executions</span>
            <span className="flex items-center gap-1 text-brand-mint font-semibold">
              <TrendingUp size={13} /> +12.4%
            </span>
          </div>
          <p className="text-3xl font-extrabold text-fm-text-primary tracking-tight font-mono">
            {totalRuns.toLocaleString()}
          </p>
          <p className="text-xs text-fm-text-muted mt-1">Across all automated pipelines</p>
        </div>

        {/* Success Rate */}
        <div className="rounded-2xl border border-border-default bg-bg-card p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-fm-text-muted mb-3">
            <span>Reliability Rate</span>
            <span className="flex items-center gap-1 text-status-success font-semibold">
              <CheckCircle2 size={13} /> Target: 99%+
            </span>
          </div>
          <p className="text-3xl font-extrabold text-status-success tracking-tight font-mono">
            {successPercentage}%
          </p>
          <p className="text-xs text-fm-text-muted mt-1">
            {totalSuccess.toLocaleString()} successful completions
          </p>
        </div>

        {/* Failed Executions */}
        <div className="rounded-2xl border border-border-default bg-bg-card p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-fm-text-muted mb-3">
            <span>Error Volume</span>
            <span className="flex items-center gap-1 text-status-error font-semibold">
              <AlertCircle size={13} /> 0.8% Total
            </span>
          </div>
          <p className="text-3xl font-extrabold text-status-error tracking-tight font-mono">
            {totalFailed.toLocaleString()}
          </p>
          <p className="text-xs text-fm-text-muted mt-1">Failed step executions logged</p>
        </div>

        {/* Avg Duration */}
        <div className="rounded-2xl border border-border-default bg-bg-card p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-fm-text-muted mb-3">
            <span>Avg Pipeline Latency</span>
            <span className="flex items-center gap-1 text-brand-mint font-semibold">
              <Clock size={13} /> p95: 1.1s
            </span>
          </div>
          <p className="text-3xl font-extrabold text-fm-text-primary tracking-tight font-mono">
            {avgDuration}ms
          </p>
          <p className="text-xs text-fm-text-muted mt-1">Weighted duration across steps</p>
        </div>
      </section>

      {/* Main Execution Volume Chart */}
      <section className="rounded-2xl border border-border-default bg-bg-card p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border-default pb-4">
          <div>
            <h2 className="text-base font-bold text-fm-text-primary flex items-center gap-2">
              <Zap size={18} className="text-brand-emerald" />
              Throughput & Execution Volume Trend
            </h2>
            <p className="text-xs text-fm-text-muted mt-0.5">
              Comparative volume breakdown between successfully processed runs vs exceptions.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-fm-text-secondary">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-emerald" />
              Successful
            </span>
            <span className="flex items-center gap-1.5 text-fm-text-secondary">
              <span className="w-2.5 h-2.5 rounded-full bg-status-error" />
              Failed
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: -15 }}>
              <defs>
                <linearGradient id="volSuccess" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#10B981" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="volFailed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F87171" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#F87171" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,185,129,0.08)" />
              <XAxis dataKey="date" tick={{ fill: '#6B8071', fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: '#6B8071', fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip content={<VolumeTooltip />} />
              <Area type="monotone" dataKey="successful" stroke="#10B981" fill="url(#volSuccess)" strokeWidth={2} />
              <Area type="monotone" dataKey="failed" stroke="#F87171" fill="url(#volFailed)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Latency & Distribution Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Latency by Period */}
        <div className="rounded-2xl border border-border-default bg-bg-card p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-fm-text-primary flex items-center gap-2">
              <Clock size={17} className="text-brand-mint" />
              Average Execution Duration (ms)
            </h3>
            <p className="text-xs text-fm-text-muted mt-0.5">
              Cycle latency tracked per evaluation window.
            </p>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,185,129,0.08)" />
                <XAxis dataKey="date" tick={{ fill: '#6B8071', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#6B8071', fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="rounded-xl bg-bg-elevated border border-border-default p-2.5 text-xs font-mono shadow-xl">
                        <p className="text-fm-text-muted">{label}</p>
                        <p className="text-brand-mint font-bold mt-0.5">{payload[0].value} ms avg</p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="avgDurationMs" fill="#34D399" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Trigger Type Ratio */}
        <div className="rounded-2xl border border-border-default bg-bg-card p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-fm-text-primary flex items-center gap-2">
              <Layers size={17} className="text-brand-emerald" />
              Trigger Distribution Ratio
            </h3>
            <p className="text-xs text-fm-text-muted mt-0.5">
              Execution triggers categorized across ingress mechanisms.
            </p>

            <div className="mt-6 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-fm-text-secondary font-medium">Webhook Event Bus</span>
                  <span className="font-mono text-brand-mint font-bold">52% (9,583 runs)</span>
                </div>
                <div className="h-2 rounded-full bg-bg-elevated overflow-hidden">
                  <div className="h-full bg-brand-emerald rounded-full w-[52%]" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-fm-text-secondary font-medium">Cron & Scheduled Triggers</span>
                  <span className="font-mono text-brand-mint font-bold">34% (6,265 runs)</span>
                </div>
                <div className="h-2 rounded-full bg-bg-elevated overflow-hidden">
                  <div className="h-full bg-brand-forest rounded-full w-[34%]" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-fm-text-secondary font-medium">Manual Operator Ingress</span>
                  <span className="font-mono text-brand-mint font-bold">14% (2,581 runs)</span>
                </div>
                <div className="h-2 rounded-full bg-bg-elevated overflow-hidden">
                  <div className="h-full bg-brand-mint rounded-full w-[14%]" />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border-default/70 mt-6 flex items-center justify-between text-xs text-fm-text-muted">
            <span>Ingress Channels Healthy</span>
            <span className="text-brand-mint font-mono font-medium">Zero Drop Rate</span>
          </div>
        </div>
      </section>

      {/* Top Workflow Performance Ranking Table */}
      <section className="rounded-2xl border border-border-default bg-bg-card overflow-hidden shadow-sm">
        <div className="border-b border-border-default px-5 py-4">
          <h2 className="text-base font-bold text-fm-text-primary">
            Pipeline Performance Rankings
          </h2>
          <p className="text-xs text-fm-text-muted mt-0.5">
            Top active workflows ordered by volume and execution stability.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-default bg-bg-elevated/40 text-xs font-semibold uppercase tracking-wider text-fm-text-muted select-none">
              <tr>
                <th className="px-5 py-3.5">Pipeline</th>
                <th className="px-4 py-3.5">Trigger</th>
                <th className="px-4 py-3.5 font-mono">Runs</th>
                <th className="px-4 py-3.5 font-mono">Success Rate</th>
                <th className="px-4 py-3.5 font-mono">Avg Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/50 text-xs">
              {TOP_WORKFLOWS.map((wf) => (
                <tr key={wf.name} className="hover:bg-bg-elevated/35 transition-colors">
                  <td className="px-5 py-3.5 font-semibold text-fm-text-primary flex items-center gap-2">
                    <Zap size={14} className="text-brand-emerald" />
                    {wf.name}
                  </td>
                  <td className="px-4 py-3.5 text-fm-text-muted">{wf.trigger}</td>
                  <td className="px-4 py-3.5 font-mono text-fm-text-secondary">
                    {wf.executions.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-status-success font-semibold">
                    {wf.successRate}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-brand-mint">
                    {wf.avgLatency}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
