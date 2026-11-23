import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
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
} from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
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

interface AgentProfile {
  id: string;
  name: string;
  description: string;
  instructions: string;
  tools: AgentToolName[];
  isCustom: boolean;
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

const DEFAULT_AGENTS: AgentProfile[] = [
  {
    id: 'flowmind-copilot',
    name: 'FlowMind Copilot',
    description: 'A versatile assistant for documents and workflow information.',
    instructions:
      'Use document sources when the request depends on uploaded knowledge. Use workflow information only to answer questions about my workflows.',
    tools: [
      'knowledge_search',
      'document_analysis',
      'workflow_information',
    ],
    isCustom: false,
  },
  {
    id: 'knowledge-analyst',
    name: 'Knowledge Analyst',
    description: 'Research and synthesize your indexed documents with citations.',
    instructions:
      'Prefer document analysis for summaries and explanations. Ground document claims in the retrieved sources and include citations.',
    tools: ['knowledge_search', 'document_analysis'],
    isCustom: false,
  },
  {
    id: 'workflow-advisor',
    name: 'Workflow Advisor',
    description: 'Answer questions about your existing workflows, read-only.',
    instructions:
      'Use workflow information to answer questions about workflow names, descriptions, triggers, and statuses. Do not claim to change or run workflows.',
    tools: ['workflow_information'],
    isCustom: false,
  },
];

const QUICK_PROMPTS = [
  'Summarize my indexed documents',
  'What workflows do I have?',
  'Explain a key idea from my knowledge base',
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

  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed) || !parsed.every(isAgentProfile)) {
    throw new Error('Saved agent configuration has an unsupported format.');
  }
  return parsed;
}

function toolTitle(toolName: string): string {
  return TOOL_OPTIONS.find((option) => option.id === toolName)?.title ?? toolName;
}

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
  const [description, setDescription] = useState(
    initialAgent?.description ?? '',
  );
  const [instructions, setInstructions] = useState(
    initialAgent?.instructions ?? '',
  );
  const [tools, setTools] = useState<AgentToolName[]>(
    initialAgent?.tools ?? ['knowledge_search', 'document_analysis'],
  );
  const [formError, setFormError] = useState('');

  function toggleTool(toolName: AgentToolName) {
    setTools((current) =>
      current.includes(toolName)
        ? current.filter((item) => item !== toolName)
        : [...current, toolName],
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setFormError('Give this agent a name before saving.');
      return;
    }

    const saved = onSave({
      id: initialAgent?.id ?? crypto.randomUUID(),
      name: name.trim(),
      description: description.trim(),
      instructions: instructions.trim(),
      tools,
      isCustom: initialAgent?.isCustom ?? true,
    });
    if (saved) onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="agent-config-title"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#34443a] bg-[#121a16] shadow-[0_30px_100px_rgba(0,0,0,0.55)]"
      >
        <form onSubmit={handleSubmit}>
          <div className="flex items-start justify-between gap-4 border-b border-[#29372f] px-5 py-5 sm:px-7">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8acfa5]">
                Agent configuration
              </p>
              <h2
                id="agent-config-title"
                className="mt-1 text-xl font-semibold text-[#e8f1eb]"
              >
                {initialAgent ? 'Refine your agent' : 'Create an agent'}
              </h2>
              <p className="mt-1 text-sm leading-5 text-[#92a49a]">
                Choose the tools and instructions this agent can use.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close agent configuration"
              className="rounded-lg p-2 text-[#91a399] transition hover:bg-[#202b24] hover:text-white"
            >
              <X size={18} />
            </button>
          </div>

          <div className="space-y-5 px-5 py-5 sm:px-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#d5e0d8]">
                  Agent name
                </span>
                <input
                  autoFocus
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  placeholder="e.g. Product Researcher"
                  className="w-full rounded-xl border border-[#34443a] bg-[#0d1410] px-3.5 py-3 text-sm text-[#edf5ef] outline-none transition placeholder:text-[#66756b] focus:border-[#72c991]"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#d5e0d8]">
                  Description
                </span>
                <input
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={240}
                  placeholder="What is this agent best at?"
                  className="w-full rounded-xl border border-[#34443a] bg-[#0d1410] px-3.5 py-3 text-sm text-[#edf5ef] outline-none transition placeholder:text-[#66756b] focus:border-[#72c991]"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[#d5e0d8]">
                Instructions
              </span>
              <textarea
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                maxLength={4000}
                rows={4}
                placeholder="Set the agent's focus, response style, and how it should use its tools."
                className="w-full resize-y rounded-xl border border-[#34443a] bg-[#0d1410] px-3.5 py-3 text-sm leading-6 text-[#edf5ef] outline-none transition placeholder:text-[#66756b] focus:border-[#72c991]"
              />
              <span className="mt-1 block text-right text-[10px] text-[#6e7d73]">
                {instructions.length}/4000
              </span>
            </label>

            <fieldset>
              <legend className="mb-2 text-xs font-medium text-[#d5e0d8]">
                Available tools
              </legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {TOOL_OPTIONS.map(({ id, title, description: detail, icon: Icon }) => {
                  const checked = tools.includes(id);
                  return (
                    <label
                      key={id}
                      className={`flex cursor-pointer gap-3 rounded-xl border p-3 transition ${
                        checked
                          ? 'border-[#4c9869] bg-[#193023]'
                          : 'border-[#2a3930] bg-[#0e1511] hover:border-[#415448]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTool(id)}
                        className="sr-only"
                      />
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          checked
                            ? 'bg-[#244b33] text-[#a3e6b9]'
                            : 'bg-[#202b24] text-[#91a399]'
                        }`}
                      >
                        <Icon size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2 text-xs font-semibold text-[#e1ebe4]">
                          {title}
                          {checked && <Check size={14} className="text-[#8fdaa8]" />}
                        </span>
                        <span className="mt-1 block text-[10px] leading-4 text-[#89998e]">
                          {detail}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-2 text-[10px] leading-4 text-[#718078]">
                Workflow access is read-only. Document tools use your account-scoped
                knowledge base.
              </p>
            </fieldset>

            {formError && (
              <p role="alert" className="text-xs text-[#f3a5a0]">
                {formError}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-[#29372f] px-5 py-4 sm:px-7">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#34443a] px-4 py-2.5 text-xs font-medium text-[#c2d0c7] transition hover:bg-[#202b24]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#a6e5b7] px-4 py-2.5 text-xs font-semibold text-[#102016] transition hover:bg-[#c1f0cc]"
            >
              <Check size={15} />
              Save agent
            </button>
          </div>
        </form>
      </motion.section>
    </div>
  );
}

function SourceCitations({ sources }: { sources: SourceReference[] }) {
  if (!sources.length) {
    return (
      <p className="mt-3 rounded-lg border border-[#334238] bg-[#111914] px-3 py-2.5 text-xs leading-5 text-[#91a399]">
        No matching document passages were returned for this response.
      </p>
    );
  }

  return (
    <div className="mt-4 border-t border-[#304036] pt-3">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#91a99a]">
        Sources · {sources.length}
      </p>
      <ul className="space-y-2">
        {sources.map((source) => {
          const relevance = Math.round(
            Math.max(0, Math.min(1, source.relevance_score)) * 100,
          );
          return (
            <li
              key={`${source.document_id}-${source.chunk_index}`}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-[#2a3930] bg-[#111914] px-3 py-2.5"
            >
              <span className="flex min-w-0 flex-1 items-center gap-2 text-xs font-medium text-[#d8e4db]">
                <FileText size={14} className="shrink-0 text-[#91d5a7]" />
                <span className="truncate">{source.document_name}</span>
              </span>
              <span className="shrink-0 text-[10px] text-[#91a399]">
                Chunk {source.chunk_index + 1}
                {source.page !== null && source.page !== undefined
                  ? ` · Page ${source.page}`
                  : ''}
              </span>
              <span className="shrink-0 rounded-full bg-[#1d3927] px-2 py-0.5 text-[10px] font-medium text-[#a5e5b8]">
                {relevance}% match
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function AgentResultDetails({
  result,
}: {
  result: NonNullable<AgentMessage['result']>;
}) {
  const knowledgeToolUsed = result.tools_executed.some(
    ({ name }) => name === 'knowledge_search' || name === 'document_analysis',
  );
  return (
    <div className="mt-4 space-y-3">
      {result.execution_steps.length > 0 && (
        <details className="group rounded-xl border border-[#2e3d33] bg-[#111914]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 text-xs font-medium text-[#b8c9bd]">
            <span className="flex items-center gap-2">
              <Activity size={14} className="text-[#8ed3a4]" />
              Execution trace
              <span className="rounded-full bg-[#203328] px-2 py-0.5 text-[10px] text-[#a7c7b1]">
                {result.execution_steps.length} steps
              </span>
            </span>
            <span className="text-[#74867a] transition group-open:rotate-90">›</span>
          </summary>
          <ol className="space-y-2 border-t border-[#29372f] px-3.5 py-3">
            {result.execution_steps.map((step, index) => (
              <li
                key={`${step.node}-${step.tool_name ?? 'node'}-${index}`}
                className="flex items-start gap-2.5 text-[11px] leading-5"
              >
                <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1e3928] text-[#a6e5b7]">
                  <Check size={10} />
                </span>
                <span className="min-w-0 flex-1 text-[#aebdb3]">
                  {step.node === 'tool' && step.tool_name
                    ? `${toolTitle(step.tool_name)} · ${step.description}`
                    : step.description}
                </span>
                <span className="shrink-0 text-[9px] uppercase tracking-wide text-[#789080]">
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
              className="inline-flex items-center gap-1.5 rounded-full border border-[#33483a] bg-[#17241b] px-2.5 py-1 text-[10px] text-[#a9c5b1]"
            >
              <Check size={11} className="text-[#8ed3a4]" />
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
        className="flex min-h-[50vh] items-center justify-center bg-[#0d1210] text-sm text-[#9aaca0]"
      >
        Loading your agent workspace…
      </div>
    );
  }
  return <AgentWorkspace key={userId} userId={userId} />;
}

function AgentWorkspace({ userId }: { userId: string }) {
  const [initialConfig] = useState(() => {
    try {
      return { agents: readAgentProfiles(userId), error: '' };
    } catch {
      return {
        agents: copyDefaultAgents(),
        error: 'Saved agent configurations could not be loaded.',
      };
    }
  });
  const [agents, setAgents] = useState<AgentProfile[]>(initialConfig.agents);
  const [selectedAgentId, setSelectedAgentId] = useState(
    initialConfig.agents[0]?.id ?? DEFAULT_AGENTS[0].id,
  );
  const knowledgeBaseId = getUserKnowledgeBaseId(userId);
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());
  const [isExecuting, setIsExecuting] = useState(false);
  const [error, setError] = useState('');
  const [retryContext, setRetryContext] = useState<RetryContext | null>(null);
  const [configOpen, setConfigOpen] = useState(false);
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialConfig.error) toast.error(initialConfig.error);
  }, [initialConfig.error]);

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
      toast.error('Agent configuration could not be saved in this browser.');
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
    toast.success(existing ? 'Agent configuration updated.' : 'Agent created.');
    return true;
  }

  function deleteSelectedAgent() {
    if (!selectedAgent?.isCustom || isExecuting || !userId) return;
    if (!window.confirm(`Delete "${selectedAgent.name}" from this browser?`)) return;
    const nextAgents = agents.filter((agent) => agent.id !== selectedAgent.id);
    if (!persistProfiles(nextAgents)) return;
    setSelectedAgentId(nextAgents[0]?.id ?? DEFAULT_AGENTS[0].id);
    resetConversation();
    toast.success('Agent removed.');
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
          (toolName) =>
            toolName === 'knowledge_search' || toolName === 'document_analysis',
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
        getAIErrorMessage(
          requestError,
          'The agent could not complete this request.',
        ),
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
    <div className="relative min-h-full overflow-hidden bg-[#0d1210] text-[#e8f1eb]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(79,170,112,0.10),transparent_34%)]"
      />
      <div className="relative mx-auto max-w-[1680px] px-4 py-5 sm:px-6 sm:py-6 xl:px-7">
        <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#3b6248] bg-[#1b3423] text-[#a2e3b4]">
              <Bot size={21} />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8ed3a4]">
                Agent studio
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#edf5ef] sm:text-[28px]">
                AI Agents
              </h1>
              <p className="mt-1 max-w-2xl text-sm leading-5 text-[#91a399]">
                Configure focused assistants and run them against your documents
                and workflow information.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingAgentId(null);
              setConfigOpen(true);
            }}
            disabled={isExecuting}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#a6e5b7] px-4 py-2.5 text-xs font-semibold text-[#102016] transition hover:bg-[#c1f0cc] disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
          >
            <Plus size={15} />
            Create agent
          </button>
        </header>

        <div className="grid gap-4 lg:grid-cols-[218px_minmax(0,1fr)] xl:grid-cols-[238px_minmax(0,1fr)_278px]">
          <aside className="rounded-2xl border border-[#28372e] bg-[#111815]/95 p-3.5">
            <div className="flex items-center justify-between px-1 pb-3">
              <div>
                <p className="text-xs font-semibold text-[#dce7df]">Your agents</p>
                <p className="mt-0.5 text-[10px] text-[#829389]">
                  {agents.length} configured
                </p>
              </div>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1c2b21] text-[#a4dfb4]">
                <Sparkles size={14} />
              </span>
            </div>
            <div className="space-y-1.5">
              {agents.map((agent) => {
                const active = selectedAgent?.id === agent.id;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => selectAgent(agent.id)}
                    disabled={isExecuting}
                    aria-pressed={active}
                    className={`group w-full rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-[#466b50] bg-[#1a2a20]'
                        : 'border-transparent bg-transparent hover:border-[#2d3e33] hover:bg-[#17211b]'
                    }`}
                  >
                    <span className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? 'bg-[#264631] text-[#a4e5b6]'
                            : 'bg-[#202a23] text-[#9bac9f]'
                        }`}
                      >
                        {agent.tools.includes('workflow_information') &&
                        agent.tools.length === 1 ? (
                          <Workflow size={15} />
                        ) : agent.tools.includes('knowledge_search') ? (
                          <FileSearch size={15} />
                        ) : (
                          <Bot size={15} />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-[#e1ebe4]">
                            {agent.name}
                          </span>
                          {agent.isCustom && (
                            <span className="rounded bg-[#223329] px-1.5 py-0.5 text-[8px] uppercase tracking-wide text-[#98c9a5]">
                              Custom
                            </span>
                          )}
                        </span>
                        <span className="mt-1 line-clamp-2 block text-[10px] leading-4 text-[#85958b]">
                          {agent.description || 'Custom FlowMind agent'}
                        </span>
                      </span>
                    </span>
                    <span className="mt-2.5 flex items-center gap-1.5 text-[9px] text-[#77887d]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          active ? 'bg-[#8dda9f]' : 'bg-[#506156]'
                        }`}
                      />
                      {agent.tools.length} tools enabled
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 border-t border-[#29372f] px-1 pt-3 text-[10px] leading-4 text-[#718078]">
              Configurations are saved in this browser for your account.
            </div>
          </aside>

          <main className="flex min-h-[580px] min-w-0 flex-col overflow-hidden rounded-2xl border border-[#2b3a31] bg-[#111815]/95 shadow-[0_18px_70px_rgba(0,0,0,0.18)] xl:min-h-[680px]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#29372f] px-4 py-3.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#3c6248] bg-[#1b3423] text-[#a2e3b4]">
                  <Sparkles size={16} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-sm font-semibold text-[#e6efe8]">
                      {selectedAgent?.name ?? 'Select an agent'}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#344b3b] bg-[#17241b] px-2 py-0.5 text-[9px] font-medium text-[#a4d5b0]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#8dda9f]" />
                      Configured
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[10px] text-[#87978d]">
                    {selectedAgent?.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedAgent) return;
                    setEditingAgentId(selectedAgent.id);
                    setConfigOpen(true);
                  }}
                  disabled={!selectedAgent || isExecuting}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#334238] px-2.5 py-2 text-[10px] font-medium text-[#b4c3b9] transition hover:bg-[#202b24] disabled:opacity-50"
                  aria-label="Configure selected agent"
                >
                  <Settings2 size={13} />
                  <span className="hidden sm:inline">Configure</span>
                </button>
                {selectedAgent?.isCustom && (
                  <button
                    type="button"
                    onClick={deleteSelectedAgent}
                    disabled={isExecuting}
                    className="rounded-lg border border-[#493532] p-2 text-[#d19b92] transition hover:bg-[#30201e] disabled:opacity-50"
                    aria-label="Delete selected custom agent"
                  >
                    <X size={14} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetConversation}
                  disabled={isExecuting || messages.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#334238] px-2.5 py-2 text-[10px] font-medium text-[#b4c3b9] transition hover:bg-[#202b24] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw size={12} />
                  <span className="hidden sm:inline">New run</span>
                </button>
              </div>
            </div>

            <div
              ref={conversationRef}
              aria-label="Agent conversation"
              aria-live="polite"
              className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5"
            >
              {messages.length === 0 ? (
                <div className="flex min-h-[390px] flex-col items-center justify-center px-3 py-8 text-center">
                  <motion.span
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#3b6248] bg-[#1b3423] text-[#a3e3b4]"
                  >
                    <MessageSquareText size={23} />
                  </motion.span>
                  <h3 className="mt-4 text-base font-semibold text-[#e9f2ec]">
                    Give your agent a task
                  </h3>
                  <p className="mt-2 max-w-md text-xs leading-5 text-[#91a399]">
                    It will choose from the tools enabled for{' '}
                    <span className="font-medium text-[#bce9c7]">
                      {selectedAgent?.name}
                    </span>
                    , then return its answer with the execution trace and sources.
                  </p>
                  <div className="mt-5 flex max-w-xl flex-wrap justify-center gap-2">
                    {QUICK_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendQuickPrompt(prompt)}
                        disabled={isExecuting || !selectedAgent}
                        className="rounded-full border border-[#33483a] bg-[#151f19] px-3 py-2 text-[10px] text-[#b4c7b9] transition hover:border-[#5b8a67] hover:bg-[#1d3023] hover:text-[#d9efe0] disabled:opacity-50"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {messages.map((message) => (
                    <motion.article
                      key={message.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                      className={`flex gap-2.5 sm:gap-3 ${
                        message.role === 'user'
                          ? 'justify-end'
                          : 'justify-start'
                      }`}
                    >
                      {message.role === 'assistant' && (
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3c6248] bg-[#1b3423] text-[#a2e3b4]">
                          <Bot size={15} />
                        </span>
                      )}
                      <div
                        className={`min-w-0 max-w-[92%] rounded-2xl px-3.5 py-3 sm:max-w-[86%] sm:px-4 ${
                          message.role === 'user'
                            ? 'rounded-br-md bg-[#23412d] text-[#e7f1e9]'
                            : 'rounded-bl-md border border-[#2c3b32] bg-[#17201a] text-[#d9e4dc]'
                        }`}
                      >
                        <p className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-[#91a399]">
                          {message.role === 'user'
                            ? 'You'
                            : `${selectedAgent?.name ?? 'Agent'} · response`}
                        </p>
                        <p className="whitespace-pre-wrap break-words text-xs leading-6 sm:text-sm">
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
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-3"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#3c6248] bg-[#1b3423] text-[#a2e3b4]">
                    <Loader2 size={15} className="animate-spin" />
                  </span>
                  <div className="rounded-xl border border-[#2d4033] bg-[#151f19] px-3.5 py-3">
                    <p className="text-xs font-medium text-[#d0e0d4]">
                      {selectedAgent?.name} is working
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#84958a]">
                      Execution details will appear with the response.
                    </p>
                  </div>
                </motion.div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="mx-3 mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#63403a] bg-[#281b19] px-3.5 py-3 sm:mx-4"
              >
                <span className="flex min-w-0 items-start gap-2 text-xs leading-5 text-[#efb6ae]">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  {error}
                </span>
                {retryContext && (
                  <button
                    type="button"
                    onClick={retryLastRequest}
                    disabled={isExecuting}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#775047] px-3 py-2 text-[10px] font-semibold text-[#f1c0b9] transition hover:bg-[#402622] disabled:opacity-50"
                  >
                    <RotateCcw size={12} />
                    Retry
                  </button>
                )}
              </div>
            )}

            <form
              onSubmit={(event) => void handleSubmit(event)}
              className="border-t border-[#29372f] p-3 sm:p-4"
            >
              <label htmlFor="agent-message" className="sr-only">
                Enter a task for the selected agent
              </label>
              <div className="flex items-end gap-2 rounded-xl border border-[#35463a] bg-[#0d1410] p-2 transition focus-within:border-[#6fbd85]">
                <textarea
                  id="agent-message"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  maxLength={10000}
                  rows={2}
                  placeholder="Ask a question or describe a task..."
                  disabled={isExecuting || !selectedAgent}
                  className="max-h-36 min-h-11 flex-1 resize-y bg-transparent px-2 py-2 text-sm leading-5 text-[#e8f1eb] outline-none placeholder:text-[#6f8075] disabled:opacity-50"
                />
                <button
                  type="submit"
                  aria-label="Run agent"
                  disabled={!draft.trim() || isExecuting || !selectedAgent}
                  className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#a6e5b7] text-[#102016] transition hover:bg-[#c1f0cc] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isExecuting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={15} />
                  )}
                </button>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[9px] text-[#718078]">
                <span>Enter to run · Shift + Enter for a new line</span>
                <span>{draft.length}/10000</span>
              </div>
            </form>
          </main>

          <aside className="space-y-4 lg:col-span-2 xl:col-span-1">
            <section className="rounded-2xl border border-[#28372e] bg-[#111815]/95 p-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1b3423] text-[#9bdbac]">
                  <Settings2 size={15} />
                </span>
                <div>
                  <h2 className="text-xs font-semibold text-[#e0eae3]">
                    Run configuration
                  </h2>
                  <p className="text-[9px] text-[#829389]">
                    Passed to the authenticated agent API
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#2c3b32] bg-[#0e1511] p-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[#7e9384]">
                  Active agent
                </p>
                <p className="mt-1 text-sm font-semibold text-[#e0ebe3]">
                  {selectedAgent?.name ?? '—'}
                </p>
                <p className="mt-1 text-[10px] leading-4 text-[#87978d]">
                  {selectedAgent?.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#829389]">
                    Enabled tools
                  </p>
                  <span className="text-[9px] text-[#738278]">
                    {selectedAgent?.tools.length ?? 0} selected
                  </span>
                </div>
                {selectedAgent?.tools.length ? (
                  <ul className="space-y-2">
                    {selectedAgent.tools.map((toolName) => {
                      const option = TOOL_OPTIONS.find(
                        (item) => item.id === toolName,
                      );
                      const Icon = option?.icon ?? Sparkles;
                      return (
                        <li
                          key={toolName}
                          className="flex items-center gap-2.5 rounded-lg border border-[#2c3b32] bg-[#151e18] px-2.5 py-2"
                        >
                          <Icon size={13} className="text-[#9bd9ab]" />
                          <span className="min-w-0 flex-1 truncate text-[10px] text-[#c5d3c9]">
                            {option?.title ?? toolName}
                          </span>
                          <Check size={12} className="text-[#8ed3a4]" />
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="rounded-lg border border-dashed border-[#3a473e] px-3 py-3 text-[10px] leading-4 text-[#84948a]">
                    No tools selected. This agent will answer directly.
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-[#304338] bg-[linear-gradient(145deg,rgba(29,55,37,0.68),rgba(17,24,21,0.95)_65%)] p-4">
              <div className="flex items-center gap-2">
                <FileSearch size={15} className="text-[#a2e3b4]" />
                <h2 className="text-xs font-semibold text-[#e0ebe3]">
                  Private knowledge context
                </h2>
              </div>
              <p className="mt-2 text-[10px] leading-5 text-[#9aaca0]">
                Document tools search the same account-scoped collection used by
                Knowledge Hub. Returned sources include document and chunk
                references.
              </p>
              <Link
                to="/knowledge"
                className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#a4e1b4] transition hover:text-[#cef0d5]"
              >
                Open Knowledge Hub
                <ArrowUpRight size={12} />
              </Link>
            </section>

            <section className="rounded-2xl border border-[#28372e] bg-[#111815]/95 p-4">
              <div className="flex items-center gap-2">
                <Workflow size={15} className="text-[#9bd9ab]" />
                <h2 className="text-xs font-semibold text-[#e0ebe3]">
                  Access boundaries
                </h2>
              </div>
              <ul className="mt-3 space-y-2 text-[10px] leading-4 text-[#91a399]">
                <li className="flex gap-2">
                  <Check size={12} className="mt-0.5 shrink-0 text-[#8ed3a4]" />
                  Requests use your existing signed-in session.
                </li>
                <li className="flex gap-2">
                  <Check size={12} className="mt-0.5 shrink-0 text-[#8ed3a4]" />
                  Workflow information is read-only and user-scoped.
                </li>
                <li className="flex gap-2">
                  <Check size={12} className="mt-0.5 shrink-0 text-[#8ed3a4]" />
                  Execution trace appears after the API completes.
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </div>

      <AnimatePresence>
        {configOpen && (
          <AgentConfigDialog
            key={editingAgent?.id ?? 'new-agent'}
            initialAgent={editingAgent}
            onClose={() => {
              setConfigOpen(false);
              setEditingAgentId(null);
            }}
            onSave={saveAgent}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
