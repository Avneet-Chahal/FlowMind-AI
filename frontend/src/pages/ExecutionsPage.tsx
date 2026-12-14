import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  History,
  Search,
  CheckCircle2,
  AlertCircle,
  Ban,
  Clock,
  RotateCcw,
  Zap,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  Copy,
  Check,
  Layers,
  FileText,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';
import type { WorkflowExecution, ExecutionStatus } from '@/types/execution';
import {
  fetchExecutions,
  cancelExecution,
  executeWorkflow,
  getExecutionErrorMessage,
} from '@/services/executionService';
import { isSupportedWorkflowNodeType } from '@/services/workflowNodeTypes.js';
import '@/styles/executions.css';

const statusStyles: Record<
  ExecutionStatus,
  { bg: string; text: string; dot: string; icon: typeof CheckCircle2 }
> = {
  COMPLETED: {
    bg: 'bg-status-success/15 border-status-success/30 text-status-success',
    text: 'text-status-success',
    dot: 'bg-status-success',
    icon: CheckCircle2,
  },
  RUNNING: {
    bg: 'bg-brand-emerald/15 border-brand-emerald/40 text-brand-mint animate-pulse',
    text: 'text-brand-mint',
    dot: 'bg-brand-emerald animate-ping',
    icon: Loader2,
  },
  FAILED: {
    bg: 'bg-status-error/15 border-status-error/30 text-status-error',
    text: 'text-status-error',
    dot: 'bg-status-error',
    icon: AlertCircle,
  },
  CANCELLED: {
    bg: 'bg-status-warning/15 border-status-warning/30 text-status-warning',
    text: 'text-status-warning',
    dot: 'bg-status-warning',
    icon: Ban,
  },
  PENDING: {
    bg: 'bg-bg-elevated border-border-default text-fm-text-muted',
    text: 'text-fm-text-muted',
    dot: 'bg-fm-text-muted',
    icon: Clock,
  },
};

function formatDuration(ms?: number): string {
  if (ms === undefined || ms === null) return '—';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function formatTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

// Drawer Component
function ExecutionDrawer({
  execution,
  onClose,
  onCancel,
  onRerun,
}: {
  execution: WorkflowExecution;
  onClose: () => void;
  onCancel: () => void;
  onRerun: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'nodes' | 'raw_io' | 'logs'>('nodes');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const cfg = statusStyles[execution.status] || statusStyles.PENDING;
  const isRunning = execution.status === 'RUNNING';

  function copyText(key: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  return (
    <div
      className="fm-execution-drawer-overlay fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm transition-all"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isRunning) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="fm-execution-drawer w-full max-w-2xl h-full bg-bg-card border-l border-border-default shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-250"
      >
        {/* Drawer Header */}
        <header className="flex items-start justify-between border-b border-border-default bg-bg-card px-5 py-4 shrink-0">
          <div className="min-w-0 pr-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint shrink-0">
                <Zap size={16} />
              </span>
              <h2 id="drawer-title" className="text-base font-bold text-fm-text-primary truncate">
                {execution.workflowName}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.bg}`}
              >
                <cfg.icon size={11} className={isRunning ? 'animate-spin' : ''} />
                {execution.status}
              </span>
            </div>
            <p className="mt-1 font-mono text-xs text-fm-text-muted truncate">
              ID: {execution.id} · Trigger: {execution.triggerType}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-1.5 text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-elevated transition-colors cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </header>

        {/* Action & Metric Bar */}
        <div className="fm-execution-drawer-stats flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-bg-secondary/70 border-b border-border-default text-xs shrink-0">
          <div className="flex items-center gap-4 text-fm-text-muted">
            <div>
              <span>Started:</span>{' '}
              <span className="font-mono text-fm-text-primary">
                {new Date(execution.startedAt).toLocaleTimeString()}
              </span>
            </div>
            <div>
              <span>Duration:</span>{' '}
              <span className="font-mono text-brand-mint font-semibold">
                {formatDuration(execution.durationMs)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isRunning && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onCancel}
                className="border-status-error/40 text-status-error hover:bg-status-error/15"
              >
                <Ban size={14} />
                Cancel Run
              </Button>
            )}
            {!isRunning && (
              <Button type="button" variant="secondary" size="sm" onClick={onRerun}>
                <RotateCcw size={14} />
                Re-run
              </Button>
            )}
          </div>
        </div>

        {/* Tab Selector */}
        <div className="fm-execution-drawer-tabs flex items-center gap-3 px-5 border-b border-border-default bg-bg-card shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('nodes')}
            className={`py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'nodes'
                ? 'border-brand-emerald text-brand-mint'
                : 'border-transparent text-fm-text-muted hover:text-fm-text-primary'
            }`}
          >
            <Layers size={14} />
            Node Logs ({execution.nodeResults?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('raw_io')}
            className={`py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'raw_io'
                ? 'border-brand-emerald text-brand-mint'
                : 'border-transparent text-fm-text-muted hover:text-fm-text-primary'
            }`}
          >
            <FileText size={14} />
            Payload I/O
          </button>
        </div>

        {/* Tab Content */}
        <div className="fm-execution-drawer-content flex-1 overflow-y-auto p-5 space-y-4">
          {activeTab === 'nodes' ? (
            <div className="space-y-3">
              {(execution.nodeResults || []).length === 0 ? (
                <div className="py-8 text-center text-xs text-fm-text-muted">
                  No individual step logs recorded for this execution.
                </div>
              ) : (
                execution.nodeResults.map((node) => {
                  const nodeCfg = statusStyles[node.status] || statusStyles.PENDING;
                  const NodeIcon = nodeCfg.icon;
                  const nodeRunning = node.status === 'RUNNING';
                  const isSupportedNodeType = isSupportedWorkflowNodeType(node.nodeType);

                  return (
                    <div
                      key={node.id}
                      className="fm-execution-node-card rounded-xl border border-border-default bg-bg-secondary/40 p-3.5 space-y-2.5 transition-colors hover:border-brand-emerald/30"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded bg-bg-elevated text-[11px] font-mono text-fm-text-muted">
                            {node.sequence}
                          </span>
                          <span className="font-semibold text-xs text-fm-text-primary">
                            {node.nodeId}
                          </span>
                          <span className="rounded bg-bg-elevated px-2 py-0.5 text-[10px] font-mono uppercase text-fm-text-muted">
                            {node.nodeType || '(missing)'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[11px] text-fm-text-muted">
                            {formatDuration(node.durationMs)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${nodeCfg.bg}`}
                          >
                            <NodeIcon size={10} className={nodeRunning ? 'animate-spin' : ''} />
                            {node.status}
                          </span>
                        </div>
                      </div>

                      {!isSupportedNodeType && (
                        <div
                          role="alert"
                          className="rounded-lg border border-status-warning/30 bg-status-warning/10 p-2.5 text-xs text-status-warning"
                        >
                          Unsupported workflow node type: {node.nodeType || '(missing)'}.
                        </div>
                      )}

                      {node.error && (
                        <div className="rounded-lg border border-status-error/30 bg-status-error/10 p-2.5 text-xs text-status-error font-mono">
                          {node.error}
                        </div>
                      )}

                      {/* Inputs & Outputs */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <div className="fm-execution-payload rounded-lg border border-border-default bg-bg-primary/60 p-2.5">
                          <div className="flex items-center justify-between mb-1 text-[11px] text-fm-text-muted font-mono">
                            <span>Input</span>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(`in_${node.id}`, JSON.stringify(node.input, null, 2))
                              }
                              className="hover:text-brand-mint p-0.5"
                            >
                              {copiedKey === `in_${node.id}` ? (
                                <Check size={11} className="text-brand-mint" />
                              ) : (
                                <Copy size={11} />
                              )}
                            </button>
                          </div>
                          <pre className="font-mono text-[11px] text-fm-text-secondary overflow-x-auto max-h-28">
                            {JSON.stringify(node.input, null, 2)}
                          </pre>
                        </div>

                        <div className="fm-execution-payload rounded-lg border border-border-default bg-bg-primary/60 p-2.5">
                          <div className="flex items-center justify-between mb-1 text-[11px] text-fm-text-muted font-mono">
                            <span>Output</span>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(`out_${node.id}`, JSON.stringify(node.output, null, 2))
                              }
                              className="hover:text-brand-mint p-0.5"
                            >
                              {copiedKey === `out_${node.id}` ? (
                                <Check size={11} className="text-brand-mint" />
                              ) : (
                                <Copy size={11} />
                              )}
                            </button>
                          </div>
                          <pre className="font-mono text-[11px] text-fm-text-secondary overflow-x-auto max-h-28">
                            {JSON.stringify(
                              node.output ??
                                (node.status === 'RUNNING' ? 'Executing step…' : null),
                              null,
                              2,
                            )}
                          </pre>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="fm-execution-payload rounded-xl border border-border-default bg-bg-primary/70 p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-semibold text-fm-text-primary">
                    Workflow Input Payload
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText('global_input', JSON.stringify(execution.input, null, 2))
                    }
                    className="flex items-center gap-1 text-[11px] text-fm-text-muted hover:text-brand-mint"
                  >
                    {copiedKey === 'global_input' ? (
                      <Check size={12} className="text-brand-mint" />
                    ) : (
                      <Copy size={12} />
                    )}
                    <span>{copiedKey === 'global_input' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="font-mono text-xs text-fm-text-secondary overflow-x-auto max-h-56">
                  {JSON.stringify(execution.input, null, 2)}
                </pre>
              </div>

              <div className="fm-execution-payload rounded-xl border border-border-default bg-bg-primary/70 p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-semibold text-fm-text-primary">
                    Synthesized Workflow Output
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText('global_output', JSON.stringify(execution.output, null, 2))
                    }
                    className="flex items-center gap-1 text-[11px] text-fm-text-muted hover:text-brand-mint"
                  >
                    {copiedKey === 'global_output' ? (
                      <Check size={12} className="text-brand-mint" />
                    ) : (
                      <Copy size={12} />
                    )}
                    <span>{copiedKey === 'global_output' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="font-mono text-xs text-fm-text-secondary overflow-x-auto max-h-56">
                  {JSON.stringify(
                    execution.output ??
                      (isRunning ? { status: 'Processing pipeline…' } : {}),
                    null,
                    2,
                  )}
                </pre>
              </div>

              {execution.error && (
                <div className="fm-execution-terminal-error rounded-xl border border-status-error/30 bg-status-error/10 p-3.5">
                  <span className="font-mono text-xs font-semibold text-status-error block mb-1">
                    Terminal Execution Error
                  </span>
                  <p className="font-mono text-xs text-status-error whitespace-pre-wrap">
                    {execution.error}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ExecutionsPage() {
  const [executions, setExecutions] = useState<WorkflowExecution[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ExecutionStatus>('all');
  const [triggerFilter, setTriggerFilter] = useState<string>('all');
  const [selectedExecution, setSelectedExecution] = useState<WorkflowExecution | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const loadExecutions = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const pageResult = await fetchExecutions({
        page: currentPage - 1,
        size: pageSize,
      });
      setExecutions(pageResult.content);
      setTotalElements(pageResult.totalElements);
      setTotalPages(Math.max(1, pageResult.totalPages));
    } catch (err) {
      setLoadError(getExecutionErrorMessage(err, 'Could not load execution history.'));
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize]);

  useEffect(() => {
    void loadExecutions();
  }, [loadExecutions]);

  // Filtering logic
  const filteredExecutions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return executions.filter((item) => {
      const matchSearch =
        !q ||
        item.workflowName.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.triggerType.toLowerCase().includes(q);

      const matchStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchTrigger = triggerFilter === 'all' || item.triggerType === triggerFilter;

      return matchSearch && matchStatus && matchTrigger;
    });
  }, [executions, search, statusFilter, triggerFilter]);

  async function handleCancelExecution(id: string) {
    try {
      const updated = await cancelExecution(id);
      toast.success('Execution run cancelled.');
      if (selectedExecution?.id === id) {
        setSelectedExecution(updated);
      }
      await loadExecutions();
    } catch (err) {
      toast.error(getExecutionErrorMessage(err, 'Failed to cancel execution.'));
    }
  }

  async function handleRerun(id: string) {
    const target = executions.find((e) => e.id === id);
    if (!target) return;

    try {
      const newExec = await executeWorkflow(target.workflowId, target.input, target.triggerType);
      toast.success('Workflow re-run completed.');
      setSelectedExecution(newExec);
      await loadExecutions();
    } catch (err) {
      toast.error(getExecutionErrorMessage(err, 'Failed to re-run execution.'));
    }
  }

  return (
    <div className="fm-executions-page mx-auto w-full max-w-[1500px] space-y-6 p-4 sm:p-6 xl:p-8">
      {/* Header */}
      <header className="fm-executions-header flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="fm-executions-header-icon flex h-6 w-6 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
              <History size={14} />
            </span>
            <p className="text-sm font-medium text-brand-emerald">Execution History</p>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-fm-text-primary sm:text-3xl tracking-tight">
            Workflow Run Telemetry
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-fm-text-muted">
            Inspect historical executions, observe live run progress, analyze step latency, and
            review payload logs.
          </p>
        </div>

        <div className="fm-executions-header-actions flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void loadExecutions()}
            disabled={isLoading}
          >
            <RotateCcw size={14} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </Button>
        </div>
      </header>

      {/* Error Banner with Retry */}
      {loadError && (
        <div
          role="alert"
          className="fm-executions-error flex items-center justify-between rounded-xl border border-status-error/30 bg-status-error/10 p-3.5 text-xs text-status-error"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void loadExecutions()}
            disabled={isLoading}
          >
            <RotateCcw size={13} />
            Retry
          </Button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <section className="fm-execution-filters rounded-2xl border border-border-default bg-bg-card p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fm-text-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by workflow, run ID, or trigger..."
              className="w-full rounded-xl border border-border-default bg-bg-input py-2.5 pl-10 pr-4 text-sm text-fm-text-primary outline-none transition-colors placeholder:text-fm-text-muted focus:border-brand-emerald"
            />
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | ExecutionStatus);
                setCurrentPage(1);
              }}
              aria-label="Filter by execution status"
              className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2.5 text-sm text-fm-text-secondary outline-none transition-colors focus:border-brand-emerald"
            >
              <option value="all">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="RUNNING">Running</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="PENDING">Pending</option>
            </select>
          </div>

          {/* Trigger Filter */}
          <div>
            <select
              value={triggerFilter}
              onChange={(e) => {
                setTriggerFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by trigger type"
              className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2.5 text-sm text-fm-text-secondary outline-none transition-colors focus:border-brand-emerald"
            >
              <option value="all">All Triggers</option>
              <option value="manual">Manual</option>
              <option value="event">Event</option>
            </select>
          </div>
        </div>
      </section>

      {/* Executions Table */}
      <section className="fm-executions-panel rounded-2xl border border-border-default bg-bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="fm-executions-table w-full text-left text-sm">
            <thead className="border-b border-border-default bg-bg-secondary/60 text-xs font-semibold uppercase tracking-wider text-fm-text-muted">
              <tr>
                <th scope="col" className="px-5 py-3.5">
                  Workflow
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Run ID
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Trigger
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Status
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Started At
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Duration
                </th>
                <th scope="col" className="px-5 py-3.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/60">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={`skel_${idx}`} className="fm-execution-skeleton animate-pulse">
                    <td className="px-5 py-4">
                      <div className="h-4 w-36 bg-bg-elevated rounded" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-24 bg-bg-elevated rounded" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-16 bg-bg-elevated rounded" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-5 w-20 bg-bg-elevated rounded-full" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-28 bg-bg-elevated rounded" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-12 bg-bg-elevated rounded" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="h-6 w-16 bg-bg-elevated rounded ml-auto" />
                    </td>
                  </tr>
                ))
              ) : filteredExecutions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="fm-executions-empty py-14 text-center">
                    <History size={28} className="mx-auto mb-2 opacity-40 text-brand-emerald" />
                    <p className="text-sm font-medium text-fm-text-primary">No executions found</p>
                    <p className="text-xs text-fm-text-muted mt-1">
                      {search || statusFilter !== 'all' || triggerFilter !== 'all'
                        ? 'Try clearing search filters.'
                        : 'Trigger a workflow to begin recording execution history.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredExecutions.map((item) => {
                  const style = statusStyles[item.status] || statusStyles.PENDING;
                  const Icon = style.icon;
                  const isRunning = item.status === 'RUNNING';

                  return (
                    <tr
                      key={item.id}
                      className="fm-execution-row hover:bg-bg-elevated/35 transition-colors cursor-pointer"
                      onClick={() => setSelectedExecution(item)}
                    >
                      {/* Workflow Name */}
                      <td className="px-5 py-4 font-semibold text-fm-text-primary">
                        <div className="flex items-center gap-2">
                          <Zap size={14} className="text-brand-emerald shrink-0" />
                          <span className="truncate max-w-[200px] sm:max-w-xs">
                            {item.workflowName}
                          </span>
                        </div>
                      </td>

                      {/* Execution ID */}
                      <td className="px-4 py-4 font-mono text-xs text-brand-mint">
                        {item.id}
                      </td>

                      {/* Trigger Type */}
                      <td className="px-4 py-4 text-xs">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-bg-elevated border border-border-default text-fm-text-secondary capitalize">
                          {item.triggerType}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${style.bg}`}
                        >
                          <Icon size={12} className={isRunning ? 'animate-spin' : ''} />
                          {item.status}
                        </span>
                      </td>

                      {/* Start Time */}
                      <td className="px-4 py-4 text-xs text-fm-text-muted font-mono whitespace-nowrap">
                        {formatTimestamp(item.startedAt)}
                      </td>

                      {/* Duration */}
                      <td className="px-4 py-4 text-xs font-mono text-fm-text-primary">
                        {formatDuration(item.durationMs)}
                      </td>

                      {/* Actions */}
                      <td
                        className="px-5 py-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedExecution(item)}
                            className="p-1.5 rounded-lg text-fm-text-muted hover:text-brand-mint hover:bg-bg-elevated transition-colors"
                            title="Inspect Run Logs"
                          >
                            <Eye size={16} />
                          </button>

                          {isRunning ? (
                            <button
                              type="button"
                              onClick={() => void handleCancelExecution(item.id)}
                              className="p-1.5 rounded-lg text-status-error hover:bg-status-error/15 transition-colors"
                              title="Cancel Execution"
                            >
                              <Ban size={16} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleRerun(item.id)}
                              className="p-1.5 rounded-lg text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-elevated transition-colors"
                              title="Re-run Workflow"
                            >
                              <RotateCcw size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="fm-executions-pagination flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border-default px-5 py-3.5 bg-bg-secondary/40 text-xs text-fm-text-muted">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="rounded-lg border border-border-default bg-bg-input px-2 py-1 text-fm-text-primary outline-none focus:border-brand-emerald"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span>
              Showing {totalElements === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, totalElements)} of {totalElements} executions
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1 || isLoading}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-border-default text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-elevated disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="font-mono text-fm-text-primary">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages || isLoading}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-border-default text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-elevated disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* Execution Details Drawer */}
      {selectedExecution && (
        <ExecutionDrawer
          execution={selectedExecution}
          onClose={() => setSelectedExecution(null)}
          onCancel={() => void handleCancelExecution(selectedExecution.id)}
          onRerun={() => void handleRerun(selectedExecution.id)}
        />
      )}
    </div>
  );
}
