import {
  useEffect,
  useRef,
  useState,
  useMemo,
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
import { useAuthStore } from '@/store/authStore';

export interface AgentProfile {
  id: string;
  name: string;
  description: string;
  instructions: string;
  tools: AgentToolName[];
  isCustom: boolean;
  model: string;
  status: 'active' | 'idle' | 'testing';
  temperature: number;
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

const DEFAULT_AGENTS: AgentProfile[] = [
  {
    id: 'flowmind-copilot',
    name: 'FlowMind Copilot',
    description: 'A versatile assistant for multi-modal document research and workflow orchestration.',
    instructions:
      'Use document sources when the request depends on uploaded knowledge. Use workflow information only to answer questions about my workflows.',
    tools: [
      'knowledge_search',
      'document_analysis',
      'workflow_information',
    ],
    isCustom: false,
    model: 'gemini-1.5-pro',
    status: 'active',
    temperature: 0.3,
  },
  {
    id: 'knowledge-analyst',
    name: 'Knowledge Analyst',
    description: 'Research and synthesize your indexed documents with citations and chunk grounding.',
    instructions:
      'Prefer document analysis for summaries and explanations. Ground document claims in the retrieved sources and include citations.',
    tools: ['knowledge_search', 'document_analysis'],
    isCustom: false,
    model: 'gemini-1.5-pro',
    status: 'active',
    temperature: 0.2,
  },
  {
    id: 'workflow-advisor',
    name: 'Workflow Advisor',
    description: 'Inspect and optimize execution parameters, triggers, and workflow status definitions.',
    instructions:
      'Use workflow information to answer questions about workflow names, descriptions, triggers, and statuses. Do not claim to change or run workflows.',
    tools: ['workflow_information'],
    isCustom: false,
    model: 'gemini-1.5-flash',
    status: 'active',
    temperature: 0.4,
  },
];

const QUICK_PROMPTS = [
  'Summarize my indexed documents',
  'What workflows are currently configured?',
  'Explain key insights from my uploaded files',
];

function isAgentToolName(value: unknown): value is AgentToolName {
  return TOOL_OPTIONS.some((option) => option.id === value);
}

function isAgentProfile(value: unknown): value is AgentProfile {
  if (!value || typeof value !== 'object') return false;
  const profile = value as Record<string, unknown>;
  return (
    typeof profile.id === 'string' &&
    typeof profile.name === 'string' &&
    typeof profile.description === 'string' &&
    typeof profile.instructions === 'string' &&
    typeof profile.isCustom === 'boolean' &&
    Array.isArray(profile.tools) &&
    profile.tools.every(isAgentToolName)
  );
}

function copyDefaultAgents(): AgentProfile[] {
  return DEFAULT_AGENTS.map((agent) => ({ ...agent, tools: [...agent.tools] }));
}

function agentStorageKey(userId: string): string {
  return `flowmind-agent-configs:${userId}`;
}

function readAgentProfiles(userId: string): AgentProfile[] {
  const stored = localStorage.getItem(agentStorageKey(userId));
  if (stored === null) return copyDefaultAgents();

  try {
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed) || !parsed.every(isAgentProfile)) {
      return copyDefaultAgents();
    }
    return parsed.map((agent) => ({
      ...agent,
      model: agent.model || 'gemini-1.5-pro',
      status: agent.status || 'active',
      temperature: agent.temperature ?? 0.3,
    }));
  } catch {
    return copyDefaultAgents();
  }
}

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
  onSave: (agent: AgentProfile) => boolean;
}) {
  const [name, setName] = useState(initialAgent?.name ?? '');
  const [description, setDescription] = useState(initialAgent?.description ?? '');
  const [instructions, setInstructions] = useState(initialAgent?.instructions ?? '');
  const [model, setModel] = useState(initialAgent?.model ?? 'gemini-1.5-pro');
  const [status, setStatus] = useState<'active' | 'idle' | 'testing'>(initialAgent?.status ?? 'active');
  const [temperature, setTemperature] = useState(initialAgent?.temperature ?? 0.3);
  const [tools, setTools] = useState<AgentToolName[]>(
    initialAgent?.tools ?? ['knowledge_search', 'document_analysis']
  );
  const [formError, setFormError] = useState('');

  function toggleTool(toolName: AgentToolName) {
    setTools((current) =>
      current.includes(toolName)
        ? current.filter((item) => item !== toolName)
        : [...current, toolName]
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setFormError('Agent name is required.');
      return;
    }
    if (!instructions.trim()) {
      setFormError('Agent system instructions are required.');
      return;
    }

    const saved = onSave({
      id: initialAgent?.id ?? `agent_${Date.now().toString(36)}`,
      name: name.trim(),
      description: description.trim(),
      instructions: instructions.trim(),
      tools,
      model,
      status,
      temperature,
      isCustom: initialAgent?.isCustom ?? true,
    });
    if (saved) onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border-default bg-bg-card shadow-2xl"
      >
        <form onSubmit={handleSubmit}>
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
                  placeholder="What task does this agent solve?"
                  className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2.5 text-sm text-fm-text-primary outline-none transition placeholder:text-fm-text-muted focus:border-brand-emerald"
                />
              </label>
            </div>

            {/* Model Selection */}
            <div>
              <span className="mb-2 block text-xs font-semibold text-fm-text-secondary flex items-center gap-1.5">
                <Cpu size={14} className="text-brand-emerald" />
                Underlying AI Model
              </span>
              <div className="grid gap-2 sm:grid-cols-3">
                {MODEL_OPTIONS.map((m) => {
                  const selected = model === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setModel(m.id)}
                      className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'border-brand-emerald bg-brand-emerald/15 shadow-sm'
                          : 'border-border-default bg-bg-input hover:border-border-hover'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-fm-text-primary">{m.name}</span>
                        {selected && <Check size={13} className="text-brand-mint" />}
                      </div>
                      <p className="text-[10px] text-fm-text-muted leading-tight">{m.tag}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* System Directives / Instructions */}
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-fm-text-secondary">
                System Instructions & Prompt Directives
              </span>
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                maxLength={4000}
                rows={4}
                placeholder="Direct how the agent should think, format responses, and use tools..."
                className="w-full resize-y rounded-xl border border-border-default bg-bg-input px-3.5 py-2.5 text-xs font-mono leading-relaxed text-fm-text-primary outline-none transition placeholder:text-fm-text-muted focus:border-brand-emerald"
              />
              <span className="mt-1 block text-right text-[10px] text-fm-text-muted">
                {instructions.length}/4000
              </span>
            </label>

            {/* Tool Permissions */}
            <fieldset>
              <legend className="mb-2 text-xs font-semibold text-fm-text-secondary flex items-center gap-1.5">
                <Layers size={14} className="text-brand-mint" />
                Enabled Agent Tool Permissions
              </legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {TOOL_OPTIONS.map(({ id, title, description: detail, icon: Icon }) => {
                  const checked = tools.includes(id);
                  return (
                    <label
                      key={id}
                      className={`flex cursor-pointer gap-2.5 rounded-xl border p-3 transition select-none ${
                        checked
                          ? 'border-brand-emerald bg-brand-emerald/10'
                          : 'border-border-default bg-bg-input hover:border-border-hover'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTool(id)}
                        className="sr-only"
                      />
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          checked
                            ? 'bg-brand-emerald/20 text-brand-mint'
                            : 'bg-bg-elevated text-fm-text-muted'
                        }`}
                      >
                        <Icon size={14} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between text-xs font-semibold text-fm-text-primary">
                          {title}
                          {checked && <Check size={12} className="text-brand-mint" />}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-fm-text-muted leading-tight">
                          {detail}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Status & Temperature */}
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-fm-text-secondary mb-1.5">
                  Deployment Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'active' | 'idle' | 'testing')}
                  className="w-full rounded-xl border border-border-default bg-bg-input px-3 py-2 text-xs text-fm-text-primary outline-none focus:border-brand-emerald cursor-pointer"
                >
                  <option value="active">Active (Available)</option>
                  <option value="testing">Testing (Experimental)</option>
                  <option value="idle">Idle (Paused)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-fm-text-secondary">
                    Creativity (Temperature)
                  </label>
                  <span className="font-mono text-xs text-brand-mint font-bold">{temperature}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full accent-[#10B981] cursor-pointer"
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
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              <Check size={15} />
              Save Agent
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
            Math.max(0, Math.min(1, source.relevance_score)) * 100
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
    ({ name }) => name === 'knowledge_search' || name === 'document_analysis'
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
            <span className="text-fm-text-muted transition group-open:rotate-90">›</span>
          </summary>
          <ol className="space-y-1.5 border-t border-border-default/60 px-3.5 py-2.5">
            {result.execution_steps.map((step, index) => (
              <li
                key={`${step.node}-${step.tool_name ?? 'node'}-${index}`}
                className="flex items-start gap-2.5 text-[11px] leading-relaxed"
              >
                <span className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-brand-emerald/20 text-brand-mint">
                  <Check size={9} />
                </span>
                <span className="min-w-0 flex-1 text-fm-text-muted">
                  {step.node === 'tool' && step.tool_name
                    ? `${toolTitle(step.tool_name)} · ${step.description}`
                    : step.description}
                </span>
                <span className="shrink-0 text-[9px] uppercase tracking-wide font-mono text-brand-mint">
                  {step.status}
                </span>
              </li>
            ))}
          </ol>
        </details>
      )}

      {result.tools_executed.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {result.tools_executed.map((tool, index) => (
            <span
              key={`${tool.name}-${index}`}
              title={tool.query}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-default bg-bg-elevated px-2.5 py-0.5 text-[10px] font-mono text-brand-mint"
            >
              <Check size={10} className="text-brand-emerald" />
              {toolTitle(tool.name)}
            </span>
          ))}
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
        className="flex min-h-[50vh] items-center justify-center text-sm text-fm-text-muted"
      >
        <Loader2 size={24} className="animate-spin text-brand-emerald mr-2" />
        Loading your agent workspace…
      </div>
    );
  }
  return <AgentWorkspace key={userId} userId={userId} />;
}

function AgentWorkspace({ userId }: { userId: string }) {
  const [agents, setAgents] = useState<AgentProfile[]>(() => readAgentProfiles(userId));
  const [selectedAgentId, setSelectedAgentId] = useState<string>(() => agents[0]?.id || DEFAULT_AGENTS[0].id);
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
        typeFilter === 'all' ||
        (typeFilter === 'custom' && agent.isCustom) ||
        (typeFilter === 'builtin' && !agent.isCustom);

      const matchModel = modelFilter === 'all' || agent.model === modelFilter;

      return matchQ && matchType && matchModel;
    });
  }, [agents, search, typeFilter, modelFilter]);

  function resetConversation() {
    if (isExecuting) return;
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

  function persistProfiles(nextAgents: AgentProfile[]): boolean {
    try {
      localStorage.setItem(agentStorageKey(userId), JSON.stringify(nextAgents));
    } catch {
      toast.error('Agent configuration could not be saved in browser storage.');
      return false;
    }
    setAgents(nextAgents);
    return true;
  }

  function saveAgent(agent: AgentProfile): boolean {
    const existing = agents.some((item) => item.id === agent.id);
    const nextAgents = existing
      ? agents.map((item) => (item.id === agent.id ? agent : item))
      : [...agents, agent];
    if (!persistProfiles(nextAgents)) return false;

    setSelectedAgentId(agent.id);
    resetConversation();
    toast.success(existing ? 'Agent updated.' : 'Agent created.');
    return true;
  }

  function deleteAgent(agentId: string) {
    const target = agents.find((a) => a.id === agentId);
    if (!target?.isCustom || isExecuting) return;
    if (!window.confirm(`Delete "${target.name}"? This action cannot be undone.`)) return;

    const nextAgents = agents.filter((a) => a.id !== agentId);
    if (!persistProfiles(nextAgents)) return;
    setSelectedAgentId(nextAgents[0]?.id ?? DEFAULT_AGENTS[0].id);
    resetConversation();
    toast.success('Agent deleted.');
  }

  async function runAgent(
    message: string,
    history: AgentChatTurn[],
    agent: AgentProfile,
    currentSessionId: string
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
          (toolName) =>
            toolName === 'knowledge_search' || toolName === 'document_analysis'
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
      setError(
        getAIErrorMessage(requestError, 'The agent could not complete this request.')
      );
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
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
      retryContext.sessionId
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
    <div className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Page Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-emerald/30 bg-brand-emerald/15 text-brand-mint">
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

        <div className="flex items-center gap-2.5">
          {/* View Mode Toggle */}
          <div className="flex items-center p-1 rounded-xl bg-bg-card border border-border-default text-xs font-semibold">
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

      {/* VIEW MODE 1: Interactive Chat / Test Panel */}
      {viewMode === 'chat' && (
        <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]">
          {/* Left Agent Picker Sidebar */}
          <aside className="rounded-2xl border border-border-default bg-bg-card p-4 space-y-3">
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
                            <span className="rounded bg-bg-elevated px-1.5 py-0.5 text-[8px] uppercase font-mono text-brand-mint border border-border-default">
                              Custom
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-fm-text-muted">
                          {agent.description}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2 text-[10px] font-mono text-fm-text-muted">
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
          <main className="flex min-h-[580px] min-w-0 flex-col overflow-hidden rounded-2xl border border-border-default bg-bg-card shadow-sm xl:min-h-[660px]">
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
                    <span className="inline-flex items-center gap-1 rounded-full border border-status-success/30 bg-status-success/15 px-2 py-0.5 text-[9px] font-mono font-semibold text-status-success">
                      <span className="h-1.5 w-1.5 rounded-full bg-status-success" />
                      Active
                    </span>
                    <span className="text-[10px] font-mono text-brand-mint px-2 py-0.5 rounded bg-bg-elevated border border-border-default">
                      {selectedAgent?.model}
                    </span>
                  </div>
                  <p className="text-[11px] text-fm-text-muted truncate max-w-md mt-0.5">
                    {selectedAgent?.description}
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
                {selectedAgent?.isCustom && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteAgent(selectedAgent.id)}
                    disabled={isExecuting}
                    className="text-status-error hover:bg-status-error/15 hover:text-status-error"
                  >
                    <Trash2 size={13} />
                  </Button>
                )}
              </div>
            </div>

            {/* Conversation Messages */}
            <div
              ref={conversationRef}
              className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5"
            >
              {messages.length === 0 ? (
                <div className="flex h-full min-h-64 flex-col items-center justify-center text-center p-6">
                  <div className="w-14 h-14 rounded-2xl bg-brand-emerald/10 border border-brand-emerald/20 flex items-center justify-center text-brand-mint mb-3">
                    <Bot size={26} />
                  </div>
                  <h3 className="text-base font-bold text-fm-text-primary">
                    Test {selectedAgent?.name}
                  </h3>
                  <p className="mt-1 text-xs text-fm-text-muted max-w-md leading-relaxed">
                    Ask questions grounded in your uploaded documents or inspect workflow telemetry.
                  </p>

                  <div className="mt-5 flex flex-wrap justify-center gap-2 max-w-lg">
                    {QUICK_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendQuickPrompt(prompt)}
                        className="rounded-xl border border-border-default bg-bg-elevated/70 px-3 py-1.5 text-xs text-fm-text-secondary hover:border-brand-emerald hover:text-brand-mint transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex gap-3 ${
                        message.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {message.role === 'assistant' && (
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint border border-brand-emerald/25">
                          <Bot size={14} />
                        </span>
                      )}

                      <div
                        className={`min-w-0 max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed ${
                          message.role === 'user'
                            ? 'bg-brand-emerald/20 text-fm-text-primary border border-brand-emerald/30'
                            : 'border border-border-default bg-bg-secondary/70 text-fm-text-secondary'
                        }`}
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-fm-text-muted mb-1">
                          {message.role === 'user' ? 'You' : selectedAgent?.name}
                        </p>
                        <p className="whitespace-pre-wrap break-words">{message.content}</p>

                        {message.role === 'assistant' && message.result && (
                          <AgentResultDetails result={message.result} />
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}

              {isExecuting && (
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
                    <Loader2 size={14} className="animate-spin" />
                  </span>
                  <span className="text-xs text-fm-text-muted rounded-xl bg-bg-elevated px-3 py-2 border border-border-default">
                    {selectedAgent?.name} is synthesizing reasoning…
                  </span>
                </div>
              )}
            </div>

            {/* Error Banner */}
            {error && (
              <div className="mx-4 mb-2 flex items-center justify-between rounded-xl border border-status-error/30 bg-status-error/10 p-3 text-xs text-status-error">
                <span className="flex items-center gap-1.5">
                  <AlertCircle size={15} /> {error}
                </span>
                {retryContext && (
                  <button
                    type="button"
                    onClick={retryLastRequest}
                    className="flex items-center gap-1 font-semibold underline"
                  >
                    <RotateCcw size={12} /> Retry
                  </button>
                )}
              </div>
            )}

            {/* Chat Input Box */}
            <form onSubmit={handleSubmit} className="border-t border-border-default p-4 bg-bg-card">
              <div className="flex items-end gap-2 rounded-xl border border-border-default bg-bg-input p-2 focus-within:border-brand-emerald">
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
                  placeholder={`Message ${selectedAgent?.name}… (Shift+Enter for newline)`}
                  disabled={isExecuting}
                  className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-2 py-1.5 text-xs text-fm-text-primary outline-none placeholder:text-fm-text-muted"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={!draft.trim() || isExecuting}
                  isLoading={isExecuting}
                  className="h-9 w-9 shrink-0 !p-0"
                >
                  <Send size={15} />
                </Button>
              </div>
            </form>
          </main>
        </div>
      )}

      {/* VIEW MODE 2: Premium Agent Cards Directory */}
      {viewMode === 'grid' && (
        <div className="space-y-6">
          {/* Search & Filters Bar */}
          <section className="rounded-2xl border border-border-default bg-bg-card p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="relative">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fm-text-muted"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search agents by name, directive, or model..."
                  className="w-full rounded-xl border border-border-default bg-bg-input py-2 pl-9 pr-4 text-xs text-fm-text-primary outline-none focus:border-brand-emerald"
                />
              </div>

              <div>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as 'all' | 'builtin' | 'custom')}
                  className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2 text-xs text-fm-text-primary outline-none focus:border-brand-emerald cursor-pointer"
                >
                  <option value="all">All Agent Categories</option>
                  <option value="builtin">Built-In Copilots</option>
                  <option value="custom">Custom Workspace Agents</option>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAgents.map((agent) => {
              const isSelected = selectedAgent?.id === agent.id;
              return (
                <div
                  key={agent.id}
                  className={`rounded-2xl border p-5 transition-all flex flex-col justify-between space-y-4 relative group ${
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
                            <h3 className="text-sm font-bold text-fm-text-primary">{agent.name}</h3>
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

                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-status-success/15 border border-status-success/30 text-status-success">
                        <span className="h-1.5 w-1.5 rounded-full bg-status-success" />
                        Active
                      </span>
                    </div>

                    <p className="text-xs text-fm-text-muted leading-relaxed line-clamp-2">
                      {agent.description || 'Configured AI agent assistant.'}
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
                        onClick={() => deleteAgent(agent.id)}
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
        </div>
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
