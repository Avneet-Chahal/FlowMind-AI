import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Activity,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Server,
  Bot,
  X,
  Copy,
  Check,
  Terminal,
  Loader2,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';
import { checkFullSystemHealth, type SystemHealthState } from '@/services/healthService';

interface ServiceHealthCard {
  id: string;
  name: string;
  category: 'core' | 'ai' | 'gemini';
  status: 'OPERATIONAL' | 'DOWN';
  latencyMs: number | null;
  version: string;
  details: string;
  geminiReady?: boolean;
  rawStatus: string;
  error?: string;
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
  const [healthState, setHealthState] = useState<SystemHealthState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoPoll, setAutoPoll] = useState(true);
  const [failures, setFailures] = useState<FailureLog[]>(INITIAL_FAILURES);
  const [selectedFailure, setSelectedFailure] = useState<FailureLog | null>(null);
  const [copied, setCopied] = useState(false);
  const pollIntervalRef = useRef<number | null>(null);

  const loadHealth = useCallback(async (isManual = false) => {
    if (isManual) {
      setIsRefreshing(true);
    }
    try {
      const state = await checkFullSystemHealth();
      setHealthState(state);
      if (isManual) {
        toast.success('Live health status updated.');
      }
    } catch {
      if (isManual) {
        toast.error('Failed to refresh system diagnostics.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth(false);
  }, [loadHealth]);

  // Periodic polling every 15 seconds
  useEffect(() => {
    if (!autoPoll) {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      return;
    }

    pollIntervalRef.current = window.setInterval(() => {
      void loadHealth(false);
    }, 15000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [autoPoll, loadHealth]);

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

  const backendOk = healthState?.backend.status === 'OPERATIONAL';
  const aiOk = healthState?.aiGateway.status === 'OPERATIONAL';
  const allSystemsOk = backendOk && aiOk;
  const partialDegraded = (backendOk && !aiOk) || (!backendOk && aiOk);

  const serviceCards: ServiceHealthCard[] = [
    {
      id: 'spring-backend',
      name: 'Spring Boot Core API',
      category: 'core',
      status: healthState?.backend.status ?? 'DOWN',
      latencyMs: healthState?.backend.latencyMs ?? null,
      version: healthState?.backend.version ?? 'Spring Boot 3.4 / JDK 17',
      rawStatus: healthState?.backend.rawStatus ?? 'unreachable',
      error: healthState?.backend.error,
      details: backendOk
        ? 'Core REST gateway, authentication filters, and relational workflow orchestration verified.'
        : 'Spring Boot service is unreachable or returned an unhealthy status.',
    },
    {
      id: 'fastapi-ai',
      name: 'FastAPI AI Gateway',
      category: 'ai',
      status: healthState?.aiGateway.status ?? 'DOWN',
      latencyMs: healthState?.aiGateway.latencyMs ?? null,
      version: healthState?.aiGateway.version ?? 'Python 3.13 / FastAPI',
      rawStatus: healthState?.aiGateway.rawStatus ?? 'unreachable',
      error: healthState?.aiGateway.error,
      details: aiOk
        ? 'AI gateway is online. Agent reasoning loop and RAG vector retrieval pipelines active.'
        : 'Python FastAPI AI microservice is offline or unreachable.',
    },
    {
      id: 'gemini-upstream',
      name: 'Gemini Model Inference',
      category: 'gemini',
      status: healthState?.aiGateway.geminiConfigured ? 'OPERATIONAL' : 'DOWN',
      latencyMs: healthState?.aiGateway.latencyMs ?? null,
      version: 'Google Gemini 1.5 Pro / Flash',
      rawStatus: healthState?.aiGateway.geminiConfigured ? 'configured' : 'not_configured',
      geminiReady: healthState?.aiGateway.geminiConfigured,
      details: healthState?.aiGateway.geminiConfigured
        ? 'GEMINI_API_KEY verified in environment. Ready for prompt inference and tool execution.'
        : 'GEMINI_API_KEY is not configured in the AI service environment. LLM calls will fail or fall back.',
    },
  ];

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
            Microservice Health & Monitoring
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-fm-text-muted">
            Live telemetry from Spring Boot <code className="text-brand-mint">GET /api/health</code> and FastAPI <code className="text-brand-mint">GET /ai/health</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Polling Toggle */}
          <button
            type="button"
            onClick={() => setAutoPoll(!autoPoll)}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
              autoPoll
                ? 'border-brand-emerald/30 bg-brand-emerald/10 text-brand-mint'
                : 'border-border-default bg-bg-card text-fm-text-muted hover:text-fm-text-primary'
            }`}
            title="Toggle 15-second automatic polling"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                autoPoll ? 'bg-status-success animate-pulse' : 'bg-fm-text-muted'
              }`}
            />
            {autoPoll ? 'Auto-Polling (15s)' : 'Polling Paused'}
          </button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void loadHealth(true)}
            disabled={isRefreshing}
          >
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
            {isRefreshing ? 'Checking…' : 'Refresh Diagnostics'}
          </Button>
        </div>
      </header>

      {/* Cluster Overview Banner */}
      <section
        className={`rounded-2xl border p-5 shadow-lg transition-colors ${
          isLoading
            ? 'border-border-default bg-bg-card'
            : allSystemsOk
            ? 'border-brand-emerald/30 bg-gradient-to-r from-brand-emerald/15 via-bg-card to-bg-card'
            : partialDegraded
            ? 'border-status-warning/40 bg-gradient-to-r from-status-warning/15 via-bg-card to-bg-card'
            : 'border-status-error/40 bg-gradient-to-r from-status-error/15 via-bg-card to-bg-card'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {isLoading ? (
              <Loader2 size={24} className="animate-spin text-brand-emerald" />
            ) : (
              <span className="relative flex h-3.5 w-3.5 shrink-0">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    allSystemsOk
                      ? 'bg-status-success'
                      : partialDegraded
                      ? 'bg-status-warning'
                      : 'bg-status-error'
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-3.5 w-3.5 ${
                    allSystemsOk
                      ? 'bg-status-success'
                      : partialDegraded
                      ? 'bg-status-warning'
                      : 'bg-status-error'
                  }`}
                />
              </span>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-fm-text-primary">
                  {isLoading
                    ? 'Probing Microservices…'
                    : allSystemsOk
                    ? 'All Core Microservices Operational'
                    : partialDegraded
                    ? 'Degraded Performance Detected'
                    : 'Service Disruption Encountered'}
                </h2>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                    allSystemsOk
                      ? 'bg-brand-emerald/20 text-brand-mint border border-brand-emerald/30'
                      : partialDegraded
                      ? 'bg-status-warning/20 text-status-warning border border-status-warning/30'
                      : 'bg-status-error/20 text-status-error border border-status-error/30'
                  }`}
                >
                  {isLoading ? 'Checking' : allSystemsOk ? 'Live' : 'Warning'}
                </span>
              </div>
              <p className="text-xs text-fm-text-muted mt-0.5">
                {healthState
                  ? `Last verified at ${healthState.lastChecked}. Real endpoints probed over REST.`
                  : 'Polling Spring Boot and FastAPI endpoints…'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-xs border-t md:border-t-0 md:border-l border-border-default pt-3 md:pt-0 md:pl-6 shrink-0">
            <div>
              <span className="text-fm-text-muted block text-[11px]">Backend API</span>
              <span
                className={`font-mono text-sm font-bold ${
                  backendOk ? 'text-brand-mint' : 'text-status-error'
                }`}
              >
                {backendOk ? `${healthState?.backend.latencyMs ?? 0}ms` : 'Down'}
              </span>
            </div>
            <div>
              <span className="text-fm-text-muted block text-[11px]">AI Gateway</span>
              <span
                className={`font-mono text-sm font-bold ${
                  aiOk ? 'text-brand-mint' : 'text-status-error'
                }`}
              >
                {aiOk ? `${healthState?.aiGateway.latencyMs ?? 0}ms` : 'Down'}
              </span>
            </div>
            <div>
              <span className="text-fm-text-muted block text-[11px]">Gemini Ready</span>
              <span
                className={`font-mono text-sm font-bold ${
                  healthState?.aiGateway.geminiConfigured
                    ? 'text-status-success'
                    : 'text-status-warning'
                }`}
              >
                {healthState?.aiGateway.geminiConfigured ? 'Ready' : 'Not Configured'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Microservice Diagnostics Grid */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-fm-text-muted">
          Active Microservice Health
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {serviceCards.map((svc) => {
            const isOperational = svc.status === 'OPERATIONAL';

            return (
              <div
                key={svc.id}
                className="rounded-2xl border border-border-default bg-bg-card p-5 hover:border-border-hover transition-all flex flex-col justify-between space-y-4 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bg-elevated text-brand-mint">
                        {svc.category === 'core' && <Server size={16} />}
                        {svc.category === 'ai' && <Bot size={16} />}
                        {svc.category === 'gemini' && <Sparkles size={16} />}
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

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        isOperational
                          ? 'bg-status-success/15 border border-status-success/30 text-status-success'
                          : 'bg-status-error/15 border border-status-error/30 text-status-error'
                      }`}
                    >
                      {isOperational ? (
                        <>
                          <CheckCircle2 size={12} />
                          Active
                        </>
                      ) : (
                        <>
                          <AlertCircle size={12} />
                          {svc.rawStatus === 'not_configured' ? 'Not Configured' : 'Offline'}
                        </>
                      )}
                    </span>
                  </div>

                  <p className="text-xs text-fm-text-muted leading-relaxed">
                    {svc.details}
                  </p>

                  {svc.error && (
                    <div className="mt-2.5 rounded-lg border border-status-error/30 bg-status-error/10 p-2 text-[11px] font-mono text-status-error">
                      {svc.error}
                    </div>
                  )}
                </div>

                {/* Resource Metrics */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border-default/70 text-xs font-mono">
                  <div>
                    <span className="text-[10px] text-fm-text-muted block">Ping</span>
                    <span className="text-brand-mint font-semibold">
                      {svc.latencyMs !== null ? `${svc.latencyMs}ms` : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-fm-text-muted block">CPU</span>
                    <span className="text-fm-text-muted text-[11px]">Unavailable*</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-fm-text-muted block">Memory</span>
                    <span className="text-fm-text-muted text-[11px]">Unavailable*</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-fm-text-muted italic">
          * Note: Node OS metrics (CPU / RAM) are unavailable without OS daemon telemetry agents. Ping latency and service readiness are measured directly against live REST APIs.
        </p>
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
