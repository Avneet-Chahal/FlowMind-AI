import { useState, useMemo } from 'react';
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
  Trash2,
  Play,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';
import type { WorkflowExecution, ExecutionStatus } from '@/types/execution';

// Realistic mock execution records
const INITIAL_EXECUTIONS: WorkflowExecution[] = [
  {
    id: 'exec_w7k291',
    workflowId: 'wf_1',
    workflowName: 'Weekly Telemetry Digest',
    status: 'COMPLETED',
    triggerType: 'schedule',
    startedAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    finishedAt: new Date(Date.now() - 1000 * 60 * 12 + 1420).toISOString(),
    durationMs: 1420,
    input: {
      scheduleId: 'cron_weekly_00',
      timeRange: 'last_7_days',
      aggregateMetrics: ['latency_p99', 'error_rate', 'active_sessions'],
      destinationChannel: '#telemetry-ops',
    },
    output: {
      reportId: 'rep_90218',
      summaryGenerated: true,
      dataPointsAggregated: 14250,
      deliveryStatus: 'delivered_to_slack',
    },
    nodeResults: [
      {
        id: 'node_1_w7k291',
        nodeId: 'cron-trigger-evaluator',
        nodeType: 'trigger',
        sequence: 1,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 12 + 65).toISOString(),
        durationMs: 65,
        input: { cron: '0 0 * * 1', event: 'tick' },
        output: { valid: true, timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString() },
      },
      {
        id: 'node_2_w7k291',
        nodeId: 'metric-store-query',
        nodeType: 'retrieval',
        sequence: 2,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 12 + 70).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 12 + 480).toISOString(),
        durationMs: 410,
        input: { metrics: ['latency_p99', 'error_rate'], range: '7d' },
        output: { p99Ms: 42.8, errorPercentage: 0.04, pointsCount: 14250 },
      },
      {
        id: 'node_3_w7k291',
        nodeId: 'gemini-digest-synthesizer',
        nodeType: 'llm',
        sequence: 3,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 12 + 490).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 12 + 1280).toISOString(),
        durationMs: 790,
        input: { model: 'gemini-1.5-pro', tone: 'executive' },
        output: { tokensUsed: 462, markdown: 'Weekly telemetry demonstrates 99.96% uptime with nominal latency.' },
      },
      {
        id: 'node_4_w7k291',
        nodeId: 'slack-announcer',
        nodeType: 'action',
        sequence: 4,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 12 + 1290).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 12 + 1420).toISOString(),
        durationMs: 130,
        input: { channel: '#telemetry-ops' },
        output: { delivered: true, messageTs: '1732408320.001' },
      },
    ],
  },
  {
    id: 'exec_p4m882',
    workflowId: 'wf_2',
    workflowName: 'Customer Onboarding Agent',
    status: 'RUNNING',
    triggerType: 'webhook',
    startedAt: new Date(Date.now() - 1000 * 45).toISOString(),
    finishedAt: null,
    input: {
      customerId: 'cust_alpha_09',
      plan: 'enterprise_tier',
      domain: 'alpha.io',
      adminUser: 'ops@alpha.io',
    },
    output: null,
    nodeResults: [
      {
        id: 'node_1_p4m882',
        nodeId: 'webhook-validator',
        nodeType: 'trigger',
        sequence: 1,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 45).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 45 + 40).toISOString(),
        durationMs: 40,
        input: { signature: 'hmac_sha256_verified' },
        output: { valid: true },
      },
      {
        id: 'node_2_p4m882',
        nodeId: 'tenant-provisioning',
        nodeType: 'action',
        sequence: 2,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 45 + 45).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 45 + 920).toISOString(),
        durationMs: 875,
        input: { tenantId: 'alpha-io', region: 'us-east-1' },
        output: { clusterAllocated: 'cluster-pod-04', ready: true },
      },
      {
        id: 'node_3_p4m882',
        nodeId: 'vector-index-initializer',
        nodeType: 'retrieval',
        sequence: 3,
        status: 'RUNNING',
        startedAt: new Date(Date.now() - 1000 * 25).toISOString(),
        finishedAt: null,
        input: { collection: 'alpha_tenant_base', dimensions: 768 },
        output: null,
      },
      {
        id: 'node_4_p4m882',
        nodeId: 'welcome-email-dispatcher',
        nodeType: 'action',
        sequence: 4,
        status: 'PENDING',
        startedAt: new Date(Date.now() - 1000 * 20).toISOString(),
        finishedAt: null,
        input: { to: 'ops@alpha.io', template: 'enterprise_welcome' },
        output: null,
      },
    ],
  },
  {
    id: 'exec_b9x114',
    workflowId: 'wf_3',
    workflowName: 'Document Vector Ingestion',
    status: 'FAILED',
    triggerType: 'manual',
    startedAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    finishedAt: new Date(Date.now() - 1000 * 60 * 45 + 2150).toISOString(),
    durationMs: 2150,
    input: {
      fileUrl: 's3://flowmind-vault/incoming/q3_earnings_encrypted.pdf',
      ocrEnabled: true,
      chunkSize: 500,
    },
    output: null,
    error: 'PDFParserException: File is password protected or corrupted. Extractor aborted.',
    nodeResults: [
      {
        id: 'node_1_b9x114',
        nodeId: 's3-fetcher',
        nodeType: 'trigger',
        sequence: 1,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 45 + 350).toISOString(),
        durationMs: 350,
        input: { path: 'q3_earnings_encrypted.pdf' },
        output: { sizeBytes: 4210400, mime: 'application/pdf' },
      },
      {
        id: 'node_2_b9x114',
        nodeId: 'pdf-chunk-extractor',
        nodeType: 'transformation',
        sequence: 2,
        status: 'FAILED',
        startedAt: new Date(Date.now() - 1000 * 60 * 45 + 360).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 45 + 2150).toISOString(),
        durationMs: 1790,
        input: { ocr: true },
        output: null,
        error: 'SecurityException: PDF standard encryption flag active. Password required.',
      },
      {
        id: 'node_3_b9x114',
        nodeId: 'embedding-encoder',
        nodeType: 'retrieval',
        sequence: 3,
        status: 'CANCELLED',
        startedAt: new Date(Date.now() - 1000 * 60 * 45 + 2150).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 45 + 2150).toISOString(),
        input: {},
        output: null,
        error: 'Skipped because upstream node failed.',
      },
    ],
  },
  {
    id: 'exec_z3c704',
    workflowId: 'wf_4',
    workflowName: 'Security Vulnerability Scan',
    status: 'COMPLETED',
    triggerType: 'schedule',
    startedAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    finishedAt: new Date(Date.now() - 1000 * 60 * 120 + 3820).toISOString(),
    durationMs: 3820,
    input: {
      targetRepository: 'flowmind-platform/core-api',
      branch: 'main',
      severityThreshold: 'medium',
    },
    output: {
      vulnerabilitiesDetected: 0,
      dependenciesScanned: 248,
      complianceStatus: 'SOC2_READY',
    },
    nodeResults: [
      {
        id: 'node_1_z3c704',
        nodeId: 'scheduler-trigger',
        nodeType: 'trigger',
        sequence: 1,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 120 + 50).toISOString(),
        durationMs: 50,
        input: { job: 'nightly_cve_scan' },
        output: { triggered: true },
      },
      {
        id: 'node_2_z3c704',
        nodeId: 'dependency-tree-crawler',
        nodeType: 'transformation',
        sequence: 2,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 120 + 60).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 120 + 1200).toISOString(),
        durationMs: 1140,
        input: { repo: 'flowmind-platform/core-api' },
        output: { lockfiles: ['pom.xml', 'package-lock.json'], packages: 248 },
      },
      {
        id: 'node_3_z3c704',
        nodeId: 'cve-database-matcher',
        nodeType: 'retrieval',
        sequence: 3,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 120 + 1210).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 120 + 3400).toISOString(),
        durationMs: 2190,
        input: { database: 'NVD_2026_FEED' },
        output: { highSeverity: 0, criticalSeverity: 0, totalMatches: 0 },
      },
      {
        id: 'node_4_z3c704',
        nodeId: 'audit-ledger-writer',
        nodeType: 'action',
        sequence: 4,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 120 + 3410).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 120 + 3820).toISOString(),
        durationMs: 410,
        input: { writeAuditLog: true },
        output: { auditHash: 'sha256_08f921ea3', signed: true },
      },
    ],
  },
  {
    id: 'exec_k1n990',
    workflowId: 'wf_5',
    workflowName: 'Lead Scoring & Enrichment',
    status: 'CANCELLED',
    triggerType: 'manual',
    startedAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    finishedAt: new Date(Date.now() - 1000 * 60 * 180 + 1100).toISOString(),
    durationMs: 1100,
    input: {
      leadEmail: 'founder@stealthai.com',
      enrichmentProviders: ['clearbit', 'apollo'],
    },
    output: null,
    error: 'Execution cancelled by user request.',
    nodeResults: [
      {
        id: 'node_1_k1n990',
        nodeId: 'lead-intake-parser',
        nodeType: 'trigger',
        sequence: 1,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 180 + 120).toISOString(),
        durationMs: 120,
        input: { email: 'founder@stealthai.com' },
        output: { domain: 'stealthai.com' },
      },
      {
        id: 'node_2_k1n990',
        nodeId: 'external-enricher',
        nodeType: 'action',
        sequence: 2,
        status: 'CANCELLED',
        startedAt: new Date(Date.now() - 1000 * 60 * 180 + 130).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 180 + 1100).toISOString(),
        input: { domain: 'stealthai.com' },
        output: null,
        error: 'Execution cancelled by user while in progress.',
      },
    ],
  },
  {
    id: 'exec_q8v321',
    workflowId: 'wf_1',
    workflowName: 'Weekly Telemetry Digest',
    status: 'COMPLETED',
    triggerType: 'manual',
    startedAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    finishedAt: new Date(Date.now() - 1000 * 60 * 240 + 1310).toISOString(),
    durationMs: 1310,
    input: { timeRange: 'custom', start: '2026-11-16' },
    output: { reportId: 'rep_88921', summaryGenerated: true },
    nodeResults: [
      {
        id: 'node_1_q8v321',
        nodeId: 'manual-trigger',
        nodeType: 'trigger',
        sequence: 1,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 240 + 40).toISOString(),
        durationMs: 40,
        input: {},
        output: { valid: true },
      },
      {
        id: 'node_2_q8v321',
        nodeId: 'metric-store-query',
        nodeType: 'retrieval',
        sequence: 2,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 240 + 50).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 240 + 450).toISOString(),
        durationMs: 400,
        input: {},
        output: { p99Ms: 38.2 },
      },
      {
        id: 'node_3_q8v321',
        nodeId: 'slack-announcer',
        nodeType: 'action',
        sequence: 3,
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 1000 * 60 * 240 + 460).toISOString(),
        finishedAt: new Date(Date.now() - 1000 * 60 * 240 + 1310).toISOString(),
        durationMs: 850,
        input: {},
        output: { delivered: true },
      },
    ],
  },
];

const statusStyles: Record<ExecutionStatus, { bg: string; text: string; dot: string; icon: typeof CheckCircle2 }> = {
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
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm transition-all"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isRunning) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="w-full max-w-2xl h-full bg-bg-card border-l border-border-default shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-250"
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
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.bg}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                {execution.status}
              </span>
            </div>
            <p className="mt-1 text-xs text-fm-text-muted font-mono truncate">
              ID: {execution.id} • Trigger: {execution.triggerType}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-fm-text-muted hover:bg-bg-elevated hover:text-fm-text-primary transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </header>

        {/* Action & Metric Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-bg-secondary/70 border-b border-border-default text-xs shrink-0">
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
        <div className="flex items-center gap-3 px-5 border-b border-border-default bg-bg-card shrink-0">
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
            Pipeline Steps ({execution.nodeResults.length})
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
            Global Payload (I/O)
          </button>
        </div>

        {/* Drawer Body */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          {/* Error Banner */}
          {execution.error && (
            <div className="rounded-xl border border-status-error/30 bg-status-error/10 p-3.5 text-xs text-status-error flex items-start gap-2.5">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Pipeline Error</p>
                <p className="mt-0.5 font-mono text-[11px] leading-relaxed">{execution.error}</p>
              </div>
            </div>
          )}

          {activeTab === 'nodes' ? (
            <div className="space-y-3">
              {execution.nodeResults.map((node) => {
                const nodeCfg = statusStyles[node.status] || statusStyles.PENDING;
                const NodeIcon = nodeCfg.icon;
                return (
                  <div
                    key={node.id}
                    className="rounded-xl border border-border-default bg-bg-elevated/40 p-4 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-bg-card text-[11px] font-mono text-fm-text-muted">
                          {node.sequence}
                        </span>
                        <span className="text-sm font-semibold text-fm-text-primary truncate">
                          {node.nodeId}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-bg-card border border-border-default text-brand-mint">
                          {node.nodeType}
                        </span>
                      </div>

                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${nodeCfg.bg}`}>
                        <NodeIcon size={12} className={node.status === 'RUNNING' ? 'animate-spin' : ''} />
                        {node.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-fm-text-muted mb-3 font-mono">
                      <span>Started: {new Date(node.startedAt).toLocaleTimeString()}</span>
                      {node.durationMs !== undefined && (
                        <span>Latency: {node.durationMs}ms</span>
                      )}
                    </div>

                    {node.error && (
                      <div className="mb-3 rounded-lg border border-status-error/30 bg-status-error/10 p-2 text-xs text-status-error font-mono">
                        {node.error}
                      </div>
                    )}

                    {/* Node I/O preview */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg border border-border-default bg-bg-primary/60 p-2.5">
                        <div className="flex items-center justify-between mb-1 text-[11px] text-fm-text-muted font-mono">
                          <span>Input</span>
                          <button
                            type="button"
                            onClick={() => copyText(`in_${node.id}`, JSON.stringify(node.input, null, 2))}
                            className="hover:text-brand-mint p-0.5"
                          >
                            {copiedKey === `in_${node.id}` ? <Check size={11} className="text-brand-mint" /> : <Copy size={11} />}
                          </button>
                        </div>
                        <pre className="font-mono text-[11px] text-fm-text-secondary overflow-x-auto max-h-28">
                          {JSON.stringify(node.input, null, 2)}
                        </pre>
                      </div>

                      <div className="rounded-lg border border-border-default bg-bg-primary/60 p-2.5">
                        <div className="flex items-center justify-between mb-1 text-[11px] text-fm-text-muted font-mono">
                          <span>Output</span>
                          <button
                            type="button"
                            onClick={() => copyText(`out_${node.id}`, JSON.stringify(node.output, null, 2))}
                            className="hover:text-brand-mint p-0.5"
                          >
                            {copiedKey === `out_${node.id}` ? <Check size={11} className="text-brand-mint" /> : <Copy size={11} />}
                          </button>
                        </div>
                        <pre className="font-mono text-[11px] text-fm-text-secondary overflow-x-auto max-h-28">
                          {JSON.stringify(node.output ?? (node.status === 'RUNNING' ? 'Executing step…' : null), null, 2)}
                        </pre>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-border-default bg-bg-primary/70 p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-semibold text-fm-text-primary">
                    Workflow Input Payload
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('global_input', JSON.stringify(execution.input, null, 2))}
                    className="flex items-center gap-1 text-[11px] text-fm-text-muted hover:text-brand-mint"
                  >
                    {copiedKey === 'global_input' ? <Check size={12} className="text-brand-mint" /> : <Copy size={12} />}
                    <span>{copiedKey === 'global_input' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="font-mono text-xs text-fm-text-secondary overflow-x-auto max-h-56">
                  {JSON.stringify(execution.input, null, 2)}
                </pre>
              </div>

              <div className="rounded-xl border border-border-default bg-bg-primary/70 p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-semibold text-fm-text-primary">
                    Synthesized Workflow Output
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('global_output', JSON.stringify(execution.output, null, 2))}
                    className="flex items-center gap-1 text-[11px] text-fm-text-muted hover:text-brand-mint"
                  >
                    {copiedKey === 'global_output' ? <Check size={12} className="text-brand-mint" /> : <Copy size={12} />}
                    <span>{copiedKey === 'global_output' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="font-mono text-xs text-fm-text-secondary overflow-x-auto max-h-56">
                  {JSON.stringify(execution.output ?? (isRunning ? { status: 'Processing pipeline…' } : {}), null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <footer className="border-t border-border-default p-4 bg-bg-card flex items-center justify-end shrink-0">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close Drawer
          </Button>
        </footer>
      </div>
    </div>
  );
}

export default function ExecutionsPage() {
  const [executions, setExecutions] = useState<WorkflowExecution[]>(INITIAL_EXECUTIONS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ExecutionStatus>('all');
  const [triggerFilter, setTriggerFilter] = useState<string>('all');
  const [selectedExecution, setSelectedExecution] = useState<WorkflowExecution | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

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

  // Pagination slice
  const totalItems = filteredExecutions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredExecutions.slice(start, start + pageSize);
  }, [filteredExecutions, currentPage, pageSize]);

  function handleCancelExecution(id: string) {
    setExecutions((prev) =>
      prev.map((item) => {
        if (item.id === id && item.status === 'RUNNING') {
          const now = new Date();
          const dur = now.getTime() - new Date(item.startedAt).getTime();
          const updated: WorkflowExecution = {
            ...item,
            status: 'CANCELLED',
            finishedAt: now.toISOString(),
            durationMs: dur,
            error: 'Execution cancelled by operator action.',
            nodeResults: item.nodeResults.map((n) =>
              n.status === 'RUNNING' || n.status === 'PENDING'
                ? { ...n, status: 'CANCELLED', finishedAt: now.toISOString(), error: 'Cancelled' }
                : n
            ),
          };
          if (selectedExecution?.id === id) {
            setSelectedExecution(updated);
          }
          return updated;
        }
        return item;
      })
    );
    toast.error('Execution run cancelled.');
  }

  function handleRerun(id: string) {
    const target = executions.find((e) => e.id === id);
    if (!target) return;

    const newId = `exec_${Date.now().toString(36).slice(-6)}`;
    const now = new Date();

    const newExec: WorkflowExecution = {
      ...target,
      id: newId,
      status: 'RUNNING',
      startedAt: now.toISOString(),
      finishedAt: null,
      error: null,
      nodeResults: target.nodeResults.map((n, idx) => ({
        ...n,
        id: `node_${idx}_${Date.now()}`,
        status: idx === 0 ? 'COMPLETED' : idx === 1 ? 'RUNNING' : 'PENDING',
        startedAt: now.toISOString(),
        finishedAt: idx === 0 ? new Date(now.getTime() + 50).toISOString() : null,
        error: null,
      })),
    };

    setExecutions((prev) => [newExec, ...prev]);
    setSelectedExecution(newExec);
    toast.success(`Triggered re-run ${newId}`);
  }

  function handleDeleteRecord(id: string) {
    setExecutions((prev) => prev.filter((e) => e.id !== id));
    if (selectedExecution?.id === id) {
      setSelectedExecution(null);
    }
    toast.success('Execution record removed.');
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-5 sm:p-6 lg:p-8">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
              <History size={14} />
            </span>
            <p className="text-sm font-medium text-brand-emerald">Execution History</p>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-fm-text-primary sm:text-3xl tracking-tight">
            Workflow Run Telemetry
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-fm-text-muted">
            Inspect historical executions, observe live run progress, analyze step latency, and review payload logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => handleRerun(executions[0]?.id || '')}
            disabled={executions.length === 0}
          >
            <Play size={14} className="fill-current" />
            Quick Trigger Sample
          </Button>
        </div>
      </header>

      {/* Search & Filter Toolbar */}
      <section className="rounded-2xl border border-border-default bg-bg-card p-4 sm:p-5">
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
              className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2.5 text-sm text-fm-text-primary outline-none focus:border-brand-emerald cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="RUNNING">Running</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Cancelled</option>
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
              className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2.5 text-sm text-fm-text-primary outline-none focus:border-brand-emerald cursor-pointer"
            >
              <option value="all">All Triggers</option>
              <option value="manual">Manual Trigger</option>
              <option value="webhook">Webhook Trigger</option>
              <option value="schedule">Schedule / Cron</option>
            </select>
          </div>
        </div>
      </section>

      {/* Table Section */}
      <section className="rounded-2xl border border-border-default bg-bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-default bg-bg-elevated/40 text-xs font-semibold uppercase tracking-wider text-fm-text-muted select-none">
              <tr>
                <th className="px-5 py-3.5">Workflow</th>
                <th className="px-4 py-3.5">Execution ID</th>
                <th className="px-4 py-3.5">Trigger</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Started</th>
                <th className="px-4 py-3.5">Duration</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/50">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-fm-text-muted">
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
                paginatedItems.map((item) => {
                  const style = statusStyles[item.status] || statusStyles.PENDING;
                  const Icon = style.icon;
                  const isRunning = item.status === 'RUNNING';

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-bg-elevated/35 transition-colors cursor-pointer"
                      onClick={() => setSelectedExecution(item)}
                    >
                      {/* Workflow Name */}
                      <td className="px-5 py-4 font-semibold text-fm-text-primary">
                        <div className="flex items-center gap-2">
                          <Zap size={14} className="text-brand-emerald shrink-0" />
                          <span className="truncate max-w-[200px] sm:max-w-xs">{item.workflowName}</span>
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
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${style.bg}`}>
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
                      <td className="px-5 py-4 text-right" onClick={(e) => e.stopPropagation()}>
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
                              onClick={() => handleCancelExecution(item.id)}
                              className="p-1.5 rounded-lg text-status-error hover:bg-status-error/15 transition-colors"
                              title="Cancel Execution"
                            >
                              <Ban size={16} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleRerun(item.id)}
                              className="p-1.5 rounded-lg text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-elevated transition-colors"
                              title="Re-run Workflow"
                            >
                              <RotateCcw size={16} />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(item.id)}
                            className="p-1.5 rounded-lg text-fm-text-muted hover:text-status-error hover:bg-status-error/10 transition-colors"
                            title="Delete Record"
                          >
                            <Trash2 size={16} />
                          </button>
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
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border-default px-5 py-3.5 bg-bg-secondary/40 text-xs text-fm-text-muted">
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
            </select>
            <span>
              Showing {totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, totalItems)} of {totalItems} executions
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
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
              disabled={currentPage >= totalPages}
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
          onCancel={() => handleCancelExecution(selectedExecution.id)}
          onRerun={() => handleRerun(selectedExecution.id)}
        />
      )}
    </div>
  );
}
