import { motion } from 'framer-motion';
import { Workflow, Bot, FileText, Zap, Clock, Inbox } from 'lucide-react';
import type { ActivityEvent } from '@/types/dashboard';

interface ActivityTimelineProps {
  data: ActivityEvent[];
  isLoading: boolean;
}

const typeConfig: Record<string, { icon: typeof Workflow; color: string }> = {
  workflow_created: { icon: Workflow, color: '#10B981' },
  agent_configured: { icon: Bot, color: '#34D399' },
  document_uploaded: { icon: FileText, color: '#6EE7B7' },
  workflow_executed: { icon: Zap, color: '#059669' },
};

function timeAgo(iso: string): string {
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  } catch { return ''; }
}

export default function ActivityTimeline({ data, isLoading }: ActivityTimelineProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl bg-bg-card border border-border-default p-5">
        <div className="h-5 w-36 bg-bg-elevated rounded animate-pulse mb-5" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-bg-elevated animate-pulse flex-shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-4 w-3/4 bg-bg-elevated rounded animate-pulse" />
                <div className="h-3 w-1/2 bg-bg-elevated rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.4 }}
      className="rounded-2xl bg-bg-card border border-border-default p-5"
    >
      <div className="flex items-center gap-2 mb-5">
        <Clock size={18} className="text-brand-mint" />
        <h2 className="text-base font-semibold text-fm-text-primary">Recent Activity</h2>
      </div>

      {data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10">
          <div className="w-12 h-12 rounded-2xl bg-bg-elevated flex items-center justify-center mb-3">
            <Inbox size={20} className="text-fm-text-muted" />
          </div>
          <p className="text-sm text-fm-text-muted">No recent activity</p>
          <p className="text-xs text-fm-text-muted mt-1">Activity will appear here as you use FlowMind AI.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {data.map((event, i) => {
            const cfg = typeConfig[event.type] ?? typeConfig.workflow_created;
            const IconComp = cfg.icon;
            return (
              <div key={event.id} className="flex gap-3">
                <div className="relative flex-shrink-0">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ background: `${cfg.color}15` }}
                  >
                    <IconComp size={16} style={{ color: cfg.color }} />
                  </div>
                  {i < data.length - 1 && (
                    <div className="absolute top-9 left-1/2 -translate-x-1/2 w-px h-5 bg-border-default" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-fm-text-primary leading-tight">{event.title}</p>
                  <p className="text-xs text-fm-text-muted mt-0.5">{event.description}</p>
                  <p className="text-xs text-fm-text-muted mt-1">{timeAgo(event.timestamp)}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
