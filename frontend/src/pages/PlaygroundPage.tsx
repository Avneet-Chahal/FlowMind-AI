import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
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
  createPlaygroundSession,
  fetchPlaygroundSession,
  fetchPlaygroundSessions,
  savePlaygroundExchange,
  type PlaygroundMessage,
  type PlaygroundSessionSummary,
} from '@/services/playgroundService';
import {
  fetchKnowledgeBases,
  getKnowledgeErrorMessage,
  type KnowledgeBaseModel,
} from '@/services/knowledgeService';
import { useAuthStore } from '@/store/authStore';
import '@/styles/playground.css';

function formatTimestamp(value: string): string {
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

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
            "{source.reference || 'No passage excerpt is available.'}"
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
        <span>No source passages were returned for this response.</span>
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

function AssistantMarkdown({ content }: { content: string }) {
  return (
    <div className="break-words text-xs leading-relaxed sm:text-sm">
      <ReactMarkdown
        components={{
          h1: ({ children }) => (
            <h1 className="mb-2 mt-3 text-lg font-bold text-fm-text-primary first:mt-0">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="mb-2 mt-3 text-base font-bold text-fm-text-primary first:mt-0">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="mb-1.5 mt-2.5 text-sm font-semibold text-fm-text-primary first:mt-0">{children}</h3>
          ),
          h4: ({ children }) => (
            <h4 className="mb-1.5 mt-2.5 text-sm font-semibold text-fm-text-primary first:mt-0">{children}</h4>
          ),
          h5: ({ children }) => (
            <h5 className="mb-1 mt-2 text-xs font-semibold text-fm-text-primary first:mt-0">{children}</h5>
          ),
          h6: ({ children }) => (
            <h6 className="mb-1 mt-2 text-xs font-semibold text-fm-text-muted first:mt-0">{children}</h6>
          ),
          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
          ul: ({ children }) => (
            <ul className="my-2 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>
          ),
          li: ({ children }) => <li className="pl-0.5">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-fm-text-primary">{children}</strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          pre: ({ children }) => (
            <pre className="my-2 max-w-full overflow-x-auto rounded-lg bg-bg-primary p-3 text-xs leading-5">
              {children}
            </pre>
          ),
          code: ({ className, children }) => (
            <code
              className={className
                ? `${className} font-mono`
                : 'rounded bg-bg-primary/70 px-1 py-0.5 font-mono text-[0.9em]'}
            >
              {children}
            </code>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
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
  const [sessions, setSessions] = useState<PlaygroundSessionSummary[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [messages, setMessages] = useState<PlaygroundMessage[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [isDocumentPanelOpen, setIsDocumentPanelOpen] = useState(false);

  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadPlayground() {
      setSessions([]);
      setActiveSessionId('');
      setMessages([]);
      setKnowledgeBases([]);
      setSelectedKbId('');
      setIsLoadingBases(true);
      setIsLoadingHistory(true);
      setIsLoadingSession(false);
      if (!userId) {
        setIsLoadingBases(false);
        setIsLoadingHistory(false);
        return;
      }

      const [basesResult, sessionsResult] = await Promise.allSettled([
        fetchKnowledgeBases(),
        fetchPlaygroundSessions(),
      ]);
      if (cancelled) return;

      if (basesResult.status === 'fulfilled') {
        setKnowledgeBases(basesResult.value);
        setSelectedKbId(basesResult.value[0]?.id ?? 'default');
      } else {
        setSelectedKbId('default');
        toast.error(getKnowledgeErrorMessage(basesResult.reason, 'Could not load knowledge bases.'));
      }
      setIsLoadingBases(false);

      if (sessionsResult.status === 'rejected') {
        setIsLoadingHistory(false);
        toast.error(getAIErrorMessage(sessionsResult.reason, 'Could not load conversation history.'));
        return;
      }

      setSessions(sessionsResult.value);
      const mostRecentSession = sessionsResult.value[0];
      if (!mostRecentSession) {
        setActiveSessionId('');
        setMessages([]);
        setIsLoadingHistory(false);
        return;
      }

      setIsLoadingSession(true);
      try {
        const session = await fetchPlaygroundSession(mostRecentSession.id);
        if (cancelled) return;
        setActiveSessionId(session.id);
        setMessages(session.messages);
        const matchingBase = basesResult.status === 'fulfilled'
          ? basesResult.value.find((base) => base.externalId === session.knowledgeBaseId)
          : undefined;
        if (matchingBase) setSelectedKbId(matchingBase.id);
      } catch (requestError) {
        if (!cancelled) {
          toast.error(getAIErrorMessage(requestError, 'Could not open the most recent conversation.'));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSession(false);
          setIsLoadingHistory(false);
        }
      }
    }

    void loadPlayground();
    return () => {
      cancelled = true;
    };
  }, [userId]);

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
    () => sessions.find((session) => session.id === activeSessionId),
    [sessions, activeSessionId],
  );

  useEffect(() => {
    conversationRef.current?.scrollTo({
      top: conversationRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, isSending]);

  async function createNewSession() {
    const newSession = await createPlaygroundSession(activeKb.externalId || defaultKbId);
    setSessions((prev) => [newSession, ...prev.filter((session) => session.id !== newSession.id)]);
    setActiveSessionId(newSession.id);
    setMessages([]);
    setDraft('');
    setError('');
    setFailedQuestion(null);
    return newSession;
  }

  async function handleCreateNewSession() {
    try {
      await createNewSession();
    } catch (requestError) {
      const message = getAIErrorMessage(requestError, 'Could not create a new conversation.');
      setError(message);
      toast.error(message);
    }
  }

  async function handleOpenSession(sessionId: string) {
    if (isSending || isLoadingSession || sessionId === activeSessionId) return;
    setIsLoadingSession(true);
    setError('');
    setFailedQuestion(null);
    try {
      const session = await fetchPlaygroundSession(sessionId);
      setActiveSessionId(session.id);
      setMessages(session.messages);
      const matchingBase = knowledgeBases.find((base) => base.externalId === session.knowledgeBaseId);
      if (matchingBase) setSelectedKbId(matchingBase.id);
    } catch (requestError) {
      const message = getAIErrorMessage(requestError, 'Could not open this conversation.');
      setError(message);
      toast.error(message);
    } finally {
      setIsLoadingSession(false);
    }
  }

  async function sendQuestion(question: string) {
    if (!question.trim() || isSending) return;

    setError('');
    setFailedQuestion(null);
    setIsSending(true);

    let targetSession = activeSession;
    let stage: 'session' | 'query' | 'save' = 'session';
    try {
      if (!targetSession) targetSession = await createNewSession();
      const session = targetSession;
      stage = 'query';
      const targetCollection = session.knowledgeBaseId || activeKb.externalId || defaultKbId;
      const result = await queryKnowledgeBase({
        query: question,
        knowledge_base_id: targetCollection,
        top_k: 5,
        include_sources: true,
      });
      stage = 'save';
      const exchange = await savePlaygroundExchange(
        session.id,
        question.trim(),
        result.answer,
        result.sources ?? [],
      );
      setSessions((prev) => [
        exchange.session,
        ...prev.filter((session) => session.id !== exchange.session.id),
      ]);
      setMessages((prev) => [...prev, ...exchange.messages]);
      setActiveSessionId(session.id);
      setFailedQuestion(null);
    } catch (requestError) {
      const errMessage = stage === 'save'
        ? `The answer was generated, but could not be saved: ${getAIErrorMessage(requestError, 'Unknown persistence error.')}`
        : stage === 'query'
          ? getKnowledgeErrorMessage(
              requestError,
              getAIErrorMessage(requestError, 'Could not query the knowledge base.'),
            )
          : getAIErrorMessage(requestError, 'Could not create a new conversation.');
      setError(errMessage);
      setFailedQuestion(question);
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
    <div className="fm-playground-page mx-auto flex min-h-[calc(100vh-4rem)] max-w-[1600px] flex-col gap-4 p-4 sm:p-5 lg:h-[calc(100vh-4rem)] lg:min-h-[640px] lg:p-6">
      {/* Top Header */}
      <header className="fm-playground-header flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="fm-playground-mark flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-emerald/25 bg-brand-emerald/15 text-brand-mint">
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
        <div className="fm-playground-controls flex flex-wrap items-center gap-2">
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
            disabled={isSending || isLoadingSession}
          >
            <Plus size={15} />
            <span className="hidden sm:inline">New Session</span>
          </Button>

          <button
            type="button"
            onClick={() => setIsDocumentPanelOpen((prev) => !prev)}
            title="Toggle Document Hub Panel"
            className={`rounded-xl border p-2 transition-colors ${
              isDocumentPanelOpen
                ? 'border-brand-emerald/40 bg-brand-emerald/10 text-brand-mint'
                : 'border-border-default bg-bg-card text-fm-text-muted hover:text-fm-text-primary'
            }`}
          >
            {isDocumentPanelOpen ? (
              <PanelRightClose size={16} />
            ) : (
              <PanelRightOpen size={16} />
            )}
          </button>
        </div>
      </header>

      {/* Main Grid Layout */}
      <div className="fm-playground-layout grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        <aside className="fm-playground-history flex flex-col overflow-hidden rounded-2xl border border-border-default bg-bg-card lg:col-span-3">
          <div className="flex items-center justify-between border-b border-border-default px-4 py-3">
            <div className="flex items-center gap-2">
              <History size={15} className="text-brand-emerald" />
              <span className="text-xs font-semibold uppercase tracking-wider text-fm-text-muted">
                History
              </span>
            </div>
            <span className="rounded-full bg-bg-elevated px-2 py-0.5 text-[10px] font-mono text-fm-text-muted">
              {sessions.length}
            </span>
          </div>

          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
            {isLoadingHistory ? (
              <div className="flex items-center justify-center gap-2 px-3 py-8 text-xs text-fm-text-muted">
                <Loader2 size={14} className="animate-spin text-brand-emerald" />
                Loading history…
              </div>
            ) : sessions.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <MessageSquare size={18} className="mx-auto mb-2 text-fm-text-muted" />
                <p className="text-xs font-medium text-fm-text-secondary">No conversation history</p>
                <p className="mt-1 text-[11px] leading-5 text-fm-text-muted">
                  Your saved sessions will appear here.
                </p>
              </div>
            ) : sessions.map((session) => (
              <button
                key={session.id}
                type="button"
                onClick={() => void handleOpenSession(session.id)}
                disabled={isLoadingSession || isSending}
                className={`flex w-full items-start justify-between rounded-xl p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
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
                    <span>{session.messageCount} messages</span>
                    <span>·</span>
                    <span>{formatTimestamp(session.updatedAt)}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* Central Chat Panel */}
        <main
          className={`fm-playground-chat flex min-h-[540px] min-w-0 flex-col overflow-hidden rounded-2xl border border-border-default bg-bg-card ${
            isDocumentPanelOpen ? 'lg:col-span-6' : 'lg:col-span-9'
          }`}
        >
          {/* Chat Meta Header */}
          <div className="fm-playground-chat-header flex items-center justify-between gap-3 border-b border-border-default px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-bg-elevated text-brand-emerald">
                <MessageSquareText size={16} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-fm-text-primary">
                  {activeSession?.title || 'Knowledge Assistant'}
                </p>
                <p className="truncate text-[11px] text-fm-text-muted">
                  Grounded with ChromaDB top-k retrieval · {activeSession?.knowledgeBaseId || activeKb.externalId || defaultKbId}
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
            className="fm-playground-conversation min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5"
          >
            {isLoadingSession ? (
              <div className="flex h-full min-h-72 items-center justify-center gap-2 text-xs text-fm-text-muted">
                <Loader2 size={16} className="animate-spin text-brand-emerald" />
                Loading conversation…
              </div>
            ) : messages.length === 0 ? (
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
                  Ask questions grounded in indexed documents. Retrieved source passages appear
                  with the answer when available.
                </p>

                {sessions.length === 0 && (
                  <p className="mt-4 max-w-md text-[11px] leading-relaxed text-fm-text-muted">
                    No saved conversations yet. Ask a question to start your first session.
                  </p>
                )}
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
                          {formatTimestamp(message.createdAt)}
                        </span>
                      </div>
                      {message.role === 'assistant' ? (
                        <AssistantMarkdown content={message.content} />
                      ) : (
                        <p className="whitespace-pre-wrap break-words text-xs leading-relaxed sm:text-sm">
                          {message.content}
                        </p>
                      )}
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
                  onClick={() => void sendQuestion(failedQuestion)}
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
            className="fm-playground-composer border-t border-border-default p-3 sm:p-4"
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
                disabled={!draft.trim() || isSending || isLoadingSession}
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
        {isDocumentPanelOpen && (
          <aside className="min-h-[380px] lg:col-span-3 lg:min-h-0">
            <KnowledgeBasePanel knowledgeBaseId={activeKb.externalId || defaultKbId} compact />
          </aside>
        )}
      </div>
    </div>
  );
}