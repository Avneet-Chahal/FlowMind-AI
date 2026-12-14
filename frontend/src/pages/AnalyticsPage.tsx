import { useEffect, useState } from 'react';
import {
  BarChart3,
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
import Button from '@/components/common/Button';
import { getExecutionErrorMessage } from '@/services/executionService';
import { fetchAnalyticsSummary } from '@/services/dashboardService';
import type {
  AnalyticsRange,
  AnalyticsSummary,
  AnalyticsTimePoint,
} from '@/types/analytics';
import '@/styles/analytics.css';

const TIME_RANGES: Array<{ id: AnalyticsRange; label: string }> = [
  { id: '24h', label: '24 Hours' },
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: '90d', label: '90 Days' },
];

function formatDuration(durationMs: number | null): string {
  if (durationMs === null) return '—';
  if (durationMs < 1000) return `${durationMs}ms`;
  return `${(durationMs / 1000).toFixed(durationMs < 10_000 ? 2 : 1)}s`;
}

function formatRate(rate: number | null): string {
  return rate === null ? '—' : `${rate.toFixed(1)}%`;
}

function formatTrigger(trigger: string): string {
  if (trigger === 'unknown') return 'Unknown';
  if (trigger === 'mixed') return 'Mixed';
  return trigger.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatTimelineLabel(date: string): string {
  if (/^\d{2}:\d{2}$/.test(date)) return date;
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function csvCell(value: string | number | null): string {
  return `"${String(value ?? '').replaceAll('"', '""')}"`;
}

function VolumeTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value?: number; name?: string; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="fm-analytics-tooltip rounded-xl bg-bg-elevated border border-border-default px-3.5 py-2.5 shadow-xl text-xs space-y-1">
      <p className="font-mono text-fm-text-muted mb-1">{label}</p>
      {payload.map((point) => (
        <div key={point.name} className="flex items-center justify-between gap-4 font-mono">
          <span className="flex items-center gap-1.5 text-fm-text-secondary capitalize">
            <span className="w-2 h-2 rounded-full" style={{ background: point.color }} />
            {point.name}:
          </span>
          <span className="text-fm-text-primary font-bold">
            {(point.value ?? 0).toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
}

function EmptyChart({ children }: { children: string }) {
  return (
    <div className="flex h-full items-center justify-center text-sm text-fm-text-muted">
      {children}
    </div>
  );
}

function exportAnalytics(analytics: AnalyticsSummary) {
  const rows: Array<Array<string | number | null>> = [
    ['Metric', 'Value'],
    ['Time range', analytics.range],
    ['Total executions', analytics.totalExecutions],
    ['Successful executions', analytics.successfulExecutions],
    ['Failed executions', analytics.failedExecutions],
    ['Success rate (%)', analytics.successRate],
    ['Average duration (ms)', analytics.averageDurationMs],
    [],
    ['Timeline', 'Total', 'Successful', 'Failed', 'Other statuses', 'Average duration (ms)'],
    ...analytics.timeline.map((point: AnalyticsTimePoint) => [
      point.date,
      point.total,
      point.successful,
      point.failed,
      point.other,
      point.averageDurationMs,
    ]),
    [],
    ['Trigger type', 'Executions'],
    ...analytics.triggerDistribution.map((trigger) => [
      trigger.triggerType,
      trigger.executions,
    ]),
    [],
    ['Workflow', 'Trigger', 'Executions', 'Success rate (%)', 'Average duration (ms)'],
    ...analytics.topWorkflows.map((workflow) => [
      workflow.name,
      workflow.triggerType,
      workflow.executions,
      workflow.successRate,
      workflow.averageDurationMs,
    ]),
  ];
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `workflow-analytics-${analytics.range}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState<AnalyticsRange>('7d');
  const [analyticsResult, setAnalyticsResult] = useState<{
    range: AnalyticsRange;
    data: AnalyticsSummary;
  } | null>(null);
  const [analyticsError, setAnalyticsError] = useState<{
    range: AnalyticsRange;
    message: string;
  } | null>(null);
  const analytics = analyticsResult?.range === timeRange ? analyticsResult.data : null;
  const errorMessage = analytics === null && analyticsError?.range === timeRange
    ? analyticsError.message
    : null;
  const loading = analytics === null && errorMessage === null;

  useEffect(() => {
    let active = true;

    fetchAnalyticsSummary(timeRange)
      .then((data) => {
        if (active) setAnalyticsResult({ range: timeRange, data });
      })
      .catch((error: unknown) => {
        if (active) {
          setAnalyticsError({
            range: timeRange,
            message: getExecutionErrorMessage(error, 'Unable to load analytics.'),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [timeRange]);

  const noExecutions = analytics?.totalExecutions === 0;
  const hasTimelineData = analytics !== null && analytics.totalExecutions > 0;
  const hasDurationData = analytics !== null && analytics.durationSamples > 0;

  return (
    <div className="fm-analytics-page mx-auto w-full max-w-[1500px] space-y-6 p-4 sm:p-6 xl:p-8">
      <header className="fm-analytics-header flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="fm-analytics-header-icon flex h-6 w-6 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
              <BarChart3 size={14} />
            </span>
            <p className="text-sm font-medium text-brand-emerald">Workflow Intelligence</p>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-fm-text-primary sm:text-3xl tracking-tight">
            Execution Performance &amp; Analytics
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-fm-text-muted">
            Metrics calculated from persisted workflow executions in the selected time range.
          </p>
        </div>

        <div className="fm-analytics-controls flex flex-wrap items-center gap-2">
          <div className="fm-analytics-range-control flex items-center p-1 rounded-xl bg-bg-card border border-border-default text-xs font-semibold">
            {TIME_RANGES.map((range) => (
              <button
                key={range.id}
                type="button"
                aria-pressed={timeRange === range.id}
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
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={loading || analytics === null}
            onClick={() => analytics && exportAnalytics(analytics)}
          >
            <Download size={15} />
            Export
          </Button>
        </div>
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="fm-analytics-error flex items-start gap-2 rounded-xl border border-status-error/30 bg-status-error/10 p-4 text-sm text-status-error"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>Analytics could not be loaded: {errorMessage}</span>
        </div>
      )}

      <section className="fm-analytics-metrics grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="fm-analytics-metric-card fm-analytics-metric-total rounded-2xl border border-border-default bg-bg-card p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-fm-text-muted mb-3">
            <span>Total Executions</span>
            <Zap size={14} className="text-brand-mint" />
          </div>
          <p className="text-3xl font-extrabold text-fm-text-primary tracking-tight font-mono">
            {loading ? '—' : analytics?.totalExecutions.toLocaleString() ?? '—'}
          </p>
          <p className="text-xs text-fm-text-muted mt-1">
            {noExecutions ? 'No executions in this range' : `Recorded in the selected ${timeRange} range`}
          </p>
        </div>

        <div className="fm-analytics-metric-card fm-analytics-metric-success rounded-2xl border border-border-default bg-bg-card p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-fm-text-muted mb-3">
            <span>Reliability Rate</span>
            <CheckCircle2 size={14} className="text-status-success" />
          </div>
          <p className="text-3xl font-extrabold text-status-success tracking-tight font-mono">
            {loading ? '—' : formatRate(analytics?.successRate ?? null)}
          </p>
          <p className="text-xs text-fm-text-muted mt-1">
            {analytics
              ? `${analytics.successfulExecutions.toLocaleString()} successful of ${
                  (analytics.successfulExecutions + analytics.failedExecutions).toLocaleString()
                } completed or failed`
              : 'Based on completed and failed executions'}
          </p>
        </div>

        <div className="fm-analytics-metric-card fm-analytics-metric-failed rounded-2xl border border-border-default bg-bg-card p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-fm-text-muted mb-3">
            <span>Failed Executions</span>
            <AlertCircle size={14} className="text-status-error" />
          </div>
          <p className="text-3xl font-extrabold text-status-error tracking-tight font-mono">
            {loading ? '—' : analytics?.failedExecutions.toLocaleString() ?? '—'}
          </p>
          <p className="text-xs text-fm-text-muted mt-1">Failed workflow executions in this range</p>
        </div>

        <div className="fm-analytics-metric-card fm-analytics-metric-duration rounded-2xl border border-border-default bg-bg-card p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-fm-text-muted mb-3">
            <span>Avg Execution Duration</span>
            <Clock size={14} className="text-brand-mint" />
          </div>
          <p className="text-3xl font-extrabold text-fm-text-primary tracking-tight font-mono">
            {loading ? '—' : formatDuration(analytics?.averageDurationMs ?? null)}
          </p>
          <p className="text-xs text-fm-text-muted mt-1">
            {analytics
              ? `Based on ${analytics.durationSamples.toLocaleString()} finished executions`
              : 'Calculated from finished executions'}
          </p>
        </div>
      </section>

      <section className="fm-analytics-panel fm-analytics-volume-panel rounded-2xl border border-border-default bg-bg-card p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border-default pb-4">
          <div>
            <h2 className="text-base font-bold text-fm-text-primary flex items-center gap-2">
              <Zap size={18} className="text-brand-emerald" />
              Throughput &amp; Execution Volume Trend
            </h2>
            <p className="text-xs text-fm-text-muted mt-0.5">
              Recorded executions by outcome for the selected time range.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-fm-text-secondary">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-emerald" />
              Successful
            </span>
            <span className="flex items-center gap-1.5 text-fm-text-secondary">
              <span className="w-2.5 h-2.5 rounded-full bg-status-error" />
              Failed
            </span>
            <span className="flex items-center gap-1.5 text-fm-text-secondary">
              <span className="w-2.5 h-2.5 rounded-full bg-fm-text-muted" />
              Other statuses
            </span>
          </div>
        </div>

        <div className="fm-analytics-chart h-72 w-full">
          {loading ? (
            <EmptyChart>Loading analytics...</EmptyChart>
          ) : errorMessage ? (
            <EmptyChart>Analytics are unavailable.</EmptyChart>
          ) : !hasTimelineData ? (
            <EmptyChart>No executions in the selected time range.</EmptyChart>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.timeline} margin={{ top: 10, right: 10, bottom: 0, left: -15 }}>
                <defs>
                  <linearGradient id="volSuccess" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="volFailed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FB7185" stopOpacity={0.34} />
                    <stop offset="100%" stopColor="#FB7185" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatTimelineLabel}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tickFormatter={(value: number) => value.toLocaleString()}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<VolumeTooltip />} />
                <Area type="monotone" dataKey="successful" stroke="#8B5CF6" fill="url(#volSuccess)" strokeWidth={2} />
                <Area type="monotone" dataKey="failed" stroke="#FB7185" fill="url(#volFailed)" strokeWidth={2} />
                <Area type="monotone" dataKey="other" stroke="#22D3EE" fill="#22D3EE" fillOpacity={0.12} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="fm-analytics-panel fm-analytics-duration-panel rounded-2xl border border-border-default bg-bg-card p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-fm-text-primary flex items-center gap-2">
              <Clock size={17} className="text-brand-mint" />
              Average Execution Duration
            </h3>
            <p className="text-xs text-fm-text-muted mt-0.5">
              Mean duration of finished executions per time bucket.
            </p>
          </div>

          <div className="fm-analytics-chart h-56 w-full">
            {loading ? (
              <EmptyChart>Loading analytics...</EmptyChart>
            ) : errorMessage ? (
              <EmptyChart>Analytics are unavailable.</EmptyChart>
            ) : !hasDurationData ? (
              <EmptyChart>No finished executions with recorded duration in this range.</EmptyChart>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.timeline} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatTimelineLabel}
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tickFormatter={(value: number) => (
                      value >= 1000 ? `${(value / 1000).toFixed(1)}s` : `${value}ms`
                    )}
                    tick={{ fill: '#94A3B8', fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    width={58}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#141d33',
                      border: '1px solid rgba(148, 163, 184, 0.2)',
                      borderRadius: '12px',
                      color: '#f3f5ff',
                      boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
                    }}
                    labelStyle={{ color: '#aab6d0', marginBottom: 4 }}
                    itemStyle={{ color: '#22d3ee', fontSize: 12 }}
                    formatter={(value) => [`${value ?? '—'} ms`, 'Average duration']}
                    labelFormatter={formatTimelineLabel}
                  />
                  <Bar dataKey="averageDurationMs" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="fm-analytics-panel fm-analytics-triggers-panel rounded-2xl border border-border-default bg-bg-card p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-fm-text-primary flex items-center gap-2">
              <Layers size={17} className="text-brand-emerald" />
              Trigger Distribution
            </h3>
            <p className="text-xs text-fm-text-muted mt-0.5">
              Persisted execution records grouped by their recorded trigger type.
            </p>

            <div className="mt-6 space-y-4">
              {loading ? (
                <p className="text-sm text-fm-text-muted">Loading analytics...</p>
              ) : errorMessage ? (
                <p className="text-sm text-fm-text-muted">Analytics are unavailable.</p>
              ) : !analytics?.triggerDistribution.length ? (
                <p className="text-sm text-fm-text-muted">No trigger data in the selected time range.</p>
              ) : (
                analytics.triggerDistribution.map((trigger) => {
                  const percentage = analytics.totalExecutions > 0
                    ? (trigger.executions / analytics.totalExecutions) * 100
                    : 0;
                  return (
                    <div key={trigger.triggerType}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-fm-text-secondary font-medium">
                          {formatTrigger(trigger.triggerType)}
                        </span>
                        <span className="font-mono text-brand-mint font-bold">
                          {percentage.toFixed(1)}% ({trigger.executions.toLocaleString()} executions)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-bg-elevated overflow-hidden">
                        <div
                          className="fm-analytics-trigger-progress h-full bg-brand-emerald rounded-full"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-border-default/70 mt-6 text-xs text-fm-text-muted">
            Distribution is based only on executions recorded in this range.
          </div>
        </div>
      </section>

      <section className="fm-analytics-panel fm-analytics-rankings-panel rounded-2xl border border-border-default bg-bg-card overflow-hidden shadow-sm">
        <div className="border-b border-border-default px-5 py-4">
          <h2 className="text-base font-bold text-fm-text-primary">
            Pipeline Performance Rankings
          </h2>
          <p className="text-xs text-fm-text-muted mt-0.5">
            Top workflows ranked by recorded executions in the selected range.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="fm-analytics-table w-full text-left text-sm">
            <thead className="border-b border-border-default bg-bg-elevated/40 text-xs font-semibold uppercase tracking-wider text-fm-text-muted select-none">
              <tr>
                <th className="px-5 py-3.5">Pipeline</th>
                <th className="px-4 py-3.5">Trigger</th>
                <th className="px-4 py-3.5 font-mono">Runs</th>
                <th className="px-4 py-3.5 font-mono">Success Rate</th>
                <th className="px-4 py-3.5 font-mono">Avg Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/50 text-xs">
              {loading || errorMessage || !analytics?.topWorkflows.length ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-fm-text-muted">
                    {loading
                      ? 'Loading analytics...'
                      : errorMessage
                        ? 'Analytics are unavailable.'
                        : 'No workflow executions in the selected time range.'}
                  </td>
                </tr>
              ) : (
                analytics.topWorkflows.map((workflow) => (
                  <tr key={workflow.id} className="fm-analytics-row hover:bg-bg-elevated/35 transition-colors">
                    <td className="px-5 py-3.5 font-semibold text-fm-text-primary">
                      <span className="flex items-center gap-2">
                        <Zap size={14} className="text-brand-emerald" />
                        {workflow.name}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-fm-text-muted">
                      {formatTrigger(workflow.triggerType)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-fm-text-secondary">
                      {workflow.executions.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-status-success font-semibold">
                      {formatRate(workflow.successRate)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-brand-mint">
                      {formatDuration(workflow.averageDurationMs)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
