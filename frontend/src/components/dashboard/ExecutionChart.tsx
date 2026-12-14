import { motion } from 'framer-motion';
import { AlertCircle, BarChart3, Inbox } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import type { ExecutionDataPoint } from '@/types/dashboard';

interface ExecutionChartProps {
  data: ExecutionDataPoint[];
  isLoading: boolean;
  error?: string | null;
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-bg-elevated border border-border-default px-3.5 py-2.5 shadow-xl">
      <p className="text-xs text-fm-text-muted mb-1.5">{label}</p>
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

export default function ExecutionChart({ data, isLoading, error }: ExecutionChartProps) {
  if (isLoading) {
    return (
      <section className="fm-dash-panel fm-dash-execution-chart rounded-2xl bg-bg-card border border-border-default p-5" aria-labelledby="workflow-executions-title">
        <div className="flex items-center gap-2 mb-5">
          <BarChart3 size={18} className="text-brand-emerald" aria-hidden="true" />
          <h2 id="workflow-executions-title" className="text-base font-semibold text-fm-text-primary">Workflow Executions</h2>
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
          <h2 id="workflow-executions-title" className="text-base font-semibold text-fm-text-primary">Workflow Executions</h2>
        </div>
        {!error && data.length > 0 && (
          <div className="fm-dash-execution-legend" aria-label="Chart legend">
            <span><i className="fm-dash-legend-success" />Successful</span>
            <span><i className="fm-dash-legend-failed" />Failed</span>
          </div>
        )}
      </div>

      {error ? (
        <div className="fm-dash-execution-chart-state" role="alert">
          <div className="fm-dash-execution-state-icon fm-dash-execution-state-error">
            <AlertCircle size={21} />
          </div>
          <p>{error}</p>
        </div>
      ) : data.length === 0 ? (
        <div className="fm-dash-execution-chart-state" role="status">
          <div className="w-12 h-12 rounded-2xl bg-bg-elevated flex items-center justify-center mb-3">
            <Inbox size={20} className="text-fm-text-muted" />
          </div>
          <p className="text-sm text-fm-text-muted">No execution data available yet</p>
        </div>
      ) : (
        <div className="fm-dash-execution-chart-plot" role="group" aria-label="Successful and failed workflow executions by date">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart accessibilityLayer data={data} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
              <defs>
                <linearGradient id="successGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.36} />
                  <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="failGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F87171" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#F87171" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="date" tick={{ fill: '#AAB6D0', fontSize: 12 }} tickLine={false} axisLine={false} tickMargin={10} minTickGap={20} />
              <YAxis width={38} tick={{ fill: '#AAB6D0', fontSize: 12 }} tickLine={false} axisLine={false} tickMargin={8} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="successful" stroke="#A78BFA" fill="url(#successGrad)" strokeWidth={2.5} dot={{ r: 2.5, fill: '#A78BFA', strokeWidth: 0 }} activeDot={{ r: 5, strokeWidth: 2, stroke: '#0E1527' }} />
              <Area type="monotone" dataKey="failed" stroke="#FB7185" fill="url(#failGrad)" strokeWidth={2.5} dot={{ r: 2.5, fill: '#FB7185', strokeWidth: 0 }} activeDot={{ r: 5, strokeWidth: 2, stroke: '#0E1527' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </motion.section>
  );
}
