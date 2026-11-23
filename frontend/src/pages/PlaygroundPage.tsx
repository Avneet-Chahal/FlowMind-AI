import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Bot,
  FileSearch,
  MessageSquareText,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import Button from '@/components/common/Button';
import KnowledgeBasePanel from '@/components/ai/KnowledgeBasePanel';
import {
  getAIErrorMessage,
  getUserKnowledgeBaseId,
  queryKnowledgeBase,
  type SourceReference,
} from '@/services/ai';
import { useAuthStore } from '@/store/authStore';

interface PlaygroundMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: SourceReference[];
}

function CitationList({ sources }: { sources: SourceReference[] }) {
  if (!sources.length) {
    return (
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-border-default bg-bg-secondary/70 p-3 text-xs leading-5 text-fm-text-muted">
        <FileSearch size={15} className="mt-0.5 shrink-0 text-brand-emerald" />
        <span>No matching passages were found in your documents for this answer.</span>
      </div>
    );
  }

  return (
    <div className="mt-4 border-t border-border-default/80 pt-3">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-fm-text-muted">
        Sources · {sources.length}
      </p>
      <ul className="space-y-2">
        {sources.map((source, index) => {
          const relevance = Math.round(Math.max(0, Math.min(1, source.relevance_score)) * 100);
          return (
            <li
              key={`${source.document_id}-${source.chunk_index}-${index}`}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-border-default bg-bg-primary/60 px-3 py-2"
            >
              <span className="min-w-0 flex-1 truncate text-xs font-medium text-fm-text-secondary">
                {source.document_name}
              </span>
              <span className="shrink-0 text-[11px] text-fm-text-muted">
                Chunk {source.chunk_index + 1}
                {source.page !== null && source.page !== undefined ? ` · Page ${source.page}` : ''}
              </span>
              <span className="shrink-0 rounded-full bg-brand-emerald/15 px-2 py-0.5 text-[10px] font-medium text-brand-mint">
                {relevance}% match
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function PlaygroundPage() {
  const userId = useAuthStore((state) => state.user?.id);
  const knowledgeBaseId = useMemo(
    () => (userId ? getUserKnowledgeBaseId(userId) : ''),
    [userId],
  );
  const [messages, setMessages] = useState<PlaygroundMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    conversationRef.current?.scrollTo({
      top: conversationRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, isSending]);

  function startNewConversation() {
    if (isSending) return;
    setMessages([]);
    setDraft('');
    setError('');
    setFailedQuestion(null);
  }

  async function sendQuestion(question: string, isRetry = false) {
    if (!question.trim() || isSending) return;
    if (!knowledgeBaseId) {
      setError('Your account could not be identified. Sign in again and retry.');
      return;
    }

    setError('');
    setFailedQuestion(null);
    if (!isRetry) {
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: 'user', content: question },
      ]);
    }
    setIsSending(true);

    try {
      const result = await queryKnowledgeBase({
        query: question,
        knowledge_base_id: knowledgeBaseId,
        top_k: 5,
        include_sources: true,
      });
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: result.answer,
          sources: result.sources,
        },
      ]);
    } catch (requestError) {
      setError(getAIErrorMessage(requestError, 'The question could not be answered.'));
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
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-[1600px] flex-col gap-4 p-4 sm:p-5 lg:h-[calc(100vh-4rem)] lg:min-h-[640px] lg:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-emerald/25 bg-brand-emerald/15 text-brand-mint">
            <Sparkles size={20} />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-emerald">
              AI Playground
            </p>
            <h1 className="truncate text-xl font-bold text-fm-text-primary sm:text-2xl">
              Ask your knowledge base
            </h1>
          </div>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={startNewConversation}
          disabled={isSending || messages.length === 0}
          className="shrink-0"
        >
          <Plus size={16} />
          New conversation
        </Button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <main className="flex min-h-[540px] min-w-0 flex-col overflow-hidden rounded-2xl border border-border-default bg-bg-card lg:min-h-0">
          <div className="flex items-center justify-between gap-3 border-b border-border-default px-4 py-3.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-bg-elevated text-brand-emerald">
                <MessageSquareText size={16} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-fm-text-primary">Document chat</p>
                <p className="truncate text-[11px] text-fm-text-muted">
                  Answers are grounded in your indexed files
                </p>
              </div>
            </div>
            <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-status-success/20 bg-status-success/10 px-2.5 py-1 text-[10px] font-medium text-status-success sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-status-success" />
              Account-scoped index
            </span>
          </div>

          <div
            ref={conversationRef}
            aria-label="Conversation"
            aria-live="polite"
            className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6"
          >
            {messages.length === 0 ? (
              <div className="flex h-full min-h-72 flex-col items-center justify-center px-4 py-8 text-center">
                <motion.span
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-emerald/25 bg-brand-emerald/15 text-brand-mint"
                >
                  <Bot size={25} />
                </motion.span>
                <h2 className="text-base font-semibold text-fm-text-primary">
                  What would you like to know?
                </h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-fm-text-muted">
                  Ask a question about your indexed documents. FlowMind retrieves relevant passages and includes citations with the answer.
                </p>
                <p className="mt-4 text-xs text-fm-text-muted">
                  Upload or refresh files in the knowledge panel to the right.
                </p>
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
                          ? 'rounded-br-md bg-brand-emerald/20 text-fm-text-primary border border-brand-emerald/30'
                          : 'rounded-bl-md border border-border-default bg-bg-secondary/70 text-fm-text-secondary'
                      }`}
                    >
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-fm-text-muted">
                        {message.role === 'user' ? 'You' : 'FlowMind · grounded answer'}
                      </p>
                      <p className="whitespace-pre-wrap break-words text-sm leading-6">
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
                  Searching documents and generating response…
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

          {error && (
            <div
              role="alert"
              className="mx-4 mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-error/20 bg-status-error/10 px-3.5 py-3 sm:mx-5"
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

          <form
            onSubmit={(event) => void handleSubmit(event)}
            className="border-t border-border-default p-3 sm:p-4"
          >
            <label htmlFor="playground-question" className="sr-only">
              Ask your knowledge base
            </label>
            <div className="flex items-end gap-2 rounded-xl border border-border-default bg-bg-input p-2 transition-colors focus-within:border-brand-emerald">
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
                placeholder="Ask a question about your documents…"
                disabled={isSending || !knowledgeBaseId}
                className="max-h-36 min-h-11 flex-1 resize-y bg-transparent px-2 py-2 text-sm leading-5 text-fm-text-primary outline-none placeholder:text-fm-text-muted disabled:opacity-50"
              />
              <Button
                type="submit"
                size="sm"
                aria-label="Send question"
                disabled={!draft.trim() || isSending || !knowledgeBaseId}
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

        <aside className="min-h-[380px] lg:min-h-0">
          <KnowledgeBasePanel knowledgeBaseId={knowledgeBaseId} compact />
        </aside>
      </div>
    </div>
  );
}
