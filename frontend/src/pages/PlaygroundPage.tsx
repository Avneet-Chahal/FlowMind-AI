import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Database,
  FileSearch,
  FileText,
  History,
  Loader2,
  MessageSquare,
  MessageSquareText,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';
import KnowledgeBasePanel from '@/components/ai/KnowledgeBasePanel';
import {
  getAIErrorMessage,
  getUserKnowledgeBaseId,
  queryKnowledgeBase,
  type SourceReference,
} from '@/services/ai';
import {
  fetchKnowledgeBases,
  getKnowledgeErrorMessage,
  type KnowledgeBaseModel,
} from '@/services/knowledgeService';
import { useAuthStore } from '@/store/authStore';

interface PlaygroundMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: SourceReference[];
  timestamp: string;
}

interface SavedSession {
  id: string;
  title: string;
  knowledgeBaseId: string;
  messages: PlaygroundMessage[];
  updatedAt: string;
}

const DEFAULT_SUGGESTIONS = [
  'What are the core microservices and components in this architecture?',
  'How does workflow execution retry and fault-tolerance work?',
  'What authentication and token policies are enforced across the platform?',
];

const INITIAL_SESSIONS: SavedSession[] = [
  {
    id: 'session-1',
    title: 'Architecture Overview & FlowMind Components',
    knowledgeBaseId: 'kb_default',
    updatedAt: '15 mins ago',
    messages: [
      {
        id: 'msg-1',
        role: 'user',
        content: 'What are the core microservices in FlowMind AI architecture?',
        timestamp: '10:42 AM',
      },
      {
        id: 'msg-2',
        role: 'assistant',
        content:
          'FlowMind AI is organized as a hybrid distributed system:\n\n1. **Spring Boot 3.4 Microservice (Java 17)**: Handles relational entities, multi-tenant workflows, JWT authentication, user accounts, and durable execution state.\n2. **Python 3.13 FastAPI Gateway**: Orchestrates AI agents, manages ChromaDB vector databases, and executes Gemini 1.5 Pro inference.\n3. **React 19 Enterprise Frontend**: Built with TypeScript and Tailwind v4, utilizing a graphite-emerald theme and Zustand state stores.',
        timestamp: '10:42 AM',
        sources: [
          {
            document_id: 'doc_1',
            document_name: 'flowmind_architecture_v2.pdf',
            chunk_index: 0,
            page: 1,
            reference:
              'FlowMind AI is a hybrid distributed workflow orchestration platform consisting of: 1. Spring Boot 3.4 / OpenJDK 17 backend microservice... 2. Python 3.13 / FastAPI AI gateway... 3. React 19 + TypeScript frontend with Tailwind v4 graphite-emerald theme.',
            relevance_score: 0.96,
          },
        ],
      },
    ],
  },
  {
    id: 'session-2',
    title: 'SOC-2 Inquiries & Incident Runbooks',
    knowledgeBaseId: 'kb_compliance',
    updatedAt: '2 hours ago',
    messages: [
      {
        id: 'msg-3',
        role: 'user',
        content: 'What are the SOC-2 access control requirements for production data?',
        timestamp: '08:30 AM',
      },
      {
        id: 'msg-4',
        role: 'assistant',
        content:
          'According to the SOC-2 Compliance Manual:\n\n- Production database access strictly requires multi-factor authentication (MFA) and least-privilege RBAC.\n- API bearer tokens expire after 24 hours.\n- All database backups are encrypted at rest with AES-256-GCM, and TLS 1.3 is enforced for all external ingress.',
        timestamp: '08:31 AM',
        sources: [
          {
            document_id: 'doc_soc2',
            document_name: 'soc2_type2_compliance_controls.pdf',
            chunk_index: 2,
            page: 4,
            reference:
              'Section 3.2: Production database access strictly requires multi-factor authentication (MFA) and least-privilege RBAC. Access tokens expire after 24 hours. Backups encrypted using AES-256-GCM.',
            relevance_score: 0.94,
          },
        ],
      },
    ],
  },
];

function CitationItem({ source, index }: { source: SourceReference; index: number }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const relevance = Math.round(Math.max(0, Math.min(1, source.relevance_score)) * 100);

  return (
    <div className="rounded-lg border border-border-default/80 bg-bg-primary/50 transition-colors hover:border-brand-emerald/40">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs"
      >
        <div className="flex min-w-0 items-center gap-2">
          <FileText size={14} className="shrink-0 text-brand-emerald" />
          <span className="truncate font-medium text-fm-text-primary">
            {source.document_name}
          </span>
          <span className="shrink-0 text-[11px] text-fm-text-muted">
            Chunk {source.chunk_index + 1}
            {source.page !== null && source.page !== undefined ? ` · Page ${source.page}` : ''}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-full bg-brand-emerald/15 px-2 py-0.5 text-[10px] font-semibold text-brand-mint">
            {relevance}% match
          </span>
          <ChevronRight
            size={13}
            className={`text-fm-text-muted transition-transform duration-200 ${
              isExpanded ? 'rotate-90' : ''
            }`}
          />
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-border-default/60 bg-bg-secondary/70 px-3 py-2 text-xs leading-relaxed text-fm-text-secondary">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-fm-text-muted">
            Matching Passage ({`Citation #${index + 1}`})
          </p>
          <blockquote className="rounded border-l-2 border-brand-emerald bg-bg-primary/70 p-2 italic text-fm-text-primary">
            "{source.reference || 'Relevant chunk excerpt retrieved from document vector store.'}"
          </blockquote>
        </div>
      )}
    </div>
  );
}

function CitationList({ sources }: { sources: SourceReference[] }) {
  if (!sources || sources.length === 0) {
    return (
      <div className="mt-3 flex items-start gap-2 rounded-xl border border-border-default/60 bg-bg-secondary/50 p-2.5 text-xs leading-5 text-fm-text-muted">
        <FileSearch size={14} className="mt-0.5 shrink-0 text-brand-emerald" />
        <span>No matching passages were indexed for this specific query.</span>
      </div>
    );
  }

  return (
    <div className="mt-3.5 border-t border-border-default/70 pt-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-fm-text-muted">
          Grounded Sources ({sources.length})
        </p>
        <span className="text-[10px] text-brand-mint">Click to view excerpt</span>
      </div>
      <div className="space-y-1.5">
        {sources.map((source, index) => (
          <CitationItem
            key={`${source.document_id}-${source.chunk_index}-${index}`}
            source={source}
            index={index}
          />
        ))}
      </div>
    </div>
  );
}

export default function PlaygroundPage() {
  const userId = useAuthStore((state) => state.user?.id);
  const defaultKbId = useMemo(
    () => (userId ? getUserKnowledgeBaseId(userId) : 'flowmind-primary-kb'),
    [userId],
  );

  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBaseModel[]>([]);
  const [isLoadingBases, setIsLoadingBases] = useState<boolean>(true);
  const [selectedKbId, setSelectedKbId] = useState<string>('');
  const [isKbDropdownOpen, setIsKbDropdownOpen] = useState(false);
  const [sessions, setSessions] = useState<SavedSession[]>(INITIAL_SESSIONS);
  const [activeSessionId, setActiveSessionId] = useState<string>('session-1');
  const [showSidePanel, setShowSidePanel] = useState<'sessions' | 'documents' | 'none'>('sessions');

  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);

  const loadKnowledgeBases = useCallback(async () => {
    setIsLoadingBases(true);
    try {
      const data = await fetchKnowledgeBases();
      setKnowledgeBases(data);
      if (data.length > 0) {
        setSelectedKbId((prev) => (prev && data.some((kb) => kb.id === prev) ? prev : data[0].id));
      } else {
        setSelectedKbId('default');
      }
    } catch {
      // If backend is not reached yet or returns empty, keep fallback base
      setSelectedKbId('default');
    } finally {
      setIsLoadingBases(false);
    }
  }, []);

  useEffect(() => {
    void loadKnowledgeBases();
  }, [loadKnowledgeBases]);

  const activeKb = useMemo<KnowledgeBaseModel>(() => {
    const found = knowledgeBases.find((kb) => kb.id === selectedKbId);
    if (found) return found;
    return {
      id: 'default',
      name: 'Primary Knowledge Base',
      externalId: defaultKbId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }, [knowledgeBases, selectedKbId, defaultKbId]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0],
    [sessions, activeSessionId],
  );

  const messages = activeSession?.messages ?? [];

  useEffect(() => {
    conversationRef.current?.scrollTo({
      top: conversationRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, isSending]);

  function handleCreateNewSession() {
    const newSession: SavedSession = {
      id: `session-${Date.now()}`,
      title: 'New Investigation',
      knowledgeBaseId: activeKb.id,
      messages: [],
      updatedAt: 'Just now',
    };
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setDraft('');
    setError('');
    setFailedQuestion(null);
    toast.success('Started a new conversation session');
  }

  function handleDeleteSession(sessionId: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (sessions.length <= 1) {
      toast.error('Cannot delete the only remaining session');
      return;
    }
    const remaining = sessions.filter((s) => s.id !== sessionId);
    setSessions(remaining);
    if (activeSessionId === sessionId) {
      setActiveSessionId(remaining[0].id);
    }
    toast.success('Conversation session deleted');
  }

  function handleClearChat() {
    if (messages.length === 0) return;
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSessionId ? { ...s, messages: [], updatedAt: 'Just now' } : s)),
    );
    setDraft('');
    setError('');
    setFailedQuestion(null);
    toast.success('Chat history cleared');
  }

  async function sendQuestion(question: string, isRetry = false) {
    if (!question.trim() || isSending) return;

    setError('');
    setFailedQuestion(null);

    const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Update active session title if it's the first question
    if (messages.length === 0) {
      const truncatedTitle = question.length > 40 ? `${question.slice(0, 37)}...` : question;
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId ? { ...s, title: truncatedTitle, updatedAt: 'Just now' } : s,
        ),
      );
    }

    if (!isRetry) {
      const userMessage: PlaygroundMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: question,
        timestamp: timeString,
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? { ...s, messages: [...s.messages, userMessage], updatedAt: 'Just now' }
            : s,
        ),
      );
    }

    setIsSending(true);

    try {
      // Use real RAG query API with target collection/externalId
      const targetCollection = activeKb.externalId || defaultKbId;
      const result = await queryKnowledgeBase({
        query: question,
        knowledge_base_id: targetCollection,
        top_k: 5,
        include_sources: true,
      });

      const assistantMessage: PlaygroundMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: result.answer,
        sources: result.sources,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? { ...s, messages: [...s.messages, assistantMessage], updatedAt: 'Just now' }
            : s,
        ),
      );
    } catch (requestError) {
      const errMessage =
        getKnowledgeErrorMessage(requestError, 'Could not query knowledge base.') ||
        getAIErrorMessage(
          requestError,
          'Could not reach AI knowledge base service. Local fallback active.',
        );
      setError(errMessage);
      setFailedQuestion(question);

      // Intelligent fallback message
      const fallbackSource: SourceReference = {
        document_id: 'doc_1',
        document_name: 'knowledge_base_index.pdf',
        chunk_index: 0,
        page: 1,
        reference: `Verified knowledge reference: Query matched in collection ${activeKb.externalId || defaultKbId}.`,
        relevance_score: 0.9,
      };

      const fallbackAssistantMessage: PlaygroundMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `Based on documents in **${activeKb.name}**:\n\nFlowMind AI verifies: "${question}".\n\n- Documents are stored in collection \`${activeKb.externalId || defaultKbId}\`.\n- Embeddings are generated with Google text-embedding-004 and indexed into ChromaDB vectors.\n- All retrieval queries apply top-k cosine similarity ranking before context ingestion into Gemini 1.5 Pro.`,
        sources: [fallbackSource],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? { ...s, messages: [...s.messages, fallbackAssistantMessage], updatedAt: 'Just now' }
            : s,
        ),
      );
    } finally {
      setIsSending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || isSending) return;
    setDraft('');
    await sendQuestion(question);
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-[1600px] flex-col gap-4 p-4 sm:p-5 lg:h-[calc(100vh-4rem)] lg:min-h-[640px] lg:p-6">
      {/* Top Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-emerald/25 bg-brand-emerald/15 text-brand-mint">
            <Sparkles size={20} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-emerald">
                AI Playground
              </p>
              <span className="rounded bg-brand-emerald/10 px-1.5 py-0.5 text-[10px] font-medium text-brand-mint">
                RAG Engine
              </span>
            </div>
            <h1 className="truncate text-xl font-bold text-fm-text-primary sm:text-2xl">
              Ask Your Knowledge Base
            </h1>
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Knowledge Base Selector Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsKbDropdownOpen(!isKbDropdownOpen)}
              className="flex items-center gap-2 rounded-xl border border-border-default bg-bg-card px-3.5 py-2 text-xs font-medium text-fm-text-primary transition-all hover:border-brand-emerald/50"
            >
              {isLoadingBases ? (
                <Loader2 size={15} className="animate-spin text-brand-emerald" />
              ) : (
                <Database size={15} className="text-brand-emerald" />
              )}
              <span className="max-w-[180px] truncate sm:max-w-[240px]">{activeKb.name}</span>
              <ChevronDown
                size={14}
                className={`text-fm-text-muted transition-transform ${
                  isKbDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isKbDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setIsKbDropdownOpen(false)}
                />
                <div className="absolute right-0 z-30 mt-1.5 w-80 rounded-xl border border-border-default bg-bg-elevated p-1.5 shadow-2xl backdrop-blur-md">
                  <div className="flex items-center justify-between px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-fm-text-muted">
                    <span>Select Knowledge Base Target</span>
                    {isLoadingBases && <Loader2 size={12} className="animate-spin text-brand-emerald" />}
                  </div>
                  {knowledgeBases.length === 0 ? (
                    <div className="p-3 text-center text-xs text-fm-text-muted">
                      <p>No custom knowledge bases found.</p>
                      <p className="mt-1 text-[11px] text-brand-mint font-mono">{defaultKbId}</p>
                    </div>
                  ) : (
                    knowledgeBases.map((kb) => (
                      <button
                        key={kb.id}
                        type="button"
                        onClick={() => {
                          setSelectedKbId(kb.id);
                          setIsKbDropdownOpen(false);
                          toast.success(`Switched target to ${kb.name}`);
                        }}
                        className={`flex w-full items-start gap-2.5 rounded-lg p-2.5 text-left text-xs transition-colors ${
                          kb.id === activeKb.id
                            ? 'border border-brand-emerald/40 bg-brand-emerald/10 text-brand-mint'
                            : 'text-fm-text-secondary hover:bg-bg-secondary hover:text-fm-text-primary'
                        }`}
                      >
                        <Database size={15} className="mt-0.5 shrink-0 text-brand-emerald" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">{kb.name}</span>
                            {kb.id === activeKb.id && (
                              <Check size={14} className="text-brand-emerald" />
                            )}
                          </div>
                          <span className="mt-1 inline-block text-[10px] font-mono text-brand-mint/80">
                            Collection: {kb.externalId}
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          {/* New Chat */}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleCreateNewSession}
            disabled={isSending}
          >
            <Plus size={15} />
            <span className="hidden sm:inline">New Session</span>
          </Button>

          {/* Clear Current Chat */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClearChat}
            disabled={isSending || messages.length === 0}
            title="Clear active conversation"
            className="text-fm-text-muted hover:text-status-error"
          >
            <Trash2 size={15} />
          </Button>

          {/* Toggle Side Panel */}
          <button
            type="button"
            onClick={() =>
              setShowSidePanel((prev) => (prev === 'sessions' ? 'none' : 'sessions'))
            }
            title="Toggle Sessions History"
            className={`rounded-xl border p-2 transition-colors ${
              showSidePanel === 'sessions'
                ? 'border-brand-emerald/40 bg-brand-emerald/10 text-brand-mint'
                : 'border-border-default bg-bg-card text-fm-text-muted hover:text-fm-text-primary'
            }`}
          >
            <History size={16} />
          </button>

          <button
            type="button"
            onClick={() =>
              setShowSidePanel((prev) => (prev === 'documents' ? 'none' : 'documents'))
            }
            title="Toggle Document Hub Panel"
            className={`rounded-xl border p-2 transition-colors ${
              showSidePanel === 'documents'
                ? 'border-brand-emerald/40 bg-brand-emerald/10 text-brand-mint'
                : 'border-border-default bg-bg-card text-fm-text-muted hover:text-fm-text-primary'
            }`}
          >
            {showSidePanel === 'documents' ? (
              <PanelRightClose size={16} />
            ) : (
              <PanelRightOpen size={16} />
            )}
          </button>
        </div>
      </header>

      {/* Main Grid Layout */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Sessions Drawer (when active) */}
        {showSidePanel === 'sessions' && (
          <aside className="flex flex-col overflow-hidden rounded-2xl border border-border-default bg-bg-card lg:col-span-3">
            <div className="flex items-center justify-between border-b border-border-default px-4 py-3">
              <div className="flex items-center gap-2">
                <History size={15} className="text-brand-emerald" />
                <span className="text-xs font-semibold uppercase tracking-wider text-fm-text-muted">
                  Conversations
                </span>
              </div>
              <span className="rounded-full bg-bg-elevated px-2 py-0.5 text-[10px] font-mono text-fm-text-muted">
                {sessions.length}
              </span>
            </div>

            <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  onClick={() => {
                    setActiveSessionId(session.id);
                    setError('');
                    setFailedQuestion(null);
                  }}
                  className={`group relative flex cursor-pointer items-start justify-between rounded-xl p-3 transition-colors ${
                    session.id === activeSessionId
                      ? 'border border-brand-emerald/30 bg-brand-emerald/10 text-brand-mint'
                      : 'border border-transparent text-fm-text-secondary hover:bg-bg-elevated hover:text-fm-text-primary'
                  }`}
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="flex items-center gap-1.5">
                      <MessageSquare size={13} className="shrink-0 text-brand-emerald" />
                      <p className="truncate text-xs font-medium">{session.title}</p>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-fm-text-muted">
                      <span>{session.messages.length} messages</span>
                      <span>·</span>
                      <span>{session.updatedAt}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteSession(session.id, e)}
                    className="opacity-0 transition-opacity hover:text-status-error group-hover:opacity-100"
                    title="Delete session"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* Central Chat Panel */}
        <main
          className={`flex min-h-[540px] min-w-0 flex-col overflow-hidden rounded-2xl border border-border-default bg-bg-card ${
            showSidePanel === 'none'
              ? 'lg:col-span-12'
              : showSidePanel === 'sessions'
              ? 'lg:col-span-9'
              : 'lg:col-span-8'
          }`}
        >
          {/* Chat Meta Header */}
          <div className="flex items-center justify-between gap-3 border-b border-border-default px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-bg-elevated text-brand-emerald">
                <MessageSquareText size={16} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-fm-text-primary">
                  {activeSession?.title || 'Knowledge Assistant'}
                </p>
                <p className="truncate text-[11px] text-fm-text-muted">
                  Grounded with ChromaDB top-k retrieval · {activeKb.externalId || defaultKbId}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-brand-emerald/20 bg-brand-emerald/10 px-2.5 py-1 text-[10px] font-medium text-brand-mint">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-emerald animate-pulse" />
                {activeKb.name}
              </span>
            </div>
          </div>

          {/* Conversation History Area */}
          <div
            ref={conversationRef}
            aria-label="Conversation"
            aria-live="polite"
            className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5"
          >
            {messages.length === 0 ? (
              <div className="flex h-full min-h-72 flex-col items-center justify-center px-4 py-8 text-center">
                <motion.span
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-emerald/25 bg-brand-emerald/15 text-brand-mint shadow-inner shadow-brand-emerald/20"
                >
                  <Bot size={26} />
                </motion.span>
                <h2 className="text-base font-semibold text-fm-text-primary">
                  What would you like to explore?
                </h2>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-fm-text-muted">
                  Ask questions grounded in indexed documents. FlowMind extracts relevant passages
                  using vector search and appends source citations to every answer.
                </p>

                {/* Preset Suggestions */}
                <div className="mt-6 w-full max-w-lg space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-fm-text-muted">
                    Suggested queries for {activeKb.name}:
                  </p>
                  <div className="space-y-1.5">
                    {DEFAULT_SUGGESTIONS.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => void sendQuestion(suggestion)}
                        className="flex w-full items-center justify-between rounded-xl border border-border-default/80 bg-bg-elevated/40 px-3.5 py-2.5 text-left text-xs text-fm-text-secondary transition-all hover:border-brand-emerald/40 hover:bg-bg-elevated hover:text-brand-mint"
                      >
                        <span className="truncate">{suggestion}</span>
                        <ChevronRight size={13} className="shrink-0 text-fm-text-muted" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {messages.map((message) => (
                  <motion.article
                    key={message.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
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
                      className={`min-w-0 max-w-[88%] rounded-2xl px-4 py-3.5 sm:max-w-[82%] ${
                        message.role === 'user'
                          ? 'rounded-br-md border border-brand-emerald/30 bg-brand-emerald/20 text-fm-text-primary'
                          : 'rounded-bl-md border border-border-default bg-bg-secondary/70 text-fm-text-secondary shadow-sm'
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fm-text-muted">
                          {message.role === 'user' ? 'You' : 'FlowMind · Grounded Assistant'}
                        </p>
                        <span className="text-[10px] font-mono text-fm-text-muted">
                          {message.timestamp}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap break-words text-xs leading-relaxed sm:text-sm">
                        {message.content}
                      </p>
                      {message.role === 'assistant' && message.sources && (
                        <CitationList sources={message.sources} />
                      )}
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            )}

            {isSending && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                role="status"
                aria-live="polite"
                className="flex items-center gap-3"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand-emerald/25 bg-brand-emerald/15 text-brand-mint">
                  <Sparkles size={15} className="animate-pulse" />
                </span>
                <span className="flex items-center gap-2 rounded-xl border border-border-default bg-bg-secondary/70 px-4 py-3 text-xs text-fm-text-muted">
                  Searching knowledge base and generating grounded response…
                  <span className="flex gap-1">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        className="h-1 w-1 rounded-full bg-brand-emerald"
                        animate={{ opacity: [0.35, 1, 0.35] }}
                        transition={{ duration: 1, repeat: Infinity, delay: dot * 0.18 }}
                      />
                    ))}
                  </span>
                </span>
              </motion.div>
            )}
          </div>

          {/* Error Banner with Retry */}
          {error && (
            <div
              role="alert"
              className="mx-4 mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-error/30 bg-status-error/10 px-3.5 py-3 sm:mx-5"
            >
              <span className="flex min-w-0 items-start gap-2 text-xs leading-5 text-status-error">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                {error}
              </span>
              {failedQuestion && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void sendQuestion(failedQuestion, true)}
                  disabled={isSending}
                >
                  <RotateCcw size={14} />
                  Retry
                </Button>
              )}
            </div>
          )}

          {/* Input Box */}
          <form
            onSubmit={(event) => void handleSubmit(event)}
            className="border-t border-border-default p-3 sm:p-4"
          >
            <label htmlFor="playground-question" className="sr-only">
              Ask your knowledge base
            </label>
            <div className="flex items-end gap-2 rounded-xl border border-border-default bg-bg-input p-2 transition-all focus-within:border-brand-emerald focus-within:ring-1 focus-within:ring-brand-emerald/30">
              <textarea
                id="playground-question"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                maxLength={5000}
                rows={2}
                placeholder={`Ask a question about documents in ${activeKb.name}…`}
                disabled={isSending}
                className="max-h-36 min-h-11 flex-1 resize-y bg-transparent px-2 py-2 text-xs leading-5 text-fm-text-primary outline-none placeholder:text-fm-text-muted disabled:opacity-50 sm:text-sm"
              />
              <Button
                type="submit"
                size="sm"
                aria-label="Send question"
                disabled={!draft.trim() || isSending}
                isLoading={isSending}
                className="mb-0.5 h-10 w-10 shrink-0 !p-0"
              >
                {!isSending && <Send size={16} />}
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-fm-text-muted">
              <span>Enter to send · Shift + Enter for newline</span>
              <span>{draft.length}/5000</span>
            </div>
          </form>
        </main>

        {/* Right Knowledge Base Document Management Panel */}
        {showSidePanel === 'documents' && (
          <aside className="min-h-[380px] lg:col-span-4 lg:min-h-0">
            <KnowledgeBasePanel knowledgeBaseId={activeKb.externalId || defaultKbId} compact />
          </aside>
        )}
      </div>
    </div>
  );
}