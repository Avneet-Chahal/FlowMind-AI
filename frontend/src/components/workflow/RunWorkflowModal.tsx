import { useState, type FormEvent } from 'react';
import { X, Play, AlertCircle, Code, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';
import type { Workflow } from '@/types';
import type { RunWorkflowPayload, WorkflowExecution } from '@/types/execution';
import { executeWorkflow, getExecutionErrorMessage } from '@/services/executionService';

interface RunWorkflowModalProps {
  workflow: Workflow;
  onClose: () => void;
  onRun?: (payload: RunWorkflowPayload) => void;
  onExecutionCompleted?: (execution: WorkflowExecution) => void;
}

const defaultPayloads: Record<string, object> = {
  manual: {
    event: 'manual_trigger',
    userContext: {
      environment: 'production',
      priority: 'high',
    },
    parameters: {
      batchSize: 50,
      autoRetry: true,
      notificationChannel: '#alerts-prod',
    },
  },
  webhook: {
    event: 'order_completed',
    payload: {
      orderId: 'ord_987214',
      customer: 'acme_corp',
      amountUsd: 1420.50,
    },
  },
  schedule: {
    cron: '0 0 * * *',
    scheduledRunTime: new Date().toISOString(),
  },
};

export default function RunWorkflowModal({
  workflow,
  onClose,
  onRun,
  onExecutionCompleted,
}: RunWorkflowModalProps) {
  const [triggerType, setTriggerType] = useState<string>(workflow.triggerType || 'manual');
  const [jsonText, setJsonText] = useState<string>(() => {
    const template = defaultPayloads[triggerType] || defaultPayloads.manual;
    return JSON.stringify(template, null, 2);
  });
  const [jsonError, setJsonError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleTriggerChange(type: string) {
    setTriggerType(type);
    const template = defaultPayloads[type] || defaultPayloads.manual;
    setJsonText(JSON.stringify(template, null, 2));
    setJsonError('');
  }

  function handleFormatJson() {
    try {
      const parsed = JSON.parse(jsonText);
      setJsonText(JSON.stringify(parsed, null, 2));
      setJsonError('');
    } catch {
      setJsonError('Invalid JSON structure. Please check commas and quotes.');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setJsonError('');
    let parsedInput: Record<string, unknown> = {};
    try {
      parsedInput = JSON.parse(jsonText);
    } catch {
      setJsonError('Invalid JSON input. Please provide a valid JSON object.');
      return;
    }

    setIsSubmitting(true);
    try {
      const execution = await executeWorkflow(workflow.id, parsedInput, triggerType);
      toast.success(`Workflow "${workflow.name}" completed successfully.`);
      if (onExecutionCompleted) {
        onExecutionCompleted(execution);
      }
      if (onRun) {
        onRun({
          triggerType,
          input: parsedInput,
        });
      }
      onClose();
    } catch (err) {
      const errMsg = getExecutionErrorMessage(err, 'Failed to execute workflow.');
      setJsonError(errMsg);
      toast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="run-workflow-title"
        className="my-auto max-h-[92vh] w-full max-w-xl overflow-hidden rounded-2xl border border-border-default bg-bg-card shadow-2xl flex flex-col"
      >
        <header className="flex items-center justify-between border-b border-border-default bg-bg-card px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
              <Play size={16} className="fill-brand-emerald text-brand-emerald" />
            </span>
            <div>
              <h2 id="run-workflow-title" className="text-base font-semibold text-fm-text-primary">
                Run Workflow
              </h2>
              <p className="text-xs text-fm-text-muted truncate max-w-sm">
                {workflow.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-2 text-fm-text-muted hover:bg-bg-elevated hover:text-fm-text-primary transition-colors disabled:opacity-50 cursor-pointer"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Trigger type */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-fm-text-muted mb-2">
              Trigger Source
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'manual', label: 'Manual' },
                { id: 'webhook', label: 'Webhook' },
                { id: 'schedule', label: 'Schedule' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTriggerChange(item.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all text-center cursor-pointer ${
                    triggerType === item.id
                      ? 'bg-brand-emerald/15 border-brand-emerald text-brand-mint shadow-sm'
                      : 'bg-bg-input border-border-default text-fm-text-secondary hover:border-border-hover'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Input JSON Editor */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="payload-input" className="text-xs font-semibold uppercase tracking-wider text-fm-text-muted flex items-center gap-1.5">
                <Code size={13} className="text-brand-emerald" />
                Input Payload (JSON)
              </label>
              <button
                type="button"
                onClick={handleFormatJson}
                className="text-[11px] font-medium text-brand-mint hover:underline cursor-pointer"
              >
                Format JSON
              </button>
            </div>

            <textarea
              id="payload-input"
              rows={9}
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                setJsonError('');
              }}
              spellCheck={false}
              className="w-full rounded-xl border border-border-default bg-bg-input p-3.5 font-mono text-xs leading-5 text-fm-text-primary outline-none transition-colors placeholder:text-fm-text-muted focus:border-brand-emerald focus:ring-1 focus:ring-brand-emerald/30"
              placeholder="{}"
            />

            {jsonError && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-status-error">
                <AlertCircle size={14} className="shrink-0" />
                {jsonError}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border-default/60 bg-bg-elevated/40 p-3 flex items-start gap-2.5 text-xs text-fm-text-muted">
            <Sparkles size={15} className="mt-0.5 shrink-0 text-brand-emerald" />
            <span>
              This will trigger pipeline node routing, telemetry logging, and output evaluation in real time.
            </span>
          </div>

          <footer className="flex items-center justify-end gap-3 pt-3 border-t border-border-default">
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              <Play size={15} className="fill-white" />
              Start Execution
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
}
