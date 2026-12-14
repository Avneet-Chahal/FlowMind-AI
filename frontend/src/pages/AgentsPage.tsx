import {
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
  type FormEvent,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  Bot,
  Check,
  FileSearch,
  FileText,
  Loader2,
  MessageSquareText,
  Plus,
  RotateCcw,
  Send,
  Settings2,
  Sparkles,
  Workflow,
  X,
  Search,
  Trash2,
  Play,
  Cpu,
  Layers,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';
import {
  executeAgent,
  getAIErrorMessage,
  getUserKnowledgeBaseId,
  type AgentChatTurn,
  type AgentExecutionResult,
  type AgentToolName,
  type SourceReference,
} from '@/services/ai';
import {
  fetchAgents,
  createAgent,
  updateAgent,
  deleteAgent as apiDeleteAgent,
  getAgentErrorMessage,
  type AgentModel,
} from '@/services/agentService';
import { useAuthStore } from '@/store/authStore';
import '@/styles/agents.css';

export type AgentProfile = AgentModel;

const AGENT_STATUS_STYLES: Record<AgentProfile['status'], string> = {
  active: 'border-status-success/30 bg-status-success/15 text-status-success',
  idle: 'border-border-default bg-bg-elevated text-fm-text-muted',
  testing: 'border-brand-emerald/30 bg-brand-emerald/15 text-brand-mint',
};

function formatAgentStatus(status: AgentProfile['status']): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  result?: Pick<
    AgentExecutionResult,
    'execution_steps' | 'tools_executed' | 'sources'
  >;
}

interface RetryContext {
  message: string;
  history: AgentChatTurn[];
  agent: AgentProfile;
  sessionId: string;
}

const TOOL_OPTIONS: Array<{
  id: AgentToolName;
  title: string;
  description: string;
  icon: typeof FileSearch;
}> = [
  {
    id: 'knowledge_search',
    title: 'Knowledge search',
    description: 'Find relevant passages in your indexed documents.',
    icon: FileSearch,
  },
  {
    id: 'document_analysis',
    title: 'Document analysis',
    description: 'Summarize, explain, or answer from retrieved content.',
    icon: FileText,
  },
  {
    id: 'workflow_information',
    title: 'Workflow information',
    description: 'Read details about workflows owned by your account.',
    icon: Workflow,
  },
];

const MODEL_OPTIONS = [
  {
    id: 'gemini-1.5-pro',
    name: 'Gemini 1.5 Pro',
    tag: 'Deep Reasoning & Synthesis',
    badge: 'Recommended',
  },
  {
    id: 'gemini-1.5-flash',
    name: 'Gemini 1.5 Flash',
    tag: 'Low Latency & High Speed',
    badge: 'Fast',
  },
  {
    id: 'gemini-2.0-flash',
    name: 'Gemini 2.0 Flash',
    tag: 'Next-Gen Frontier Speed',
    badge: 'Preview',
  },
];

const QUICK_PROMPTS = [
  'Summarize my indexed documents',
  'What workflows are currently configured?',
  'Explain key insights from my uploaded files',
];

function toolTitle(toolName: string): string {
  return TOOL_OPTIONS.find((option) => option.id === toolName)?.title ?? toolName;
}

// Dialog for Creating or Editing an Agent
function AgentConfigDialog({
  initialAgent,
  onClose,
  onSave,
}: {
  initialAgent: AgentProfile | null;
  onClose: () => void;
  onSave: (agent: AgentProfile) => Promise<boolean>;
}) {
  const [name, setName] = useState(initialAgent?.name ?? '');
  const [description, setDescription] = useState(initialAgent?.description ?? '');
  const [instructions, setInstructions] = useState(initialAgent?.instructions ?? '');
  const [model, setModel] = useState(initialAgent?.model ?? 'gemini-1.5-pro');
  const [status, setStatus] = useState<'active' | 'idle' | 'testing'>(
    initialAgent?.status ?? 'active',
  );
  const [temperature, setTemperature] = useState(initialAgent?.temperature ?? 0.3);
  const [tools, setTools] = useState<AgentToolName[]>(
    initialAgent?.tools ?? ['knowledge_search', 'document_analysis'],
  );
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function toggleTool(toolName: AgentToolName) {
    setTools((current) =>
      current.includes(toolName)
        ? current.filter((item) => item !== toolName)
        : [...current, toolName],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setFormError('Agent name is required.');
      return;
    }
    if (!instructions.trim()) {
      setFormError('Agent system instructions are required.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    try {
      const saved = await onSave({
        id: initialAgent?.id ?? '',
        name: name.trim(),
        description: description.trim(),
        instructions: instructions.trim(),
        tools,
        model,
        status,
        temperature,
        isCustom: true,
      });
      if (saved) onClose();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose();
      }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        className="fm-agent-config-dialog max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border-default bg-bg-card shadow-2xl"
      >
        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="flex items-start justify-between gap-4 border-b border-border-default px-6 py-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-emerald">
                Agent Configuration
              </p>
              <h2 className="mt-1 text-xl font-bold text-fm-text-primary">
                {initialAgent ? 'Edit Agent Profile' : 'Configure New AI Agent'}
              </h2>
              <p className="mt-1 text-xs text-fm-text-muted">
                Specify reasoning model, tool capabilities, and system directives.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg p-2 text-fm-text-muted hover:bg-bg-elevated hover:text-fm-text-primary transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="space-y-4 px-6 py-5">
            {/* Name & Description */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-fm-text-secondary">
                  Agent Name
                </span>
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  placeholder="e.g. Compliance Auditor"
                  className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2.5 text-sm text-fm-text-primary outline-none transition placeholder:text-fm-text-muted focus:border-brand-emerald"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-fm-text-secondary">
                  Short Description
                </span>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={240}
                  placeholder="e.g. Reviews files against SOC-2 controls"
                  className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2.5 text-sm text-fm-text-primary outline-none transition placeholder:text-fm-text-muted focus:border-brand-emerald"
                />
              </label>
            </div>

            {/* Model Selection */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-fm-text-secondary">
                Inference & Reasoning Model
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {MODEL_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setModel(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      model === opt.id
                        ? 'border-brand-emerald bg-brand-emerald/15 shadow-sm'
                        : 'border-border-default bg-bg-input hover:border-border-hover'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-fm-text-primary flex items-center gap-1.5">
                        <Cpu size={14} className="text-brand-emerald" />
                        {opt.name}
                      </span>
                    </div>
                    <p className="text-[10px] text-fm-text-muted">{opt.tag}</p>
                    <span className="mt-2 inline-block px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-bg-elevated text-brand-mint border border-border-default">
                      {opt.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Instructions Prompt */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="agent-instructions"
                  className="text-xs font-semibold text-fm-text-secondary"
                >
                  System Instructions & Persona
                </label>
                <span className="text-[10px] text-fm-text-muted">
                  {instructions.length}/4000
                </span>
              </div>
              <textarea
                id="agent-instructions"
                rows={4}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                maxLength={4000}
                placeholder="Direct the agent on tool usage, reasoning style, and output requirements..."
                className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2.5 font-mono text-xs text-fm-text-primary outline-none transition placeholder:text-fm-text-muted focus:border-brand-emerald"
              />
            </div>

            {/* Enabled Tool Permissions */}
            <div>
              <span className="mb-2 block text-xs font-semibold text-fm-text-secondary">
                Enabled Tools & Access Grants
              </span>
              <div className="grid gap-2 sm:grid-cols-3">
                {TOOL_OPTIONS.map((tool) => {
                  const enabled = tools.includes(tool.id);
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => toggleTool(tool.id)}
                      className={`flex flex-col justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        enabled
                          ? 'border-brand-emerald/50 bg-brand-emerald/10 shadow-sm'
                          : 'border-border-default bg-bg-input opacity-70 hover:opacity-100 hover:border-border-hover'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Icon size={16} className={enabled ? 'text-brand-mint' : 'text-fm-text-muted'} />
                          <span
                            className={`h-4 w-4 rounded flex items-center justify-center text-[10px] border ${
                              enabled
                                ? 'bg-brand-emerald border-brand-emerald text-white'
                                : 'border-border-default bg-bg-elevated'
                            }`}
                          >
                            {enabled && <Check size={11} />}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-fm-text-primary">{tool.title}</p>
                        <p className="mt-1 text-[10px] leading-relaxed text-fm-text-muted">
                          {tool.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Status & Creativity Temperature */}
            <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-border-default">
              <div>
                <label className="block text-xs font-semibold text-fm-text-secondary mb-1.5">
                  Deployment Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'active' | 'idle' | 'testing')}
                  className="w-full rounded-xl border border-border-default bg-bg-input px-3 py-2 text-xs text-fm-text-primary outline-none focus:border-brand-emerald cursor-pointer"
                >
                  <option value="active">Active (Available for Workflows)</option>
                  <option value="idle">Inactive (Paused)</option>
                  <option value="testing">Testing (Experimental)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-fm-text-secondary">
                    Sampling Temperature
                  </label>
                  <span className="font-mono text-xs text-brand-mint font-semibold">
                    {temperature}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full accent-brand-emerald cursor-pointer"
                />
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs text-status-error flex items-center gap-1.5">
                <AlertCircle size={14} /> {formError}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 border-t border-border-default px-6 py-4">
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting} disabled={isSubmitting}>
              <Check size={15} />
              {isSubmitting ? 'Saving…' : 'Save Agent'}
            </Button>
          </div>
        </form>
      </motion.section>
    </div>
  );
}

// Source Citation Component
function SourceCitations({ sources }: { sources: SourceReference[] }) {
  if (!sources.length) {
    return (
      <p className="mt-3 rounded-lg border border-border-default bg-bg-secondary/70 px-3 py-2 text-xs leading-5 text-fm-text-muted">
        No matching document passages were returned for this response.
      </p>
    );
  }

  return (
    <div className="mt-4 border-t border-border-default/80 pt-3">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-fm-text-muted">
        Sources Grounding · {sources.length}
      </p>
      <ul className="space-y-1.5">
        {sources.map((source) => {
          const relevance = Math.round(
            Math.max(0, Math.min(1, source.relevance_score)) * 100,
          );
          return (
            <li
              key={`${source.document_id}-${source.chunk_index}`}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-border-default bg-bg-primary/70 px-3 py-2 text-xs"
            >
              <span className="flex min-w-0 flex-1 items-center gap-2 font-medium text-fm-text-secondary">
                <FileText size={13} className="shrink-0 text-brand-emerald" />
                <span className="truncate">{source.document_name}</span>
              </span>
              <span className="shrink-0 text-[10px] text-fm-text-muted">
                Chunk {source.chunk_index + 1}
                {source.page !== null && source.page !== undefined
                  ? ` · p. ${source.page}`
                  : ''}
              </span>
              <span className="shrink-0 rounded-full bg-brand-emerald/15 px-2 py-0.5 text-[10px] font-mono font-medium text-brand-mint">
                {relevance}% match
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Agent Execution Trace Details
function AgentResultDetails({
  result,
}: {
  result: NonNullable<AgentMessage['result']>;
}) {
  const knowledgeToolUsed = result.tools_executed.some(
    ({ name }) => name === 'knowledge_search' || name === 'document_analysis',
  );
  return (
    <div className="mt-3 space-y-2.5">
      {result.execution_steps.length > 0 && (
        <details className="group rounded-xl border border-border-default bg-bg-secondary/60">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-xs font-medium text-fm-text-secondary">
            <span className="flex items-center gap-2">
              <Activity size={14} className="text-brand-emerald" />
              Agent Step Trace
              <span className="rounded-full bg-bg-elevated px-2 py-0.5 text-[10px] text-brand-mint font-mono">
                {result.execution_steps.length} steps
              </span>
            </span>
            <span className="text-[10px] text-fm-text-muted group-open:rotate-180 transition-transform">
              ▼
            </span>
          </summary>
          <ol className="divide-y divide-border-default/70 border-t border-border-default/70">
            {result.execution_steps.map((step, index) => (
              <li
                key={`${step.node}-${index}`}
                className="flex items-start gap-3 px-3.5 py-2.5 text-xs"
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-emerald/20 text-[10px] font-mono text-brand-mint">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-fm-text-primary capitalize">
                      {step.node} node
                    </span>
                    {step.tool_name && (
                      <span className="rounded bg-bg-elevated px-1.5 py-0.5 text-[10px] font-mono text-brand-mint">
                        {step.tool_name}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-fm-text-muted">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </details>
      )}

      {result.tools_executed.length > 0 && (
        <div className="rounded-xl border border-border-default bg-bg-secondary/60 p-3">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-fm-text-muted">
            Tools Executed ({result.tools_executed.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {result.tools_executed.map((tool, index) => (
              <div
                key={`${tool.name}-${index}`}
                className="rounded-lg border border-border-default bg-bg-primary/70 px-2.5 py-1.5 text-xs"
              >
                <span className="font-semibold text-brand-mint">{tool.name}</span>
                {tool.query && (
                  <span className="text-fm-text-muted truncate max-w-xs block text-[10px]">
                    Query: "{tool.query}"
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {knowledgeToolUsed && <SourceCitations sources={result.sources} />}
    </div>
  );
}

export default function AgentsPage() {
  const userId = useAuthStore((state) => state.user?.id);
  if (!userId) {
    return (
      <div
        role="status"
        className="fm-agents-page flex min-h-[50vh] items-center justify-center text-sm text-fm-text-muted"
      >
        <Loader2 size={24} className="animate-spin text-brand-emerald mr-2" />
        Loading your agent workspace…
      </div>
    );
  }
  return <AgentWorkspace key={userId} userId={userId} />;
}

function AgentWorkspace({ userId }: { userId: string }) {
  const [agents, setAgents] = useState<AgentProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');
  const knowledgeBaseId = getUserKnowledgeBaseId(userId);

  // Active view mode: 'chat' for interactive test panel, 'grid' for all agents overview
  const [viewMode, setViewMode] = useState<'chat' | 'grid'>('chat');

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'builtin' | 'custom'>('all');
  const [modelFilter, setModelFilter] = useState<string>('all');

  // Chat State
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());
  const [isExecuting, setIsExecuting] = useState(false);
  const [error, setError] = useState('');
  const [retryContext, setRetryContext] = useState<RetryContext | null>(null);

  // Modals State
  const [configOpen, setConfigOpen] = useState(false);
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);

  const loadAgents = useCallback(async (preferredId?: string) => {
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await fetchAgents();
      setAgents(data);
      if (preferredId && data.some((a) => a.id === preferredId)) {
        setSelectedAgentId(preferredId);
      } else if (data.length > 0) {
        setSelectedAgentId((current) =>
          current && data.some((a) => a.id === current) ? current : data[0].id,
        );
      } else {
        setSelectedAgentId('');
      }
    } catch (err) {
      setLoadError(getAgentErrorMessage(err, 'Could not load AI agents from server.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents]);

  useEffect(() => {
    conversationRef.current?.scrollTo({
      top: conversationRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, isExecuting]);

  const selectedAgent =
    agents.find((agent) => agent.id === selectedAgentId) ?? agents[0];
  const editingAgent =
    agents.find((agent) => agent.id === editingAgentId) ?? null;

  // Filtered agents
  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return agents.filter((agent) => {
      const matchQ =
        !q ||
        agent.name.toLowerCase().includes(q) ||
        agent.description.toLowerCase().includes(q) ||
        agent.model.toLowerCase().includes(q);

      const matchType =
        typeFilter === 'all'
          ? true
          : typeFilter === 'custom'
          ? agent.isCustom
          : !agent.isCustom;

      const matchModel = modelFilter === 'all' || agent.model === modelFilter;

      return matchQ && matchType && matchModel;
    });
  }, [agents, search, typeFilter, modelFilter]);

  function resetConversation() {
    setMessages([]);
    setDraft('');
    setError('');
    setRetryContext(null);
    setSessionId(crypto.randomUUID());
  }

  function selectAgent(agentId: string) {
    if (isExecuting || agentId === selectedAgentId) return;
    setSelectedAgentId(agentId);
    resetConversation();
  }

  async function saveAgent(agent: AgentProfile): Promise<boolean> {
    const isEdit = Boolean(editingAgentId);
    try {
      let saved: AgentProfile;
      if (isEdit && editingAgentId) {
        saved = await updateAgent(editingAgentId, {
          name: agent.name,
          description: agent.description,
          instructions: agent.instructions,
          tools: agent.tools,
          status: agent.status,
        });
        toast.success(`Agent "${saved.name}" updated successfully.`);
      } else {
        saved = await createAgent({
          name: agent.name,
          description: agent.description,
          instructions: agent.instructions,
          tools: agent.tools,
          status: agent.status,
        });
        toast.success(`Agent "${saved.name}" created successfully.`);
      }
      await loadAgents(saved.id);
      resetConversation();
      return true;
    } catch (err) {
      toast.error(getAgentErrorMessage(err, 'Failed to save agent profile.'));
      return false;
    }
  }

  async function deleteAgent(agentId: string) {
    const target = agents.find((a) => a.id === agentId);
    if (!target || isExecuting) return;
    if (!window.confirm(`Delete "${target.name}"? This action cannot be undone.`)) return;

    try {
      await apiDeleteAgent(agentId);
      toast.success(`Agent "${target.name}" deleted.`);
      const remaining = agents.filter((a) => a.id !== agentId);
      setAgents(remaining);
      setSelectedAgentId(remaining[0]?.id ?? '');
      resetConversation();
    } catch (err) {
      toast.error(getAgentErrorMessage(err, 'Could not delete agent.'));
    }
  }

  async function runAgent(
    message: string,
    history: AgentChatTurn[],
    agent: AgentProfile,
    currentSessionId: string,
  ) {
    setIsExecuting(true);
    setError('');
    setRetryContext(null);
    try {
      const result = await executeAgent({
        message,
        agent_id: agent.id,
        agent_name: agent.name,
        instructions: agent.instructions,
        session_id: currentSessionId,
        ...(agent.tools.some(
          (tool) => tool === 'knowledge_search' || tool === 'document_analysis',
        )
          ? { knowledge_base_id: knowledgeBaseId }
          : {}),
        enabled_tools: agent.tools,
        history,
      });

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: result.answer,
          result: {
            execution_steps: result.execution_steps,
            tools_executed: result.tools_executed,
            sources: result.sources,
          },
        },
      ]);
    } catch (requestError) {
      const parsedError = getAIErrorMessage(
        requestError,
        'Agent execution failed. Check system instruction constraints or model quotas.',
      );
      setError(parsedError);
      setRetryContext({
        message,
        history,
        agent,
        sessionId: currentSessionId,
      });
    } finally {
      setIsExecuting(false);
    }
  }

  async function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || !selectedAgent || isExecuting) return;

    const history = messages
      .slice(-40)
      .map(({ role, content }) => ({ role, content }));

    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: 'user', content: message },
    ]);
    setDraft('');
    await runAgent(message, history, selectedAgent, sessionId);
  }

  function retryLastRequest() {
    if (!retryContext || isExecuting) return;
    void runAgent(
      retryContext.message,
      retryContext.history,
      retryContext.agent,
      retryContext.sessionId,
    );
  }

  function sendQuickPrompt(prompt: string) {
    if (!selectedAgent || isExecuting) return;
    const history = messages
      .slice(-40)
      .map(({ role, content }) => ({ role, content }));
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: 'user', content: prompt },
    ]);
    void runAgent(prompt, history, selectedAgent, sessionId);
  }

  return (
    <div className="fm-agents-page mx-auto w-full max-w-[1600px] space-y-6 p-4 sm:p-6 xl:p-8">
      {/* Page Header */}
      <header className="fm-agents-header flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="fm-agents-header-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-emerald/30 bg-brand-emerald/15 text-brand-mint">
            <Bot size={22} />
          </span>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-emerald">
              Multi-Agent Orchestration
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-fm-text-primary sm:text-3xl">
              AI Agents Studio
            </h1>
            <p className="mt-1 max-w-2xl text-xs sm:text-sm text-fm-text-muted">
              Configure autonomous agents with custom tools, system instructions, and multi-modal models.
            </p>
          </div>
        </div>

        <div className="fm-agents-header-actions flex items-center gap-2.5">
          {/* View Mode Toggle */}
          <div className="fm-agents-view-toggle flex items-center p-1 rounded-xl bg-bg-card border border-border-default text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('chat')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'chat'
                  ? 'bg-brand-emerald text-white shadow-sm'
                  : 'text-fm-text-muted hover:text-fm-text-primary'
              }`}
            >
              <MessageSquareText size={14} />
              Interactive Chat
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'grid'
                  ? 'bg-brand-emerald text-white shadow-sm'
                  : 'text-fm-text-muted hover:text-fm-text-primary'
              }`}
            >
              <Layers size={14} />
              All Agents ({agents.length})
            </button>
          </div>

          <Button
            type="button"
            onClick={() => {
              setEditingAgentId(null);
              setConfigOpen(true);
            }}
            disabled={isExecuting}
          >
            <Plus size={16} />
            Create Agent
          </Button>
        </div>
      </header>

      {/* Loading, Error and Empty States */}
      {isLoading ? (
        <div className="fm-agents-state flex min-h-[440px] flex-col items-center justify-center rounded-2xl border border-border-default bg-bg-card p-12 text-center">
          <Loader2 size={32} className="animate-spin text-brand-emerald mb-3" />
          <h3 className="text-base font-semibold text-fm-text-primary">Loading AI agents…</h3>
          <p className="mt-1 text-xs text-fm-text-muted">Fetching configured agents from backend service</p>
        </div>
      ) : loadError ? (
        <div className="fm-agents-state fm-agents-state-error flex min-h-[440px] flex-col items-center justify-center rounded-2xl border border-status-error/30 bg-bg-card p-12 text-center">
          <AlertCircle size={32} className="text-status-error mb-3" />
          <h3 className="text-base font-semibold text-fm-text-primary">Failed to load agents</h3>
          <p className="mt-1 text-xs text-status-error max-w-md">{loadError}</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void loadAgents()}
            className="mt-4"
          >
            <RotateCcw size={14} />
            Retry
          </Button>
        </div>
      ) : agents.length === 0 ? (
        <div className="fm-agents-state fm-agents-state-empty flex min-h-[440px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-default bg-bg-card/50 p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border-default bg-bg-elevated text-brand-mint mb-3">
            <Bot size={28} />
          </div>
          <h3 className="text-base font-semibold text-fm-text-primary">No AI Agents configured yet</h3>
          <p className="mt-1 max-w-sm text-xs text-fm-text-muted">
            Configure an autonomous agent with custom tools and instructions to begin orchestrating workflows.
          </p>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingAgentId(null);
              setConfigOpen(true);
            }}
            className="mt-4"
          >
            <Plus size={15} />
            Create First Agent
          </Button>
        </div>
      ) : (
        <>
          {/* VIEW MODE 1: Interactive Chat / Test Panel */}
          {viewMode === 'chat' && (
            <div className="fm-agents-chat-layout grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]">
              {/* Left Agent Picker Sidebar */}
              <aside className="fm-agents-picker rounded-2xl border border-border-default bg-bg-card p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-border-default">
                  <span className="text-xs font-bold text-fm-text-primary">Configured Agents</span>
                  <span className="text-[10px] font-mono text-brand-mint bg-brand-emerald/10 px-2 py-0.5 rounded border border-brand-emerald/20">
                    {agents.length} Ready
                  </span>
                </div>

                <div className="space-y-1.5 overflow-y-auto max-h-[620px]">
                  {agents.map((agent) => {
                    const active = selectedAgent?.id === agent.id;
                    return (
                      <button
                        key={agent.id}
                        type="button"
                        onClick={() => selectAgent(agent.id)}
                        disabled={isExecuting}
                        className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? 'border-brand-emerald bg-brand-emerald/15 shadow-sm'
                            : 'border-transparent bg-transparent hover:border-border-default hover:bg-bg-elevated/40'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                              active
                                ? 'bg-brand-emerald text-white'
                                : 'bg-bg-elevated text-fm-text-muted'
                            }`}
                          >
                            <Bot size={16} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate text-xs font-bold text-fm-text-primary">
                                {agent.name}
                              </span>
                              {agent.isCustom && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase bg-bg-elevated text-brand-mint border border-border-default">
                                  Custom
                                </span>
                              )}
                            </div>
                            <p className="mt-1 line-clamp-1 text-[11px] text-fm-text-muted">
                              {agent.description || agent.instructions}
                            </p>
                            <div className="mt-2 flex items-center gap-2 text-[10px] text-fm-text-muted font-mono">
                              <span className="text-brand-mint">{agent.model.split('-').slice(1).join(' ')}</span>
                              <span>•</span>
                              <span>{agent.tools.length} tools</span>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* Right Interactive Chat Playground */}
              <main className="fm-agents-chat-panel flex min-h-[580px] min-w-0 flex-col overflow-hidden rounded-2xl border border-border-default bg-bg-card shadow-sm xl:min-h-[660px]">
                {/* Chat Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default px-5 py-3.5 bg-bg-card">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-emerald/15 text-brand-mint">
                      <Sparkles size={18} />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold text-fm-text-primary">
                          {selectedAgent?.name}
                        </h2>
                        {selectedAgent && (
                          <span className={`fm-agent-status inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-mono font-semibold ${AGENT_STATUS_STYLES[selectedAgent.status]}`}>
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {formatAgentStatus(selectedAgent.status)}
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-brand-mint px-2 py-0.5 rounded bg-bg-elevated border border-border-default">
                          {selectedAgent?.model}
                        </span>
                      </div>
                      <p className="text-[11px] text-fm-text-muted truncate max-w-md mt-0.5">
                        {selectedAgent?.description || 'Active AI assistant profile'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        if (!selectedAgent) return;
                        setEditingAgentId(selectedAgent.id);
                        setConfigOpen(true);
                      }}
                      disabled={isExecuting}
                    >
                      <Settings2 size={13} />
                      Configure
                    </Button>
                    {selectedAgent && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => void deleteAgent(selectedAgent.id)}
                        disabled={isExecuting}
                        className="text-status-error hover:bg-status-error/10 hover:text-status-error"
                      >
                        <Trash2 size={13} />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Chat Messages Log */}
                <div
                  ref={conversationRef}
                  aria-label="Agent Conversation"
                  aria-live="polite"
                  className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6"
                >
                  {messages.length === 0 ? (
                    <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center">
                      <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-emerald/25 bg-brand-emerald/15 text-brand-mint shadow-inner">
                        <Bot size={26} />
                      </span>
                      <h3 className="text-base font-bold text-fm-text-primary">
                        Test & Prompt {selectedAgent?.name}
                      </h3>
                      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-fm-text-muted">
                        Verify tool resolution, retrieval accuracy, and reasoning quality in real time.
                      </p>

                      <div className="mt-5 flex flex-wrap justify-center gap-2 max-w-lg">
                        {QUICK_PROMPTS.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => sendQuickPrompt(prompt)}
                            disabled={isExecuting}
                            className="rounded-xl border border-border-default bg-bg-elevated/50 px-3 py-1.5 text-xs text-fm-text-secondary hover:border-brand-emerald/50 hover:bg-bg-elevated hover:text-brand-mint transition cursor-pointer"
                          >
                            "{prompt}"
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <AnimatePresence initial={false}>
                      {messages.map((message) => (
                        <motion.article
                          key={message.id}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`flex gap-3 ${
                            message.role === 'user' ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          {message.role === 'assistant' && (
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-emerald/25 bg-brand-emerald/15 text-brand-mint">
                              <Sparkles size={15} />
                            </span>
                          )}
                          <div
                            className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[80%] ${
                              message.role === 'user'
                                ? 'rounded-br-sm border border-brand-emerald/30 bg-brand-emerald/20 text-fm-text-primary'
                                : 'rounded-bl-sm border border-border-default bg-bg-secondary/70 text-fm-text-secondary'
                            }`}
                          >
                            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-fm-text-muted">
                              {message.role === 'user' ? 'You' : selectedAgent?.name}
                            </p>
                            <p className="whitespace-pre-wrap break-words text-xs leading-relaxed sm:text-sm">
                              {message.content}
                            </p>
                            {message.role === 'assistant' && message.result && (
                              <AgentResultDetails result={message.result} />
                            )}
                          </div>
                        </motion.article>
                      ))}
                    </AnimatePresence>
                  )}

                  {isExecuting && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-3 text-xs text-fm-text-muted"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand-emerald/25 bg-brand-emerald/15 text-brand-mint">
                        <Sparkles size={15} className="animate-pulse" />
                      </span>
                      <span className="flex items-center gap-2 rounded-xl border border-border-default bg-bg-secondary/70 px-4 py-2.5">
                        Evaluating tool execution graph…
                        <span className="h-2 w-2 rounded-full bg-brand-emerald animate-ping" />
                      </span>
                    </motion.div>
                  )}
                </div>

                {/* Error Banner */}
                {error && (
                  <div
                    role="alert"
                    className="mx-4 mb-3 flex items-center justify-between gap-3 rounded-xl border border-status-error/30 bg-status-error/10 px-4 py-2.5 text-xs text-status-error"
                  >
                    <span className="flex items-center gap-2">
                      <AlertCircle size={15} className="shrink-0" />
                      {error}
                    </span>
                    {retryContext && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={retryLastRequest}
                        disabled={isExecuting}
                      >
                        <RotateCcw size={12} />
                        Retry
                      </Button>
                    )}
                  </div>
                )}

                {/* Chat Input Bar */}
                <form
                  onSubmit={(e) => void handleSendMessage(e)}
                  className="border-t border-border-default p-3 sm:p-4 bg-bg-card"
                >
                  <div className="flex items-end gap-2 rounded-xl border border-border-default bg-bg-input p-2 transition focus-within:border-brand-emerald">
                    <textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          e.currentTarget.form?.requestSubmit();
                        }
                      }}
                      rows={2}
                      placeholder={`Message ${selectedAgent?.name}… (Enter to send, Shift+Enter for newline)`}
                      disabled={isExecuting || !selectedAgent}
                      className="max-h-36 min-h-11 flex-1 resize-y bg-transparent px-2 py-2 text-xs sm:text-sm text-fm-text-primary outline-none placeholder:text-fm-text-muted disabled:opacity-50"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={!draft.trim() || isExecuting || !selectedAgent}
                      isLoading={isExecuting}
                      className="mb-0.5 h-10 w-10 shrink-0 !p-0"
                    >
                      {!isExecuting && <Send size={16} />}
                    </Button>
                  </div>
                </form>
              </main>
            </div>
          )}

          {/* VIEW MODE 2: Full Agents Directory Grid */}
          {viewMode === 'grid' && (
            <div className="fm-agents-directory space-y-4">
              {/* Search & Filters */}
              <section className="fm-agents-filters rounded-2xl border border-border-default bg-bg-card p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="relative lg:col-span-2">
                    <Search
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-fm-text-muted"
                    />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search agents by name, description, or model..."
                      className="w-full rounded-xl border border-border-default bg-bg-input py-2 pl-9 pr-3 text-xs text-fm-text-primary outline-none focus:border-brand-emerald"
                    />
                  </div>

                  <div>
                    <select
                      value={typeFilter}
                      onChange={(e) =>
                        setTypeFilter(e.target.value as 'all' | 'builtin' | 'custom')
                      }
                      className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2 text-xs text-fm-text-primary outline-none focus:border-brand-emerald cursor-pointer"
                    >
                      <option value="all">All Types</option>
                      <option value="custom">Custom Configured</option>
                      <option value="builtin">System Built-in</option>
                    </select>
                  </div>

                  <div>
                    <select
                      value={modelFilter}
                      onChange={(e) => setModelFilter(e.target.value)}
                      className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2 text-xs text-fm-text-primary outline-none focus:border-brand-emerald cursor-pointer"
                    >
                      <option value="all">All Models</option>
                      <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
                      <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
                      <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
                    </select>
                  </div>
                </div>
              </section>

              {/* Cards Grid */}
              {filteredAgents.length === 0 ? (
                <div className="fm-agents-no-results flex min-h-64 flex-col items-center justify-center rounded-2xl border border-border-default bg-bg-card px-6 py-10 text-center">
                  <Search size={24} className="mb-3 text-brand-mint" />
                  <h3 className="text-sm font-semibold text-fm-text-primary">No agents match these filters</h3>
                  <p className="mt-1 max-w-sm text-xs text-fm-text-muted">Try another search or adjust the type and model filters.</p>
                </div>
              ) : (
              <div className="fm-agents-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredAgents.map((agent) => {
                  const isSelected = selectedAgent?.id === agent.id;
                  return (
                    <div
                      key={agent.id}
                      className={`fm-agent-card rounded-2xl border p-5 transition-all flex flex-col justify-between space-y-4 relative group ${
                        isSelected
                          ? 'border-brand-emerald bg-brand-emerald/[0.04] shadow-md'
                          : 'border-border-default bg-bg-card hover:border-border-hover'
                      }`}
                    >
                      <div>
                        {/* Header */}
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-emerald/15 text-brand-mint border border-brand-emerald/25">
                              <Bot size={18} />
                            </span>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <h3 className="text-sm font-bold text-fm-text-primary">
                                  {agent.name}
                                </h3>
                                {agent.isCustom && (
                                  <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase bg-bg-elevated text-brand-mint border border-border-default">
                                    Custom
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] font-mono text-brand-mint">
                                {agent.model}
                              </span>
                            </div>
                          </div>

                          <span className={`fm-agent-status inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${AGENT_STATUS_STYLES[agent.status]}`}>
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {formatAgentStatus(agent.status)}
                          </span>
                        </div>

                        <p className="text-xs text-fm-text-muted leading-relaxed line-clamp-2">
                          {agent.description || agent.instructions || 'Configured AI agent assistant.'}
                        </p>

                        {/* Enabled Tools */}
                        <div className="mt-4 pt-3 border-t border-border-default/70">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-fm-text-muted mb-2">
                            Tool Capabilities ({agent.tools.length})
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {agent.tools.map((t) => (
                              <span
                                key={t}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-bg-elevated text-[10px] text-fm-text-secondary border border-border-default"
                              >
                                <Check size={10} className="text-brand-emerald" />
                                {toolTitle(t)}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Actions Bar */}
                      <div className="pt-3 border-t border-border-default flex items-center justify-between gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setSelectedAgentId(agent.id);
                            setViewMode('chat');
                          }}
                          className="flex-1"
                        >
                          <Play size={13} className="fill-current" />
                          Test Agent
                        </Button>

                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setEditingAgentId(agent.id);
                            setConfigOpen(true);
                          }}
                        >
                          <Settings2 size={14} />
                        </Button>

                        {agent.isCustom && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => void deleteAgent(agent.id)}
                            className="text-status-error hover:bg-status-error/15"
                          >
                            <Trash2 size={14} />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Agent Create / Edit Dialog Modal */}
      {configOpen && (
        <AgentConfigDialog
          initialAgent={editingAgent}
          onClose={() => {
            setConfigOpen(false);
            setEditingAgentId(null);
          }}
          onSave={saveAgent}
        />
      )}
    </div>
  );
}
