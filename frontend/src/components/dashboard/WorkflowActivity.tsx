import { motion } from 'framer-motion';
import { Inbox } from 'lucide-react';
import type { WorkflowActivity as WorkflowActivityType } from '@/types/dashboard';

interface WorkflowActivityProps {
  data: WorkflowActivityType[];
  isLoading: boolean;
}

const statusStyles: Record<string, { bg: string; text: string; dot: string }> = {
  completed: { bg: 'bg-status-success/10', text: 'text-status-success', dot: 'bg-status-success' },
  running: { bg: 'bg-status-info/10', text: 'text-status-info', dot: 'bg-status-info' },
  failed: { bg: 'bg-status-error/10', text: 'text-status-error', dot: 'bg-status-error' },
  pending: { bg: 'bg-status-warning/10', text: 'text-status-warning', dot: 'bg-status-warning' },
  cancelled: { bg: 'bg-bg-elevated', text: 'text-fm-text-muted', dot: 'bg-fm-text-muted' },
};

function formatDuration(ms?: number): string {
  if (ms == null || !Number.isFinite(ms)) return '—';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function WorkflowActivity({ data, isLoading }: WorkflowActivityProps) {
  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="fm-dash-panel flex h-full flex-col rounded-2xl bg-bg-card border border-border-default overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-border-default">
          <div className="h-5 w-40 bg-bg-elevated rounded animate-pulse" />
        </div>
        <div className="flex-1 p-5 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-12 bg-bg-elevated rounded-xl animate-pulse" />
          ))}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className="fm-dash-panel flex h-full flex-col rounded-2xl bg-bg-card border border-border-default overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-border-default flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-fm-text-primary">Recent Workflows</h2>
          <p className="mt-1 text-xs text-fm-text-muted">Latest status and execution details across your workflows</p>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-16 px-6">
          <div className="w-14 h-14 rounded-2xl bg-bg-elevated flex items-center justify-center mb-4">
            <Inbox size={24} className="text-fm-text-muted" />
          </div>
          <p className="text-sm font-medium text-fm-text-primary mb-1">No workflow execution history yet</p>
          <p className="text-xs text-fm-text-muted text-center max-w-xs">
            Run a workflow to see its latest status and execution details here.
          </p>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-x-auto">
          <table className="fm-dash-activity-table h-full min-w-[680px] w-full text-sm">
            <caption className="sr-only">Recent workflow execution activity</caption>
            <thead>
              <tr className="border-b border-border-default">
                <th scope="col" className="text-left px-5 py-3 text-xs font-medium text-fm-text-muted uppercase tracking-wider">Workflow</th>
                <th scope="col" className="text-left px-5 py-3 text-xs font-medium text-fm-text-muted uppercase tracking-wider">Latest status</th>
                <th scope="col" className="text-left px-5 py-3 text-xs font-medium text-fm-text-muted uppercase tracking-wider">Last executed</th>
                <th scope="col" className="text-left px-5 py-3 text-xs font-medium text-fm-text-muted uppercase tracking-wider">Duration</th>
                <th scope="col" className="text-right px-5 py-3 text-xs font-medium text-fm-text-muted uppercase tracking-wider">Runs</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => {
                const style = statusStyles[item.status] ?? statusStyles.pending;
                const lastExecutedAt = formatTime(item.triggeredAt);
                return (
                  <tr key={item.id} className="border-b border-border-default/50 hover:bg-bg-elevated/30 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-fm-text-primary">{item.name}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${style.bg} ${style.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                        {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-fm-text-secondary">
                      <time dateTime={item.triggeredAt} title={lastExecutedAt}>{lastExecutedAt}</time>
                    </td>
                    <td className="px-5 py-3.5 text-fm-text-secondary font-mono text-xs">{formatDuration(item.duration)}</td>
                    <td className="px-5 py-3.5 text-right text-fm-text-secondary">{item.executionCount}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}

