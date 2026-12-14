import { motion } from 'framer-motion';
import { AlertCircle, BarChart3, Inbox, RotateCw } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import type { ExecutionAnalyticsRange, ExecutionDataPoint } from '@/types/dashboard';

interface ExecutionChartProps {
  data: ExecutionDataPoint[];
  isLoading: boolean;
  error?: string | null;
  range: ExecutionAnalyticsRange;
  onRangeChange: (range: ExecutionAnalyticsRange) => void;
  onRetry: () => void;
}

function formatExecutionDate(value: string, detailed = false): string {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, detailed
    ? { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }
    : { month: 'short', day: 'numeric' });
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-bg-elevated border border-border-default px-3.5 py-2.5 shadow-xl">
      <p className="text-xs text-fm-text-muted mb-1.5">
        {label ? formatExecutionDate(label, true) : ''}
      </p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-xs">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-fm-text-secondary capitalize">{p.name}:</span>
          <span className="text-fm-text-primary font-medium">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

export default function ExecutionChart({
  data,
  isLoading,
  error,
  range,
  onRangeChange,
  onRetry,
}: ExecutionChartProps) {
  const hasExecutionData = data.some((point) => point.successful > 0 || point.failed > 0);
  const rangeLabel = range === '7d' ? '7 days' : range === '90d' ? '90 days' : '30 days';
  const rangeControls = (
    <div className="fm-dash-range-control" role="group" aria-label="Execution chart date range">
      {(['7d', '30d', '90d'] as const).map((option) => (
        <button
          type="button"
          key={option}
          aria-pressed={range === option}
          onClick={() => onRangeChange(option)}
          className={range === option ? 'is-selected' : ''}
        >
          {option.replace('d', ' days')}
        </button>
      ))}
    </div>
  );

  if (isLoading) {
    return (
      <section className="fm-dash-panel fm-dash-execution-chart rounded-2xl bg-bg-card border border-border-default p-5" aria-labelledby="workflow-executions-title">
        <div className="fm-dash-execution-chart-heading">
          <div className="flex items-center gap-2">
            <BarChart3 size={18} className="text-brand-emerald" aria-hidden="true" />
            <div>
              <h2 id="workflow-executions-title" className="text-base font-semibold text-fm-text-primary">Workflow Executions</h2>
              <p className="mt-0.5 text-xs text-fm-text-muted">Daily totals · last {rangeLabel}</p>
            </div>
          </div>
          {rangeControls}
        </div>
        <div className="fm-dash-execution-chart-plot bg-bg-elevated rounded-xl animate-pulse" role="status" aria-label="Loading workflow execution data" />
      </section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.35 }}
      className="fm-dash-panel fm-dash-execution-chart rounded-2xl bg-bg-card border border-border-default p-5"
      aria-labelledby="workflow-executions-title"
    >
      <div className="fm-dash-execution-chart-heading">
        <div className="flex items-center gap-2">
          <BarChart3 size={18} className="text-brand-emerald" aria-hidden="true" />
          <div>
            <h2 id="workflow-executions-title" className="text-base font-semibold text-fm-text-primary">Workflow Executions</h2>
            <p className="mt-0.5 text-xs text-fm-text-muted">Daily totals · last {rangeLabel}</p>
          </div>
        </div>
        <div className="fm-dash-execution-chart-actions">
          {rangeControls}
          {hasExecutionData && (
            <div className="fm-dash-execution-legend" aria-label="Chart legend">
              <span><i className="fm-dash-legend-success" />Successful</span>
              <span><i className="fm-dash-legend-failed" />Failed</span>
            </div>
          )}
          </div>
      </div>

      {error && data.length === 0 ? (
        <div className="fm-dash-execution-chart-state" role="alert">
          <div className="fm-dash-execution-state-icon fm-dash-execution-state-error">
            <AlertCircle size={21} />
          </div>
          <p>{error}</p>
          <button type="button" className="fm-dash-chart-retry" onClick={onRetry}>
            <RotateCw size={13} /> Retry
          </button>
        </div>
      ) : (
        <>
          {error && (
            <p className="mb-3 text-xs text-status-warning" role="status">
              Latest refresh failed; showing the last loaded results.
            </p>
          )}
          {!hasExecutionData ? (
            <div className="fm-dash-execution-chart-state" role="status">
              <div className="w-12 h-12 rounded-2xl bg-bg-elevated flex items-center justify-center mb-3">
                <Inbox size={20} className="text-fm-text-muted" />
              </div>
              <p className="text-sm font-medium text-fm-text-primary">No successful or failed executions in the last {rangeLabel}</p>
              <p className="text-xs text-fm-text-muted">Run a workflow to see its results here.</p>
            </div>
          ) : (
            <div className="fm-dash-execution-chart-plot" role="group" aria-label={`Successful and failed workflow executions over the last ${rangeLabel}`}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart accessibilityLayer data={data} margin={{ top: 8, right: 12, bottom: 18, left: 8 }}>
                  <defs>
                    <linearGradient id="successGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#60A5FA" stopOpacity={0.24} />
                      <stop offset="100%" stopColor="#60A5FA" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="failGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FB7185" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#FB7185" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 5" stroke="rgba(148,163,184,0.12)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#AAB6D0', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                    minTickGap={24}
                    tickFormatter={(value: string) => formatExecutionDate(value)}
                    label={{ value: 'Date', position: 'insideBottom', offset: -8, fill: '#8290ad', fontSize: 11 }}
                  />
                  <YAxis
                    width={48}
                    tick={{ fill: '#AAB6D0', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    allowDecimals={false}
                    label={{ value: 'Executions', position: 'insideLeft', angle: -90, fill: '#8290ad', fontSize: 11 }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="successful" name="Successful" stroke="#60A5FA" fill="url(#successGrad)" strokeWidth={2} dot={{ r: 2, fill: '#60A5FA', strokeWidth: 0 }} activeDot={{ r: 4, strokeWidth: 2, stroke: '#0E1527' }} />
                  <Area type="monotone" dataKey="failed" name="Failed" stroke="#FB7185" fill="url(#failGrad)" strokeWidth={2} dot={{ r: 2, fill: '#FB7185', strokeWidth: 0 }} activeDot={{ r: 4, strokeWidth: 2, stroke: '#0E1527' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}
    </motion.section>
  );
}
