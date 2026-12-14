import { useState } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  Ban,
  Clock,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  Zap,
  RotateCcw,
  Layers,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import Button from '@/components/common/Button';
import type { WorkflowExecution, NodeExecutionResult } from '@/types/execution';
import {
  getWorkflowNodeTypeDisplayLabel,
  isSupportedWorkflowNodeType,
} from '@/services/workflowNodeTypes.js';

interface ExecutionResultsPanelProps {
  execution: WorkflowExecution;
  onClose: () => void;
  onCancel: () => void;
  onRerun: () => void;
}

const statusConfig = {
  RUNNING: {
    label: 'Running',
    badge: 'bg-brand-emerald/15 text-brand-mint border-brand-emerald/30',
    icon: Loader2,
    iconColor: 'text-brand-emerald',
    spinning: true,
  },
  COMPLETED: {
    label: 'Completed',
    badge: 'bg-status-success/15 text-status-success border-status-success/30',
    icon: CheckCircle2,
    iconColor: 'text-status-success',
    spinning: false,
  },
  FAILED: {
    label: 'Failed',
    badge: 'bg-status-error/15 text-status-error border-status-error/30',
    icon: AlertCircle,
    iconColor: 'text-status-error',
    spinning: false,
  },
  CANCELLED: {
    label: 'Cancelled',
    badge: 'bg-status-warning/15 text-status-warning border-status-warning/30',
    icon: Ban,
    iconColor: 'text-status-warning',
    spinning: false,
  },
  PENDING: {
    label: 'Pending',
    badge: 'bg-bg-elevated text-fm-text-muted border-border-default',
    icon: Clock,
    iconColor: 'text-fm-text-muted',
    spinning: false,
  },
};

function JsonViewer({ title, data }: { title: string; data: unknown }) {
  const [copied, setCopied] = useState(false);
  const jsonString = JSON.stringify(data, null, 2);

  function copyToClipboard() {
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="rounded-xl border border-border-default/80 bg-bg-primary/70 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 bg-bg-elevated/40 border-b border-border-default/60">
        <span className="text-[11px] font-mono text-fm-text-muted font-medium">{title}</span>
        <button
          type="button"
          onClick={copyToClipboard}
          className="flex items-center gap-1 text-[11px] text-fm-text-muted hover:text-brand-mint transition-colors p-1"
          title="Copy JSON"
        >
          {copied ? <Check size={12} className="text-brand-mint" /> : <Copy size={12} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 font-mono text-xs text-fm-text-secondary overflow-x-auto max-h-56 scrollbar-thin">
        {jsonString}
      </pre>
    </div>
  );
}

function NodeResultCard({ node }: { node: NodeExecutionResult }) {
  const isSupportedNodeType = isSupportedWorkflowNodeType(node.nodeType);
  const [expanded, setExpanded] = useState(
    node.status === 'FAILED' || node.status === 'RUNNING' || !isSupportedNodeType,
  );
  const cfg = statusConfig[node.status] || statusConfig.PENDING;
  const IconComp = cfg.icon;
  const nodeTypeLabel = getWorkflowNodeTypeDisplayLabel(node.nodeType);

  return (
    <div className="rounded-2xl border border-border-default bg-bg-card transition-all overflow-hidden">
      {/* Node Header Row */}
      <div
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-bg-elevated/40 transition-colors select-none"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-bg-elevated text-xs font-mono text-fm-text-muted font-semibold">
            {node.sequence}
          </span>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-fm-text-primary truncate">
                {node.nodeId}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-bg-elevated text-brand-mint border border-border-default">
                {nodeTypeLabel}
              </span>
            </div>
            <p className="text-xs text-fm-text-muted flex items-center gap-2 mt-0.5">
              <span>Started: {new Date(node.startedAt).toLocaleTimeString()}</span>
              {node.durationMs !== undefined && (
                <>
                  <span>•</span>
                  <span className="font-mono text-brand-mint">{node.durationMs}ms</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.badge}`}>
            <IconComp size={13} className={`${cfg.iconColor} ${cfg.spinning ? 'animate-spin' : ''}`} />
            {cfg.label}
          </span>
          <div className="text-fm-text-muted">
            {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          </div>
        </div>
      </div>

      {/* Expanded Node Details */}
      {expanded && (
        <div className="border-t border-border-default/60 bg-bg-secondary/40 p-4 space-y-3.5">
          {!isSupportedNodeType && (
            <div
              role="alert"
              className="rounded-xl border border-status-warning/30 bg-status-warning/10 p-3 text-xs text-status-warning"
            >
              Unsupported workflow node type: {node.nodeType || '(missing)'}.
            </div>
          )}

          {/* Error Banner if node failed */}
          {node.error && (
            <div className="rounded-xl border border-status-error/30 bg-status-error/10 p-3 text-xs text-status-error flex items-start gap-2.5">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Node execution error</p>
                <p className="mt-0.5 font-mono text-[11px] leading-relaxed">{node.error}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Input Data */}
            <JsonViewer title="Node Input Payload" data={node.input} />

            {/* Output Data */}
            <JsonViewer
              title="Node Output Result"
              data={node.output ?? (node.status === 'RUNNING' ? { status: 'Processing step in real-time…' } : {})}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExecutionResultsPanel({
  execution,
  onClose,
  onCancel,
  onRerun,
}: ExecutionResultsPanelProps) {
  const [activeTab, setActiveTab] = useState<'nodes' | 'raw_io'>('nodes');
  const cfg = statusConfig[execution.status] || statusConfig.PENDING;
  const IconComp = cfg.icon;
  const isRunning = execution.status === 'RUNNING';

  const completedCount = execution.nodeResults.filter((n) => n.status === 'COMPLETED').length;
  const totalCount = execution.nodeResults.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-3 sm:p-5 backdrop-blur-md"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isRunning) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="execution-details-title"
        className="my-auto max-h-[94vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-border-default bg-bg-card shadow-2xl flex flex-col"
      >
        {/* Header Bar */}
        <header className="flex flex-wrap items-center justify-between border-b border-border-default bg-bg-card px-5 py-4 gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-emerald/30 bg-brand-emerald/15 text-brand-mint">
              <Zap size={20} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="execution-details-title" className="text-lg font-bold text-fm-text-primary">
                  {execution.workflowName}
                </h2>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.badge}`}>
                  <IconComp size={13} className={`${cfg.iconColor} ${cfg.spinning ? 'animate-spin' : ''}`} />
                  {cfg.label}
                </span>
              </div>
              <p className="text-xs text-fm-text-muted font-mono mt-0.5">
                Run ID: {execution.id} • Trigger: {execution.triggerType}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isRunning && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onCancel}
                className="border-status-error/40 text-status-error hover:bg-status-error/10 hover:border-status-error"
              >
                <Ban size={15} />
                Cancel Execution
              </Button>
            )}

            {!isRunning && (
              <Button type="button" variant="secondary" size="sm" onClick={onRerun}>
                <RotateCcw size={15} />
                Re-run
              </Button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-fm-text-muted hover:bg-bg-elevated hover:text-fm-text-primary transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* Telemetry Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-5 py-3.5 bg-bg-secondary/60 border-b border-border-default text-xs">
          <div>
            <span className="text-fm-text-muted block">Started At</span>
            <span className="font-mono text-fm-text-primary mt-0.5 block">
              {new Date(execution.startedAt).toLocaleTimeString()}
            </span>
          </div>

          <div>
            <span className="text-fm-text-muted block">Duration</span>
            <span className="font-mono text-brand-mint mt-0.5 block">
              {execution.durationMs !== undefined ? `${execution.durationMs}ms` : '—'}
            </span>
          </div>

          <div>
            <span className="text-fm-text-muted block">Step Progress</span>
            <span className="font-mono text-fm-text-primary mt-0.5 block">
              {completedCount} / {totalCount} Nodes
            </span>
          </div>

          <div>
            <span className="text-fm-text-muted block">Result Status</span>
            <span className="font-mono text-fm-text-primary mt-0.5 block capitalize">
              {execution.status.toLowerCase()}
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-4 px-5 border-b border-border-default bg-bg-card">
          <button
            type="button"
            onClick={() => setActiveTab('nodes')}
            className={`flex items-center gap-2 py-3 text-sm font-medium border-b-2 transition-all cursor-pointer ${
              activeTab === 'nodes'
                ? 'border-brand-emerald text-brand-mint font-semibold'
                : 'border-transparent text-fm-text-muted hover:text-fm-text-primary'
            }`}
          >
            <Layers size={16} />
            Node-by-Node Pipeline ({execution.nodeResults.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('raw_io')}
            className={`flex items-center gap-2 py-3 text-sm font-medium border-b-2 transition-all cursor-pointer ${
              activeTab === 'raw_io'
                ? 'border-brand-emerald text-brand-mint font-semibold'
                : 'border-transparent text-fm-text-muted hover:text-fm-text-primary'
            }`}
          >
            <ArrowRight size={16} />
            Workflow I/O Details
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          {/* Main Error Banner */}
          {execution.error && (
            <div className="rounded-xl border border-status-error/30 bg-status-error/10 p-4 text-xs text-status-error flex items-start gap-3">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm">Execution halted with error</p>
                <p className="mt-1 font-mono text-xs">{execution.error}</p>
              </div>
            </div>
          )}

          {activeTab === 'nodes' ? (
            <div className="space-y-3">
              {execution.nodeResults.map((node) => (
                <NodeResultCard key={node.id} node={node} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <JsonViewer title="Global Workflow Input Payload" data={execution.input} />
              <JsonViewer
                title="Global Workflow Output Result"
                data={execution.output ?? (isRunning ? { status: 'Awaiting node pipeline completion…' } : {})}
              />
            </div>
          )}
        </div>

        {/* Bottom Footer */}
        <footer className="flex items-center justify-between border-t border-border-default px-5 py-3.5 bg-bg-card text-xs text-fm-text-muted">
          <span>Enterprise Workflow Telemetry Engine</span>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close Results
          </Button>
        </footer>
      </div>
    </div>
  );
}
