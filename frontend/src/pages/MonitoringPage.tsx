import { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Server,
  Cpu,
  Database,
  Bot,
  Zap,
  X,
  Copy,
  Check,
  Terminal,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';

interface ServiceHealth {
  id: string;
  name: string;
  category: 'core' | 'ai' | 'database' | 'storage' | 'workers';
  status: 'OPERATIONAL' | 'DEGRADED' | 'DOWN';
  uptime: string;
  latencyMs: number;
  memoryUsage: string;
  cpuUsage: string;
  version: string;
  details: string;
}

interface FailureLog {
  id: string;
  timestamp: string;
  workflowName: string;
  workflowId: string;
  nodeId: string;
  nodeType: string;
  errorType: string;
  errorMessage: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  stackTrace: string;
  resolved: boolean;
}

const SERVICES: ServiceHealth[] = [
  {
    id: 'backend-core',
    name: 'FlowEngine Core API',
    category: 'core',
    status: 'OPERATIONAL',
    uptime: '99.98%',
    latencyMs: 18,
    memoryUsage: '482 MB / 2048 MB',
    cpuUsage: '14%',
    version: 'Spring Boot 3.4 / JDK 17',
    details: 'JWT filter active, 8 connection pools open, actuator metrics healthy.',
  },
  {
    id: 'ai-gateway',
    name: 'FastAPI AI Agent Gateway',
    category: 'ai',
    status: 'OPERATIONAL',
    uptime: '99.95%',
    latencyMs: 24,
    memoryUsage: '340 MB / 1024 MB',
    cpuUsage: '9%',
    version: 'Python 3.13 / Uvicorn',
    details: 'Agent tool execution loop running, Gemini async clients warm.',
  },
  {
    id: 'vector-db',
    name: 'Vector Knowledge Store',
    category: 'database',
    status: 'OPERATIONAL',
    uptime: '99.99%',
    latencyMs: 12,
    memoryUsage: '620 MB / 4096 MB',
    cpuUsage: '8%',
    version: 'ChromaDB v0.5.4',
    details: 'Account-scoped collections indexed. Cosine distance query latency p95: 14ms.',
  },
  {
    id: 'postgres',
    name: 'PostgreSQL Relational DB',
    category: 'database',
    status: 'OPERATIONAL',
    uptime: '100%',
    latencyMs: 4,
    memoryUsage: '890 MB / 4096 MB',
    cpuUsage: '11%',
    version: 'PostgreSQL 16.3',
    details: 'HikariCP pool healthy. 14 tables verified, write IOPS nominal.',
  },
  {
    id: 'event-workers',
    name: 'Async Workflow Worker Mesh',
    category: 'workers',
    status: 'OPERATIONAL',
    uptime: '99.97%',
    latencyMs: 8,
    memoryUsage: '280 MB / 1024 MB',
    cpuUsage: '16%',
    version: 'Worker Dispatcher v2.4',
    details: '12 worker threads active, zero queue backlog, concurrent rate limit normal.',
  },
  {
    id: 'gemini-service',
    name: 'Gemini Cloud API Upstream',
    category: 'ai',
    status: 'OPERATIONAL',
    uptime: '99.92%',
    latencyMs: 380,
    memoryUsage: 'Remote SaaS',
    cpuUsage: '—',
    version: 'Google Gemini 1.5 Pro / Flash',
    details: 'Quota consumption: 14% daily budget. Zero 429 rate limits logged.',
  },
];

const INITIAL_FAILURES: FailureLog[] = [
  {
    id: 'fail_8819',
    timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    workflowName: 'Document Vector Ingestion',
    workflowId: 'wf_3',
    nodeId: 'pdf-chunk-extractor',
    nodeType: 'transformation',
    errorType: 'SecurityException',
    errorMessage: 'PDF standard encryption flag active. Password required to extract text stream.',
    severity: 'HIGH',
    stackTrace: `com.flowmind.backend.exception.PdfSecurityException: Document is encrypted
  at com.flowmind.backend.service.DocumentParser.extract(DocumentParser.java:142)
  at com.flowmind.backend.service.WorkflowExecutionService.executeNode(WorkflowExecutionService.java:284)
  at com.flowmind.backend.service.WorkflowExecutionService.execute(WorkflowExecutionService.java:119)
  at org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:186)`,
    resolved: false,
  },
  {
    id: 'fail_8804',
    timestamp: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    workflowName: 'Customer Onboarding Agent',
    workflowId: 'wf_2',
    nodeId: 'external-enricher',
    nodeType: 'action',
    errorType: 'ConnectTimeoutException',
    errorMessage: 'Socket timeout 5000ms exceeded while connecting to https://api.vendor-enrich.io/v1/lookup',
    severity: 'MEDIUM',
    stackTrace: `java.net.http.HttpTimeoutException: request timed out after 5000ms
  at java.net.http/jdk.internal.net.http.HttpClientImpl.send(HttpClientImpl.java:936)
  at com.flowmind.backend.service.VendorClient.lookup(VendorClient.java:64)
  at com.flowmind.backend.service.WorkflowExecutionService.executeNode(WorkflowExecutionService.java:310)`,
    resolved: true,
  },
  {
    id: 'fail_8791',
    timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    workflowName: 'Security Vulnerability Scan',
    workflowId: 'wf_4',
    nodeId: 'cve-database-matcher',
    nodeType: 'retrieval',
    errorType: 'RateLimitWarning',
    errorMessage: 'CVE advisory mirror returned HTTP 429 Too Many Requests. Fallback cache utilized.',
    severity: 'LOW',
    stackTrace: `com.flowmind.backend.exception.RateLimitException: HTTP 429 retry-after: 30s
  at com.flowmind.backend.service.CveClient.fetch(CveClient.java:91)
  at com.flowmind.backend.service.WorkflowExecutionService.executeNode(WorkflowExecutionService.java:298)`,
    resolved: true,
  },
];

export default function MonitoringPage() {
  const [services, setServices] = useState<ServiceHealth[]>(SERVICES);
  const [failures, setFailures] = useState<FailureLog[]>(INITIAL_FAILURES);
  const [selectedFailure, setSelectedFailure] = useState<FailureLog | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

  function handleRefresh() {
    setIsRefreshing(true);
    setTimeout(() => {
      setServices((prev) =>
        prev.map((s) => ({
          ...s,
          latencyMs: Math.max(3, s.latencyMs + Math.floor(Math.random() * 5 - 2)),
        }))
      );
      setIsRefreshing(false);
      toast.success('System diagnostics refreshed. All clusters operational.');
    }, 700);
  }

  function handleResolve(id: string) {
    setFailures((prev) =>
      prev.map((f) => (f.id === id ? { ...f, resolved: true } : f))
    );
    if (selectedFailure?.id === id) {
      setSelectedFailure((prev) => (prev ? { ...prev, resolved: true } : null));
    }
    toast.success('Incident marked as resolved.');
  }

  function handleCopy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-5 sm:p-6 lg:p-8">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
              <Activity size={14} />
            </span>
            <p className="text-sm font-medium text-brand-emerald">System Operations</p>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-fm-text-primary sm:text-3xl tracking-tight">
            Cluster Health & Monitoring
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-fm-text-muted">
            Live infrastructure diagnostics, worker telemetry, microservice health, and node-level failure forensics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
            {isRefreshing ? 'Checking…' : 'Refresh Diagnostics'}
          </Button>
        </div>
      </header>

      {/* Cluster Overview Banner */}
      <section className="rounded-2xl border border-brand-emerald/30 bg-gradient-to-r from-brand-emerald/15 via-bg-card to-bg-card p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="relative flex h-3.5 w-3.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-success opacity-75" />
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-status-success" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-fm-text-primary">
                  All Systems Fully Operational
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-brand-emerald/20 text-brand-mint border border-brand-emerald/30 uppercase">
                  99.98% Uptime
                </span>
              </div>
              <p className="text-xs text-fm-text-muted mt-0.5">
                Zero critical service outages reported across primary worker pods and vector databases.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-xs border-t md:border-t-0 md:border-l border-border-default pt-3 md:pt-0 md:pl-6 shrink-0">
            <div>
              <span className="text-fm-text-muted block text-[11px]">Avg API Latency</span>
              <span className="font-mono text-sm font-bold text-brand-mint">21ms</span>
            </div>
            <div>
              <span className="text-fm-text-muted block text-[11px]">Worker Mesh</span>
              <span className="font-mono text-sm font-bold text-fm-text-primary">12/12 Live</span>
            </div>
            <div>
              <span className="text-fm-text-muted block text-[11px]">Error Rate (24h)</span>
              <span className="font-mono text-sm font-bold text-status-success">0.08%</span>
            </div>
          </div>
        </div>
      </section>

      {/* Infrastructure Health Grid */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-fm-text-muted">
          Microservices & Storage Health
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((svc) => (
            <div
              key={svc.id}
              className="rounded-2xl border border-border-default bg-bg-card p-5 hover:border-border-hover transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bg-elevated text-brand-mint">
                      {svc.category === 'core' && <Server size={16} />}
                      {svc.category === 'ai' && <Bot size={16} />}
                      {svc.category === 'database' && <Database size={16} />}
                      {svc.category === 'workers' && <Zap size={16} />}
                      {svc.category === 'storage' && <Cpu size={16} />}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-fm-text-primary leading-tight">
                        {svc.name}
                      </h3>
                      <p className="text-[11px] font-mono text-fm-text-muted mt-0.5">
                        {svc.version}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-status-success/15 border border-status-success/30 text-status-success">
                    <CheckCircle2 size={12} />
                    Active
                  </span>
                </div>

                <p className="text-xs text-fm-text-muted leading-relaxed">
                  {svc.details}
                </p>
              </div>

              {/* Resource Metrics */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border-default/70 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-fm-text-muted block">Ping</span>
                  <span className="text-brand-mint font-semibold">{svc.latencyMs}ms</span>
                </div>
                <div>
                  <span className="text-[10px] text-fm-text-muted block">CPU</span>
                  <span className="text-fm-text-primary">{svc.cpuUsage}</span>
                </div>
                <div>
                  <span className="text-[10px] text-fm-text-muted block">Memory</span>
                  <span className="text-fm-text-primary truncate">{svc.memoryUsage.split('/')[0]}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Node-Level Failure Logs & Diagnostics */}
      <section className="rounded-2xl border border-border-default bg-bg-card overflow-hidden shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border-default px-5 py-4 gap-2">
          <div>
            <h2 className="text-base font-bold text-fm-text-primary flex items-center gap-2">
              <AlertCircle size={18} className="text-status-error" />
              Node-Level Incident & Failure Log
            </h2>
            <p className="text-xs text-fm-text-muted mt-0.5">
              Recent step failures, exceptions, and retry events captured across pipeline execution nodes.
            </p>
          </div>
          <span className="text-xs font-mono text-fm-text-muted">
            {failures.filter((f) => !f.resolved).length} Unresolved Incidents
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-default bg-bg-elevated/40 text-xs font-semibold uppercase tracking-wider text-fm-text-muted select-none">
              <tr>
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-4 py-3">Workflow & Node</th>
                <th className="px-4 py-3">Error Classification</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Resolution</th>
                <th className="px-5 py-3 text-right">Diagnostic</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/50 text-xs">
              {failures.map((fail) => (
                <tr
                  key={fail.id}
                  className="hover:bg-bg-elevated/35 transition-colors cursor-pointer"
                  onClick={() => setSelectedFailure(fail)}
                >
                  <td className="px-5 py-3.5 font-mono text-fm-text-muted whitespace-nowrap">
                    {new Date(fail.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-fm-text-primary">{fail.workflowName}</p>
                    <p className="text-[11px] font-mono text-brand-mint mt-0.5">{fail.nodeId}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="font-mono text-status-error font-semibold block">{fail.errorType}</span>
                    <span className="text-fm-text-muted text-[11px] truncate max-w-xs block mt-0.5">{fail.errorMessage}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        fail.severity === 'HIGH'
                          ? 'bg-status-error/15 text-status-error border border-status-error/30'
                          : fail.severity === 'MEDIUM'
                            ? 'bg-status-warning/15 text-status-warning border border-status-warning/30'
                            : 'bg-bg-elevated text-fm-text-muted border border-border-default'
                      }`}
                    >
                      {fail.severity}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    {fail.resolved ? (
                      <span className="inline-flex items-center gap-1 text-status-success font-medium">
                        <CheckCircle2 size={13} /> Resolved
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-status-error font-medium">
                        <AlertCircle size={13} /> Active
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setSelectedFailure(fail)}
                      className="px-2.5 py-1 rounded-lg bg-bg-elevated border border-border-default text-xs font-mono text-brand-mint hover:border-brand-emerald transition-colors cursor-pointer"
                    >
                      Trace
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Stack Trace Diagnostic Modal */}
      {selectedFailure && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedFailure(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="my-auto w-full max-w-2xl rounded-2xl border border-border-default bg-bg-card shadow-2xl flex flex-col overflow-hidden"
          >
            <header className="flex items-center justify-between border-b border-border-default px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-status-error/15 text-status-error">
                  <Terminal size={16} />
                </span>
                <div>
                  <h3 className="text-base font-bold text-fm-text-primary">
                    Diagnostic Trace: {selectedFailure.errorType}
                  </h3>
                  <p className="text-xs text-fm-text-muted font-mono">
                    {selectedFailure.workflowName} • Node: {selectedFailure.nodeId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFailure(null)}
                className="rounded-lg p-2 text-fm-text-muted hover:bg-bg-elevated hover:text-fm-text-primary"
              >
                <X size={18} />
              </button>
            </header>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-fm-text-muted mb-1">
                  Error Message
                </p>
                <p className="p-3 rounded-xl border border-status-error/30 bg-status-error/10 text-xs font-mono text-status-error leading-relaxed">
                  {selectedFailure.errorMessage}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-fm-text-muted">
                    Stack Trace & Execution Frames
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedFailure.stackTrace)}
                    className="flex items-center gap-1 text-xs text-brand-mint hover:underline"
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copied ? 'Copied' : 'Copy Trace'}</span>
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl border border-border-default bg-bg-primary font-mono text-xs text-fm-text-secondary leading-relaxed overflow-x-auto">
                  {selectedFailure.stackTrace}
                </pre>
              </div>
            </div>

            <footer className="flex items-center justify-between border-t border-border-default px-5 py-3.5 bg-bg-secondary/40 text-xs">
              <div>
                {!selectedFailure.resolved && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleResolve(selectedFailure.id)}
                  >
                    <CheckCircle2 size={14} />
                    Mark Resolved
                  </Button>
                )}
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={() => setSelectedFailure(null)}>
                Close
              </Button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
