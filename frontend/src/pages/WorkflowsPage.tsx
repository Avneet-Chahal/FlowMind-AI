import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CalendarClock,
  Eye,
  FileJson2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Workflow as WorkflowIcon,
  X,
  Zap,
  Play,
  Ban,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Layers,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import RunWorkflowModal from '@/components/workflow/RunWorkflowModal';
import ExecutionResultsPanel from '@/components/workflow/ExecutionResultsPanel';
import {
  createWorkflow,
  deleteWorkflow,
  fetchWorkflows,
  getWorkflowErrorMessage,
  updateWorkflow,
  updateWorkflowStatus,
  type WorkflowPayload,
  type WorkflowStatus,
} from '@/services/workflowService';
import {
  cancelExecution,
  executeWorkflow,
  getExecutionErrorMessage as getExecError,
} from '@/services/executionService';
import type { Workflow } from '@/types';
import type {
  WorkflowExecution,
} from '@/types/execution';
import '@/styles/workflows.css';

type DialogMode = 'create' | 'edit' | 'view';
type StatusFilter = 'all' | WorkflowStatus;

const workflowStatuses: WorkflowStatus[] = ['draft', 'active', 'inactive', 'archived'];

const statusStyles: Record<WorkflowStatus, string> = {
  draft: 'bg-bg-elevated text-fm-text-muted border-border-default',
  active: 'bg-status-success/15 text-status-success border-status-success/30',
  inactive: 'bg-status-warning/15 text-status-warning border-status-warning/30',
  archived: 'bg-bg-elevated text-fm-text-secondary border-border-default',
};

const emptyForm: WorkflowPayload = {
  name: '',
  description: '',
  triggerType: 'manual',
  workflowDefinition: '',
};

function formatStatus(status: WorkflowStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function getWorkflowForm(workflow: Workflow): WorkflowPayload {
  return {
    name: workflow.name,
    description: workflow.description ?? '',
    triggerType: workflow.triggerType ?? '',
    workflowDefinition: workflow.workflowDefinition ?? '',
  };
}

interface WorkflowDialogProps {
  mode: DialogMode;
  workflow: Workflow | null;
  form: WorkflowPayload;
  error: string;
  isSaving: boolean;
  onChange: (field: keyof WorkflowPayload, value: string) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

function WorkflowDialog({
  mode,
  workflow,
  form,
  error,
  isSaving,
  onChange,
  onClose,
  onSubmit,
}: WorkflowDialogProps) {
  const isReadOnly = mode === 'view';
  const title =
    mode === 'create' ? 'Create workflow' : mode === 'edit' ? 'Edit workflow' : 'Workflow details';

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isSaving) onClose();
    }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isSaving, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="workflow-dialog-title"
        className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border-default bg-bg-card shadow-2xl"
      >
        <header className="sticky top-0 z-10 flex items-start justify-between border-b border-border-default bg-bg-card px-5 py-4 sm:px-6">
          <div>
            <h2 id="workflow-dialog-title" className="text-lg font-semibold text-fm-text-primary">
              {title}
            </h2>
            {workflow && (
              <p className="mt-1 text-xs text-fm-text-muted">
                Last updated {formatDate(workflow.updatedAt)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-fm-text-muted transition-colors hover:bg-bg-elevated hover:text-fm-text-primary disabled:opacity-50 cursor-pointer"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={onSubmit} className="space-y-5 p-5 sm:p-6">
          <Input
            label="Workflow name"
            placeholder="e.g. Weekly telemetry digest"
            value={form.name}
            onChange={(event) => onChange('name', event.target.value)}
            maxLength={120}
            required
            readOnly={isReadOnly}
          />

          <div>
            <label htmlFor="workflow-description" className="mb-1.5 block text-sm font-medium text-fm-text-secondary">
              Description
            </label>
            <textarea
              id="workflow-description"
              value={form.description}
              onChange={(event) => onChange('description', event.target.value)}
              placeholder="Describe what this workflow is intended to do."
              maxLength={2000}
              rows={3}
              readOnly={isReadOnly}
              className="w-full resize-y rounded-xl border border-border-default bg-bg-input px-4 py-3 text-sm text-fm-text-primary outline-none transition-colors placeholder:text-fm-text-muted focus:border-brand-emerald focus:ring-1 focus:ring-brand-emerald/30 read-only:cursor-default read-only:opacity-80"
            />
          </div>

          <div>
            <label htmlFor="workflow-trigger-type" className="mb-1.5 block text-sm font-medium text-fm-text-secondary">
              Trigger type
            </label>
            <select
              id="workflow-trigger-type"
              value={form.triggerType || 'manual'}
              onChange={(event) => onChange('triggerType', event.target.value)}
              disabled={isReadOnly}
              className="w-full rounded-xl border border-border-default bg-bg-input px-4 py-3 text-sm text-fm-text-primary outline-none focus:border-brand-emerald focus:ring-1 focus:ring-brand-emerald/30 disabled:cursor-default disabled:opacity-80"
            >
              <option value="manual">Manual</option>
            </select>
          </div>

          <div>
            <label htmlFor="workflow-definition" className="mb-1.5 block text-sm font-medium text-fm-text-secondary">
              Workflow definition
            </label>
            <textarea
              id="workflow-definition"
              value={form.workflowDefinition}
              onChange={(event) => onChange('workflowDefinition', event.target.value)}
              placeholder={'Add the workflow definition or JSON configuration.'}
              rows={8}
              readOnly={isReadOnly}
              spellCheck={false}
              className="w-full resize-y rounded-xl border border-border-default bg-bg-input px-4 py-3 font-mono text-xs leading-5 text-fm-text-primary outline-none transition-colors placeholder:font-sans placeholder:text-fm-text-muted focus:border-brand-emerald focus:ring-1 focus:ring-brand-emerald/30 read-only:cursor-default read-only:opacity-80"
            />
          </div>

          {workflow && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border-default pt-4 text-xs text-fm-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock size={14} /> Created {formatDate(workflow.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap size={14} className="text-brand-emerald" /> Status: {formatStatus(workflow.status)}
              </span>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-lg border border-status-error/20 bg-status-error/10 px-3 py-2 text-sm text-status-error">
              {error}
            </p>
          )}

          <footer className="flex flex-col-reverse gap-3 border-t border-border-default pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSaving}>
              {isReadOnly ? 'Close' : 'Cancel'}
            </Button>
            {!isReadOnly && (
              <Button type="submit" isLoading={isSaving}>
                {mode === 'create' ? 'Create workflow' : 'Save changes'}
              </Button>
            )}
          </footer>
        </form>
      </section>
    </div>
  );
}

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [dialogMode, setDialogMode] = useState<DialogMode | null>(null);
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
  const [form, setForm] = useState<WorkflowPayload>(emptyForm);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [updatingIds, setUpdatingIds] = useState<Set<string>>(() => new Set());
  const [deletingIds, setDeletingIds] = useState<Set<string>>(() => new Set());

  // Workflow Execution State
  const [workflowToRun, setWorkflowToRun] = useState<Workflow | null>(null);
  const [activeExecution, setActiveExecution] = useState<WorkflowExecution | null>(null);
  const [recentExecutions, setRecentExecutions] = useState<Record<string, WorkflowExecution>>({});

  const loadWorkflows = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      setWorkflows(await fetchWorkflows());
    } catch (error) {
      setLoadError(getWorkflowErrorMessage(error, 'Could not load your workflows.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkflows();
  }, [loadWorkflows]);

  const filteredWorkflows = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return workflows.filter((workflow) => {
      const matchesStatus = statusFilter === 'all' || workflow.status === statusFilter;
      const searchableText = [
        workflow.name,
        workflow.description ?? '',
        workflow.triggerType ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return matchesStatus && (!normalizedSearch || searchableText.includes(normalizedSearch));
    });
  }, [search, statusFilter, workflows]);

  function closeDialog() {
    if (isSaving) return;
    setDialogMode(null);
    setSelectedWorkflow(null);
    setForm(emptyForm);
    setFormError('');
  }

  function openCreateDialog() {
    setSelectedWorkflow(null);
    setForm(emptyForm);
    setFormError('');
    setDialogMode('create');
  }

  function openWorkflowDialog(mode: 'view' | 'edit', workflow: Workflow) {
    setSelectedWorkflow(workflow);
    setForm(getWorkflowForm(workflow));
    setFormError('');
    setDialogMode(mode);
  }

  function changeForm(field: keyof WorkflowPayload, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialogMode || dialogMode === 'view') return;

    const payload: WorkflowPayload = {
      name: form.name.trim(),
      description: form.description.trim(),
      triggerType: form.triggerType.trim(),
      workflowDefinition: form.workflowDefinition.trim(),
    };
    if (!payload.name) {
      setFormError('Enter a workflow name.');
      return;
    }
    if (!payload.workflowDefinition) {
      setFormError('Enter a workflow definition.');
      return;
    }

    setIsSaving(true);
    setFormError('');
    try {
      if (dialogMode === 'create') {
        await createWorkflow(payload);
        toast.success('Workflow created.');
      } else if (selectedWorkflow) {
        await updateWorkflow(selectedWorkflow.id, payload);
        toast.success('Workflow updated.');
      }
      closeDialogAfterSave();
      await loadWorkflows();
    } catch (error) {
      setFormError(getWorkflowErrorMessage(error, 'Could not save this workflow.'));
    } finally {
      setIsSaving(false);
    }
  }

  function closeDialogAfterSave() {
    setDialogMode(null);
    setSelectedWorkflow(null);
    setForm(emptyForm);
    setFormError('');
  }

  async function handleStatusChange(workflow: Workflow, status: WorkflowStatus) {
    if (workflow.status === status) return;
    setUpdatingIds((current) => new Set(current).add(workflow.id));
    try {
      await updateWorkflowStatus(workflow.id, status);
      toast.success(`Workflow moved to ${formatStatus(status).toLowerCase()}.`);
      await loadWorkflows();
    } catch (error) {
      toast.error(getWorkflowErrorMessage(error, 'Could not update workflow status.'));
    } finally {
      setUpdatingIds((current) => {
        const next = new Set(current);
        next.delete(workflow.id);
        return next;
      });
    }
  }

  async function handleDelete(workflow: Workflow) {
    const confirmed = window.confirm(
      `Delete "${workflow.name}"? This action cannot be undone.`,
    );
    if (!confirmed) return;

    setDeletingIds((current) => new Set(current).add(workflow.id));
    try {
      await deleteWorkflow(workflow.id);
      toast.success('Workflow deleted.');
      await loadWorkflows();
    } catch (error) {
      toast.error(getWorkflowErrorMessage(error, 'Could not delete this workflow.'));
    } finally {
      setDeletingIds((current) => {
        const next = new Set(current);
        next.delete(workflow.id);
        return next;
      });
    }
  }

  // --- Workflow Execution Handlers ---
  function handleOpenRunModal(workflow: Workflow) {
    setWorkflowToRun(workflow);
  }


  async function handleCancelExecution() {
    if (!activeExecution || activeExecution.status !== 'RUNNING') return;
    try {
      const updated = await cancelExecution(activeExecution.id);
      setActiveExecution(updated);
      setRecentExecutions((prev) => ({
        ...prev,
        [activeExecution.workflowId]: updated,
      }));
      toast.success('Workflow execution cancelled.');
      void loadWorkflows();
    } catch (error) {
      toast.error(getExecError(error, 'Could not cancel execution.'));
    }
  }

  async function handleRerunExecution() {
    if (!activeExecution) return;
    try {
      const execution = await executeWorkflow(
        activeExecution.workflowId,
        activeExecution.input,
        activeExecution.triggerType,
      );
      setActiveExecution(execution);
      setRecentExecutions((prev) => ({
        ...prev,
        [execution.workflowId]: execution,
      }));
      toast.success('Workflow re-run completed.');
      void loadWorkflows();
    } catch (err) {
      toast.error(getExecError(err, 'Failed to re-run workflow.'));
    }
  }

  return (
    <div className="fm-workflows-page mx-auto w-full max-w-[1500px] space-y-6 p-4 sm:p-6 xl:p-8">
      <header className="fm-workflows-heading flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-emerald">Workflow Studio</p>
          <h1 className="mt-1 text-2xl font-bold text-fm-text-primary sm:text-3xl tracking-tight">
            Workflow Pipelines
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-fm-text-muted">
            Create, trigger, monitor, and inspect node-by-node execution pipelines in real time.
          </p>
        </div>
        <div className="fm-workflows-heading-actions flex items-center gap-2.5">
          {Object.keys(recentExecutions).length > 0 && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const latest = Object.values(recentExecutions)[0];
                if (latest) setActiveExecution(latest);
              }}
              className="text-brand-mint border-brand-emerald/30"
            >
              <Layers size={16} />
              Recent Execution
            </Button>
          )}
          <Button onClick={openCreateDialog} className="w-full sm:w-auto">
            <Plus size={18} />
            Create workflow
          </Button>
        </div>
      </header>

      {/* Filter / Search Bar */}
      <section className="fm-workflows-filters rounded-2xl border border-border-default bg-bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search workflows</span>
            <Search
              size={17}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fm-text-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search workflows..."
              className="w-full rounded-xl border border-border-default bg-bg-input py-3 pl-10 pr-4 text-sm text-fm-text-primary outline-none transition-colors placeholder:text-fm-text-muted focus:border-brand-emerald"
            />
          </label>
          <label className="md:w-48">
            <span className="sr-only">Filter by status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-3 text-sm text-fm-text-primary outline-none focus:border-brand-emerald"
            >
              <option value="all">All statuses</option>
              {workflowStatuses.map((status) => (
                <option key={status} value={status}>
                  {formatStatus(status)}
                </option>
              ))}
            </select>
          </label>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void loadWorkflows()}
            disabled={isLoading}
            aria-label="Refresh workflows"
            className="min-h-11 px-3"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            <span className="md:hidden">Refresh</span>
          </Button>
        </div>
      </section>

      {loadError && (
        <section
          role="alert"
          className="fm-workflows-error flex flex-col gap-3 rounded-xl border border-status-error/20 bg-status-error/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-status-error">{loadError}</p>
          <Button type="button" variant="secondary" size="sm" onClick={() => void loadWorkflows()}>
            Try again
          </Button>
        </section>
      )}

      {isLoading && workflows.length === 0 ? (
        <section
          aria-label="Loading workflows"
          className="fm-workflows-grid grid grid-cols-1 gap-4 xl:grid-cols-2"
        >
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="fm-workflow-skeleton h-52 animate-pulse rounded-2xl border border-border-default bg-bg-card"
            />
          ))}
        </section>
      ) : loadError && workflows.length === 0 ? null : filteredWorkflows.length === 0 ? (
        <section className="fm-workflows-empty flex min-h-72 flex-col items-center justify-center rounded-2xl border border-border-default bg-bg-card px-6 py-10 text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-emerald/25 bg-brand-emerald/10 text-brand-emerald">
            {search || statusFilter !== 'all' ? <Search size={24} /> : <WorkflowIcon size={25} />}
          </span>
          <h2 className="text-base font-semibold text-fm-text-primary">
            {search || statusFilter !== 'all' ? 'No matching workflows' : 'No workflows yet'}
          </h2>
          <p className="mt-1 max-w-md text-sm leading-6 text-fm-text-muted">
            {search || statusFilter !== 'all'
              ? 'Try another search or status filter.'
              : 'Create your first workflow to start organizing your automation configurations.'}
          </p>
          {!search && statusFilter === 'all' && (
            <Button onClick={openCreateDialog} size="sm" className="mt-5">
              <Plus size={16} />
              Create workflow
            </Button>
          )}
          {(search || statusFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
              }}
              className="mt-4 text-sm font-medium text-brand-emerald hover:text-brand-mint cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </section>
      ) : (
        <section className="fm-workflow-list" aria-label="Workflow list">
          <div className="fm-workflow-count mb-3 flex items-center justify-between text-xs text-fm-text-muted">
            <span>
              {filteredWorkflows.length} {filteredWorkflows.length === 1 ? 'workflow' : 'workflows'}
              {search || statusFilter !== 'all' ? ' found' : ''}
            </span>
            {isLoading && <span>Refreshing…</span>}
          </div>

          <div className="fm-workflows-grid grid grid-cols-1 gap-4 xl:grid-cols-2">
            {filteredWorkflows.map((workflow) => {
              const isUpdating = updatingIds.has(workflow.id);
              const isDeleting = deletingIds.has(workflow.id);
              const execution = recentExecutions[workflow.id];
              const isRunning = execution?.status === 'RUNNING';

              return (
                <article
                  key={workflow.id}
                  className="fm-workflow-card relative flex min-w-0 flex-col rounded-2xl border border-border-default bg-bg-card p-5 transition-colors hover:border-border-hover sm:p-6 group"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="break-words text-base font-semibold text-fm-text-primary">
                          {workflow.name}
                        </h2>
                        {/* Status badge */}
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusStyles[workflow.status]}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              workflow.status === 'active'
                                ? 'bg-status-success'
                                : workflow.status === 'inactive'
                                  ? 'bg-status-warning'
                                  : 'bg-fm-text-muted'
                            }`}
                          />
                          {formatStatus(workflow.status)}
                        </span>
                      </div>

                      {/* Execution telemetry pill if run recently */}
                      {execution && (
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveExecution(execution)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium border transition-colors cursor-pointer ${
                              execution.status === 'RUNNING'
                                ? 'bg-brand-emerald/15 border-brand-emerald/40 text-brand-mint animate-pulse'
                                : execution.status === 'COMPLETED'
                                  ? 'bg-status-success/10 border-status-success/20 text-status-success hover:bg-status-success/20'
                                  : execution.status === 'CANCELLED'
                                    ? 'bg-status-warning/10 border-status-warning/20 text-status-warning hover:bg-status-warning/20'
                                    : 'bg-status-error/10 border-status-error/20 text-status-error hover:bg-status-error/20'
                            }`}
                          >
                            {execution.status === 'RUNNING' && <Loader2 size={12} className="animate-spin text-brand-emerald" />}
                            {execution.status === 'COMPLETED' && <CheckCircle2 size={12} />}
                            {execution.status === 'CANCELLED' && <Ban size={12} />}
                            {execution.status === 'FAILED' && <AlertCircle size={12} />}
                            <span>Run: {execution.status}</span>
                            {execution.durationMs !== undefined && (
                              <span className="text-[10px] opacity-75">({execution.durationMs}ms)</span>
                            )}
                            <span className="text-[10px] text-brand-mint underline ml-1">View</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <label className="flex shrink-0 flex-col items-start gap-1 text-[11px] text-fm-text-muted">
                      <span>Status</span>
                      <select
                        aria-label={`Change status for ${workflow.name}`}
                        value={workflow.status}
                        disabled={isUpdating || isDeleting}
                        onChange={(event) =>
                          void handleStatusChange(
                            workflow,
                            event.target.value as WorkflowStatus,
                          )
                        }
                        className="rounded-lg border border-border-default bg-bg-input px-2.5 py-1.5 text-xs text-fm-text-primary outline-none focus:border-brand-emerald disabled:opacity-50"
                      >
                        {workflowStatuses.map((status) => (
                          <option key={status} value={status}>
                            {formatStatus(status)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <p className="mt-3.5 min-h-10 whitespace-pre-wrap break-words text-sm leading-5 text-fm-text-muted">
                    {workflow.description?.trim() || 'No description provided.'}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border-default pt-4 text-xs text-fm-text-muted">
                    <span className="inline-flex max-w-full items-center gap-1.5">
                      <Zap size={14} className="shrink-0 text-brand-emerald" />
                      <span className="truncate">
                        {workflow.triggerType?.trim() || 'manual'}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock size={14} />
                      Updated {formatDate(workflow.updatedAt)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <FileJson2 size={14} />
                      {workflow.workflowDefinition?.trim() ? 'Definition added' : 'Default definition'}
                    </span>
                  </div>

                  {/* Actions Bar */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-default/60">
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleOpenRunModal(workflow)}
                        disabled={isRunning || isDeleting}
                        className="bg-brand-emerald hover:bg-brand-emerald-hover text-white shadow-sm"
                      >
                        {isRunning ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} className="fill-white" />}
                        {isRunning ? 'Running…' : 'Run'}
                      </Button>

                      {execution && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setActiveExecution(execution)}
                        >
                          <Layers size={14} />
                          Results
                        </Button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => openWorkflowDialog('view', workflow)}
                        disabled={isDeleting}
                      >
                        <Eye size={15} />
                        View
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => openWorkflowDialog('edit', workflow)}
                        disabled={isDeleting}
                      >
                        <Pencil size={15} />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleDelete(workflow)}
                        disabled={isDeleting || isUpdating}
                        className="text-status-error hover:bg-status-error/10 hover:text-status-error"
                      >
                        <Trash2 size={15} />
                        {isDeleting ? 'Deleting…' : 'Delete'}
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Workflow Edit / Create / View Dialog */}
      {dialogMode && (
        <WorkflowDialog
          mode={dialogMode}
          workflow={selectedWorkflow}
          form={form}
          error={formError}
          isSaving={isSaving}
          onChange={changeForm}
          onClose={closeDialog}
          onSubmit={(event) => void handleSubmit(event)}
        />
      )}

      {/* Run Workflow Input Modal */}
      {workflowToRun && (
        <RunWorkflowModal
          workflow={workflowToRun}
          onClose={() => setWorkflowToRun(null)}
          onExecutionCompleted={(execution) => {
            setActiveExecution(execution);
            setRecentExecutions((p) => ({ ...p, [execution.workflowId]: execution }));
            void loadWorkflows();
          }}
        />
      )}

      {/* Node-by-Node Execution Results & Live Progress Panel */}
      {activeExecution && (
        <ExecutionResultsPanel
          execution={activeExecution}
          onClose={() => setActiveExecution(null)}
          onCancel={handleCancelExecution}
          onRerun={handleRerunExecution}
        />
      )}
    </div>
  );
}
