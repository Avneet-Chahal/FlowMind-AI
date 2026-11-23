import { motion } from 'framer-motion';
import { BarChart3, Inbox } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import type { ExecutionDataPoint } from '@/types/dashboard';

interface ExecutionChartProps {
  data: ExecutionDataPoint[];
  isLoading: boolean;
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

export default function ExecutionChart({ data, isLoading }: ExecutionChartProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl bg-bg-card border border-border-default p-5">
        <div className="h-5 w-48 bg-bg-elevated rounded animate-pulse mb-6" />
        <div className="h-56 bg-bg-elevated rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.35 }}
      className="rounded-2xl bg-bg-card border border-border-default p-5"
    >
      <div className="flex items-center gap-2 mb-5">
        <BarChart3 size={18} className="text-brand-emerald" />
        <h2 className="text-base font-semibold text-fm-text-primary">Workflow Executions</h2>
      </div>

      {data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="w-12 h-12 rounded-2xl bg-bg-elevated flex items-center justify-center mb-3">
            <Inbox size={20} className="text-fm-text-muted" />
          </div>
          <p className="text-sm text-fm-text-muted">No execution data available yet</p>
        </div>
      ) : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="successGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="failGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F87171" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#F87171" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,185,129,0.08)" />
              <XAxis dataKey="date" tick={{ fill: '#6B8071', fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: '#6B8071', fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="successful" stroke="#10B981" fill="url(#successGrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="failed" stroke="#F87171" fill="url(#failGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </motion.div>
  );
}
