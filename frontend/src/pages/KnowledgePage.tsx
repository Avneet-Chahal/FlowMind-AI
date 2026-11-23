import { Link } from 'react-router-dom';
import { ArrowRight, Database } from 'lucide-react';
import KnowledgeBasePanel from '@/components/ai/KnowledgeBasePanel';
import { useAuthStore } from '@/store/authStore';
import { getUserKnowledgeBaseId } from '@/services/ai';

export default function KnowledgePage() {
  const userId = useAuthStore((state) => state.user?.id);
  const knowledgeBaseId = userId ? getUserKnowledgeBaseId(userId) : '';

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-5 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-emerald">Knowledge Hub</p>
          <h1 className="mt-1 text-2xl font-bold text-fm-text-primary sm:text-3xl tracking-tight">
            Document Repository
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-fm-text-muted">
            Upload PDF or TXT files to build a private, searchable knowledge base for grounded AI answers.
          </p>
        </div>
        <Link
          to="/playground"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-emerald via-brand-forest to-[#047857] px-6 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(16,185,129,0.25)] transition-all hover:brightness-110 sm:w-auto"
        >
          Ask your documents <ArrowRight size={17} />
        </Link>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.8fr)]">
        <div className="min-h-[560px]">
          <KnowledgeBasePanel knowledgeBaseId={knowledgeBaseId} />
        </div>
        <aside className="flex flex-col justify-between rounded-2xl border border-border-default bg-gradient-to-br from-brand-emerald/10 via-bg-card to-bg-card p-5 sm:p-6">
          <div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-emerald/25 bg-brand-emerald/15 text-brand-mint">
              <Database size={20} />
            </span>
            <h2 className="mt-4 text-base font-semibold text-fm-text-primary">
              Account-Scoped Isolation
            </h2>
            <p className="mt-2 text-sm leading-6 text-fm-text-muted">
              Knowledge Hub and AI Playground leverage an account-scoped vector collection. Documents are immediately vectorized for precise semantic search.
            </p>
          </div>
          <p className="mt-6 rounded-xl border border-border-default bg-bg-primary/60 p-4 text-xs leading-5 text-fm-text-muted">
            PDF files must contain extractable text. Scanned or image-only PDFs and encrypted PDFs are not supported.
          </p>
        </aside>
      </div>
    </div>
  );
}
