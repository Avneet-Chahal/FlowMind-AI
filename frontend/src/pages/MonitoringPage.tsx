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
import { fetchRecentIncidents } from '@/services/dashboardService';
import { getExecutionErrorMessage } from '@/services/executionService';
import type { WorkflowIncident } from '@/types/monitoring';
import '@/styles/monitoring.css';

interface ServiceHealthCard {
  id: string;
  name: string;
  category: 'core' | 'ai' | 'gemini';
  status: 'OPERATIONAL' | 'DOWN' | 'CHECKING';
  latencyMs: number | null;
  version: string;
  details: string;
  geminiReady?: boolean;
  rawStatus: string;
  error?: string;
}

export default function MonitoringPage() {
  const [healthState, setHealthState] = useState<SystemHealthState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoPoll, setAutoPoll] = useState(true);
  const [incidents, setIncidents] = useState<WorkflowIncident[]>([]);
  const [incidentsLoading, setIncidentsLoading] = useState(true);
  const [incidentsError, setIncidentsError] = useState<string | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<WorkflowIncident | null>(null);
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

  const loadIncidents = useCallback(async () => {
    try {
      const records = await fetchRecentIncidents();
      setIncidents(records);
      setIncidentsError(null);
    } catch (error: unknown) {
      setIncidentsError(getExecutionErrorMessage(error, 'Failed to load recorded failures.'));
    } finally {
      setIncidentsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth(false);
  }, [loadHealth]);

  useEffect(() => {
    void loadIncidents();
  }, [loadIncidents]);

  // Periodic polling every 15 seconds
  useEffect(() => {
    if (!autoPoll) {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      return;
    }

    pollIntervalRef.current = window.setInterval(() => {
      void loadHealth(false);
      void loadIncidents();
    }, 15000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [autoPoll, loadHealth, loadIncidents]);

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
      status: isLoading && !healthState ? 'CHECKING' : healthState?.backend.status ?? 'DOWN',
      latencyMs: healthState?.backend.latencyMs ?? null,
      version: healthState?.backend.version ?? 'Spring Boot 3.4 / JDK 17',
      rawStatus: healthState?.backend.rawStatus ?? (isLoading ? 'checking' : 'unreachable'),
      error: healthState?.backend.error,
      details: isLoading && !healthState
        ? 'Waiting for the Spring Boot health check to complete.'
        : backendOk
        ? 'Core REST gateway, authentication filters, and relational workflow orchestration verified.'
        : 'Spring Boot service is unreachable or returned an unhealthy status.',
    },
    {
      id: 'fastapi-ai',
      name: 'FastAPI AI Gateway',
      category: 'ai',
      status: isLoading && !healthState ? 'CHECKING' : healthState?.aiGateway.status ?? 'DOWN',
      latencyMs: healthState?.aiGateway.latencyMs ?? null,
      version: healthState?.aiGateway.version ?? 'Python 3.13 / FastAPI',
      rawStatus: healthState?.aiGateway.rawStatus ?? (isLoading ? 'checking' : 'unreachable'),
      error: healthState?.aiGateway.error,
      details: isLoading && !healthState
        ? 'Waiting for the FastAPI health check to complete.'
        : aiOk
        ? 'AI gateway is online. Agent reasoning loop and RAG vector retrieval pipelines active.'
        : 'Python FastAPI AI microservice is offline or unreachable.',
    },
    {
      id: 'gemini-upstream',
      name: 'Gemini Model Inference',
      category: 'gemini',
      status: isLoading && !healthState
        ? 'CHECKING'
        : healthState?.aiGateway.geminiConfigured
          ? 'OPERATIONAL'
          : 'DOWN',
      latencyMs: healthState?.aiGateway.latencyMs ?? null,
      version: 'Google Gemini 1.5 Pro / Flash',
      rawStatus: isLoading && !healthState
        ? 'checking'
        : healthState?.aiGateway.geminiConfigured
          ? 'configured'
          : 'not_configured',
      geminiReady: healthState?.aiGateway.geminiConfigured,
      details: isLoading && !healthState
        ? 'Waiting for the AI service configuration check to complete.'
        : healthState?.aiGateway.geminiConfigured
        ? 'GEMINI_API_KEY verified in environment. Ready for prompt inference and tool execution.'
        : 'GEMINI_API_KEY is not configured in the AI service environment. LLM calls will fail or fall back.',
    },
  ];

  return (
    <div className="fm-monitoring-page mx-auto max-w-[1500px] space-y-6 p-4 sm:p-6 xl:p-8">
      {/* Header */}
      <header className="fm-monitoring-header flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="fm-monitoring-header-icon flex h-6 w-6 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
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

        <div className="fm-monitoring-controls flex flex-wrap items-center gap-2">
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
            onClick={() => {
              void loadHealth(true);
              void loadIncidents();
            }}
            disabled={isRefreshing}
          >
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
            {isRefreshing ? 'Checking…' : 'Refresh Diagnostics'}
          </Button>
        </div>
      </header>

      {/* Cluster Overview Banner */}
      <section
        className={`fm-monitoring-overview rounded-2xl border p-5 shadow-lg transition-colors ${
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
                  isLoading
                    ? 'text-fm-text-muted'
                    : backendOk
                      ? 'text-brand-mint'
                      : 'text-status-error'
                }`}
              >
                {isLoading
                  ? 'Checking'
                  : backendOk
                    ? healthState?.backend.latencyMs !== null && healthState?.backend.latencyMs !== undefined
                      ? `${healthState.backend.latencyMs}ms`
                      : '—'
                    : 'Down'}
              </span>
            </div>
            <div>
              <span className="text-fm-text-muted block text-[11px]">AI Gateway</span>
              <span
                className={`font-mono text-sm font-bold ${
                  isLoading
                    ? 'text-fm-text-muted'
                    : aiOk
                      ? 'text-brand-mint'
                      : 'text-status-error'
                }`}
              >
                {isLoading
                  ? 'Checking'
                  : aiOk
                    ? healthState?.aiGateway.latencyMs !== null && healthState?.aiGateway.latencyMs !== undefined
                      ? `${healthState.aiGateway.latencyMs}ms`
                      : '—'
                    : 'Down'}
              </span>
            </div>
            <div>
              <span className="text-fm-text-muted block text-[11px]">Gemini Ready</span>
              <span
                className={`font-mono text-sm font-bold ${
                  isLoading
                    ? 'text-fm-text-muted'
                    : healthState?.aiGateway.geminiConfigured
                    ? 'text-status-success'
                    : 'text-status-warning'
                }`}
              >
                {isLoading ? 'Checking' : healthState?.aiGateway.geminiConfigured ? 'Ready' : 'Not Configured'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Microservice Diagnostics Grid */}
      <section className="fm-monitoring-services space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-fm-text-muted">
          Active Microservice Health
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {serviceCards.map((svc) => {
            const isOperational = svc.status === 'OPERATIONAL';
            const isChecking = svc.status === 'CHECKING';

            return (
              <div
                key={svc.id}
                className="fm-monitoring-service-card rounded-2xl border border-border-default bg-bg-card p-5 hover:border-border-hover transition-all flex flex-col justify-between space-y-4 shadow-sm"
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
                          : isChecking
                          ? 'border-brand-cobalt/30 bg-brand-cobalt/10 text-brand-cobalt'
                          : svc.rawStatus === 'not_configured'
                          ? 'bg-status-warning/15 border border-status-warning/30 text-status-warning'
                          : 'bg-status-error/15 border border-status-error/30 text-status-error'
                      }`}
                    >
                      {isOperational ? (
                        <>
                          <CheckCircle2 size={12} />
                          Active
                        </>
                      ) : isChecking ? (
                        <>
                          <Loader2 size={12} className="animate-spin" />
                          Checking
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

      {/* Persisted workflow failures */}
      <section className="fm-monitoring-incidents rounded-2xl border border-border-default bg-bg-card overflow-hidden shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border-default px-5 py-4 gap-2">
          <div>
            <h2 className="text-base font-bold text-fm-text-primary flex items-center gap-2">
              <AlertCircle size={18} className="text-status-error" />
              Workflow Execution Failures
            </h2>
            <p className="text-xs text-fm-text-muted mt-0.5">
              Failures recorded in persisted workflow execution and node results.
            </p>
          </div>
          <span className="text-xs font-mono text-fm-text-muted">
            {incidents.length} Recorded Failures
          </span>
        </div>

        {incidentsError && (
          <p role="alert" className="border-b border-status-error/30 bg-status-error/10 px-5 py-3 text-xs text-status-error">
            Incident log unavailable: {incidentsError}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-default bg-bg-elevated/40 text-xs font-semibold uppercase tracking-wider text-fm-text-muted select-none">
              <tr>
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-4 py-3">Workflow & Node</th>
                <th className="px-4 py-3">Recorded Error</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Diagnostic</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/50 text-xs">
              {incidentsLoading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-fm-text-muted">
                    Loading recorded failures…
                  </td>
                </tr>
              ) : incidents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-fm-text-muted">
                    {incidentsError
                      ? 'Recorded failures could not be loaded.'
                      : 'No persisted workflow failures were found.'}
                  </td>
                </tr>
              ) : incidents.map((incident) => (
                <tr
                  key={incident.id}
                  className="hover:bg-bg-elevated/35 transition-colors cursor-pointer"
                  onClick={() => setSelectedIncident(incident)}
                >
                  <td className="px-5 py-3.5 font-mono text-fm-text-muted whitespace-nowrap">
                    {new Date(incident.timestamp).toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-fm-text-primary">{incident.workflowName}</p>
                    <p className="text-[11px] font-mono text-brand-mint mt-0.5">
                      {incident.nodeId ?? 'Workflow execution'}
                      {incident.nodeType ? ` · ${incident.nodeType}` : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="text-fm-text-muted text-[11px] line-clamp-2">
                      {incident.error || 'No error detail was persisted.'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-bg-elevated text-fm-text-muted border border-border-default"
                    >
                      {incident.severity || 'Not recorded'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center gap-1 text-status-error font-medium">
                      <AlertCircle size={13} /> {incident.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setSelectedIncident(incident)}
                      className="px-2.5 py-1 rounded-lg bg-bg-elevated border border-border-default text-xs font-mono text-brand-mint hover:border-brand-emerald transition-colors cursor-pointer"
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Persisted failure details */}
      {selectedIncident && (
        <div
          className="fm-monitoring-modal-overlay fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedIncident(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="fm-monitoring-modal my-auto w-full max-w-2xl rounded-2xl border border-border-default bg-bg-card shadow-2xl flex flex-col overflow-hidden"
          >
            <header className="flex items-center justify-between border-b border-border-default px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-status-error/15 text-status-error">
                  <Terminal size={16} />
                </span>
                <div>
                  <h3 className="text-base font-bold text-fm-text-primary">
                    Persisted Failure Details
                  </h3>
                  <p className="text-xs text-fm-text-muted font-mono">
                    {selectedIncident.workflowName}
                    {selectedIncident.nodeId ? ` · Node: ${selectedIncident.nodeId}` : ' · Workflow execution'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                className="rounded-lg p-2 text-fm-text-muted hover:bg-bg-elevated hover:text-fm-text-primary"
              >
                <X size={18} />
              </button>
            </header>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-fm-text-muted mb-1">
                  Recorded Error
                </p>
                <p className="p-3 rounded-xl border border-status-error/30 bg-status-error/10 text-xs font-mono text-status-error leading-relaxed">
                  {selectedIncident.error || 'No error detail was persisted.'}
                </p>
              </div>

              <div className="rounded-xl border border-border-default bg-bg-primary p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-fm-text-muted mb-3">
                  Persisted Record
                </h4>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-fm-text-muted">Status</dt>
                    <dd className="mt-1 font-mono text-fm-text-primary">{selectedIncident.status}</dd>
                  </div>
                  <div>
                    <dt className="text-fm-text-muted">Severity</dt>
                    <dd className="mt-1 font-mono text-fm-text-primary">{selectedIncident.severity || 'Not recorded'}</dd>
                  </div>
                  <div>
                    <dt className="text-fm-text-muted">Timestamp</dt>
                    <dd className="mt-1 font-mono text-fm-text-primary">
                      {new Date(selectedIncident.timestamp).toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-fm-text-muted">Node type</dt>
                    <dd className="mt-1 font-mono text-fm-text-primary">{selectedIncident.nodeType || 'Not applicable'}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-fm-text-muted">Execution ID</dt>
                    <dd className="mt-1 break-all font-mono text-fm-text-primary">{selectedIncident.executionId}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-fm-text-muted">Workflow ID</dt>
                    <dd className="mt-1 break-all font-mono text-fm-text-primary">{selectedIncident.workflowId}</dd>
                  </div>
                </dl>
                <div className="mt-4 flex items-center justify-between border-t border-border-default pt-3">
                  <p className="text-[11px] text-fm-text-muted">
                    Stack traces and resolution status are not persisted.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedIncident.error ?? '')}
                    disabled={!selectedIncident.error}
                    className="flex items-center gap-1 text-xs text-brand-mint hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copied ? 'Copied' : 'Copy Error'}</span>
                  </button>
                </div>
              </div>
            </div>

            <footer className="flex items-center justify-between border-t border-border-default px-5 py-3.5 bg-bg-secondary/40 text-xs">
              <span className="text-fm-text-muted">Showing persisted execution data only.</span>
              <Button type="button" variant="secondary" size="sm" onClick={() => setSelectedIncident(null)}>
                Close
              </Button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
