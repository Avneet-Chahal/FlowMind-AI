import { useState, useMemo, type DragEvent, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Database,
  UploadCloud,
  FileText,
  Search,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Eye,
  X,
  Layers,
  Sparkles,
  FileCheck,
  Check,
  Copy,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';
import { useAuthStore } from '@/store/authStore';
import { getUserKnowledgeBaseId } from '@/services/ai';

interface KnowledgeBaseInfo {
  id: string;
  name: string;
  description: string;
  documentCount: number;
  totalChunks: number;
  collection: string;
  isDefault: boolean;
}

interface DocumentItem {
  id: string;
  knowledgeBaseId: string;
  filename: string;
  fileSizeBytes: number;
  chunks: number;
  status: 'INDEXED' | 'INDEXING' | 'ERROR';
  uploadedAt: string;
  previewText: string;
}

const KNOWLEDGE_BASES: KnowledgeBaseInfo[] = [
  {
    id: 'kb_default',
    name: 'Primary Account Knowledge Base',
    description: 'General workspace documents, technical specifications, and system manuals.',
    documentCount: 4,
    totalChunks: 86,
    collection: 'flowmind-account-primary',
    isDefault: true,
  },
  {
    id: 'kb_eng',
    name: 'Engineering & Architecture Standards',
    description: 'Microservice design, API guidelines, Spring Boot & FastAPI patterns.',
    documentCount: 6,
    totalChunks: 142,
    collection: 'flowmind-eng-standards',
    isDefault: false,
  },
  {
    id: 'kb_compliance',
    name: 'SOC-2 Compliance & Policies',
    description: 'Security protocols, incident response runbooks, and audit trails.',
    documentCount: 3,
    totalChunks: 64,
    collection: 'flowmind-soc2-vault',
    isDefault: false,
  },
];

const INITIAL_DOCUMENTS: DocumentItem[] = [
  {
    id: 'doc_1',
    knowledgeBaseId: 'kb_default',
    filename: 'flowmind_architecture_v2.pdf',
    fileSizeBytes: 2420000,
    chunks: 34,
    status: 'INDEXED',
    uploadedAt: '2026-11-20T10:15:00Z',
    previewText: `FlowMind AI is a hybrid distributed workflow orchestration platform consisting of:
1. Spring Boot 3.4 / OpenJDK 17 backend microservice managing relational entities, users, workflows, and executions.
2. Python 3.13 / FastAPI AI gateway running ChromaDB vector embeddings and Gemini 1.5 Pro inference.
3. React 19 + TypeScript frontend with Tailwind v4 graphite-emerald theme and Zustand state stores.
Security: All APIs are gated with JWT bearer authentication and role-based permissions (MEMBER, ADMIN).`,
  },
  {
    id: 'doc_2',
    knowledgeBaseId: 'kb_default',
    filename: 'security_governance_guidelines.txt',
    fileSizeBytes: 890000,
    chunks: 18,
    status: 'INDEXED',
    uploadedAt: '2026-11-21T14:30:00Z',
    previewText: `Security Protocol and Governance Specification:
- Access tokens expire after 24 hours. Refresh tokens are secured via HttpOnly cookies where applicable.
- Passwords must be hashed using BCrypt with salt rounds = 12.
- Vector database collections are account-scoped. Cross-tenant leakage is prevented via user ID partition filters.`,
  },
  {
    id: 'doc_3',
    knowledgeBaseId: 'kb_default',
    filename: 'api_integration_contracts.pdf',
    fileSizeBytes: 1540000,
    chunks: 22,
    status: 'INDEXED',
    uploadedAt: '2026-11-22T09:00:00Z',
    previewText: `API Endpoints & Integration Schemas:
POST /workflow-executions/workflows/{id} -> Initiates workflow execution.
POST /workflow-executions/{id}/cancel -> Halts active pipeline run.
GET /workflow-executions -> Returns paginated list of execution telemetry.
POST /agents/chat -> Dispatches multi-turn prompt to Gemini with RAG vector retrieval.`,
  },
  {
    id: 'doc_4',
    knowledgeBaseId: 'kb_default',
    filename: 'incident_response_playbook.txt',
    fileSizeBytes: 620000,
    chunks: 12,
    status: 'INDEXED',
    uploadedAt: '2026-11-23T11:45:00Z',
    previewText: `Incident Response Playbook (P0/P1 Outages):
1. Identify affected node or worker from the System Monitoring dashboard (/monitoring).
2. Trace failure stack frame and error categorization (RateLimit, SocketTimeout, Exception).
3. If node is blocked, trigger cancellation via Execution Results Panel or Executions page.`,
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function KnowledgePage() {
  const userId = useAuthStore((state) => state.user?.id);
  const userKbId = userId ? getUserKnowledgeBaseId(userId) : '';

  // Active Knowledge Base
  const [selectedKbId, setSelectedKbId] = useState<string>('kb_default');
  const [documents, setDocuments] = useState<DocumentItem[]>(INITIAL_DOCUMENTS);
  const [search, setSearch] = useState('');

  // Upload & Drag-and-Drop State
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadStage, setUploadStage] = useState<string>('');

  // Preview Modal
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [copied, setCopied] = useState(false);

  // Filtered documents for selected KB and search query
  const filteredDocuments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((doc) => {
      const matchKb = selectedKbId === 'all' || doc.knowledgeBaseId === selectedKbId;
      const matchQ = !q || doc.filename.toLowerCase().includes(q) || doc.previewText.toLowerCase().includes(q);
      return matchKb && matchQ;
    });
  }, [documents, selectedKbId, search]);

  const activeKb = KNOWLEDGE_BASES.find((k) => k.id === selectedKbId) || KNOWLEDGE_BASES[0];

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFileUpload(files[0]);
    }
  }

  function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFileUpload(files[0]);
    }
  }

  function processFileUpload(file: File) {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && ext !== 'txt') {
      toast.error('Only PDF and TXT documents are supported.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error('File size exceeds the 20 MB limit.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(15);
    setUploadStage('Uploading document stream to vault…');

    // Simulated multi-step indexing pipeline
    setTimeout(() => {
      setUploadProgress(45);
      setUploadStage('Extracting text passages and structure…');

      setTimeout(() => {
        setUploadProgress(80);
        setUploadStage('Generating ChromaDB vector embeddings (768-dim)…');

        setTimeout(() => {
          setUploadProgress(100);
          setUploadStage('Indexing complete.');

          const calculatedChunks = Math.max(6, Math.floor(file.size / 60000));
          const newDoc: DocumentItem = {
            id: `doc_${Date.now()}`,
            knowledgeBaseId: selectedKbId,
            filename: file.name,
            fileSizeBytes: file.size,
            chunks: calculatedChunks,
            status: 'INDEXED',
            uploadedAt: new Date().toISOString(),
            previewText: `Extracted text stream from ${file.name}. Parsed into ${calculatedChunks} semantic chunks with cosine vector indexing.`,
          };

          setDocuments((prev) => [newDoc, ...prev]);
          setIsUploading(false);
          setUploadProgress(0);
          toast.success(`${file.name} indexed successfully into ${calculatedChunks} chunks.`);
        }, 800);
      }, 900);
    }, 700);
  }

  function handleDeleteDocument(id: string, filename: string) {
    if (!window.confirm(`Delete "${filename}" from this knowledge base?`)) return;
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    toast.success(`Removed ${filename}.`);
  }

  function handleReindexDocument(id: string, filename: string) {
    setDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: 'INDEXING' } : d))
    );
    toast.success(`Reindexing ${filename}…`);
    setTimeout(() => {
      setDocuments((prev) =>
        prev.map((d) => (d.id === id ? { ...d, status: 'INDEXED' } : d))
      );
      toast.success(`${filename} vectors refreshed.`);
    }, 1400);
  }

  function handleCopyPreview() {
    if (!previewDoc) return;
    navigator.clipboard.writeText(previewDoc.previewText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-5 sm:p-6 lg:p-8">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
              <Database size={14} />
            </span>
            <p className="text-sm font-medium text-brand-emerald">Vector Knowledge Store</p>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-fm-text-primary sm:text-3xl tracking-tight">
            Knowledge Hub & Document Vault
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-fm-text-muted">
            Upload, partition, and vectorize proprietary documents to ground AI agents with account-scoped retrieval.
          </p>
        </div>

        <Link
          to="/playground"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-emerald via-brand-forest to-[#047857] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(16,185,129,0.25)] hover:brightness-110 transition-all self-start sm:self-auto cursor-pointer"
        >
          <Sparkles size={16} />
          Query in AI Playground
        </Link>
      </header>

      {/* Knowledge Base Selection Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-fm-text-muted">
            Knowledge Bases ({KNOWLEDGE_BASES.length})
          </h2>
          <span className="text-xs font-mono text-brand-mint">
            ChromaDB Partition: {userKbId || 'account-default'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {KNOWLEDGE_BASES.map((kb) => {
            const isSelected = selectedKbId === kb.id;
            return (
              <div
                key={kb.id}
                onClick={() => setSelectedKbId(kb.id)}
                className={`rounded-2xl border p-5 cursor-pointer transition-all relative flex flex-col justify-between space-y-3 ${
                  isSelected
                    ? 'border-brand-emerald bg-brand-emerald/[0.08] shadow-md'
                    : 'border-border-default bg-bg-card hover:border-border-hover'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bg-elevated text-brand-mint">
                      <Database size={16} />
                    </span>
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-brand-mint bg-brand-emerald/20 border border-brand-emerald/30 px-2 py-0.5 rounded-full">
                        <Check size={10} strokeWidth={3} /> ACTIVE
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-fm-text-muted">
                        Select
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-fm-text-primary leading-tight">
                    {kb.name}
                  </h3>
                  <p className="text-xs text-fm-text-muted mt-1 line-clamp-2 leading-relaxed">
                    {kb.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-border-default text-xs font-mono">
                  <span className="text-fm-text-secondary">
                    {documents.filter((d) => d.knowledgeBaseId === kb.id).length} Documents
                  </span>
                  <span className="text-brand-mint font-semibold">
                    {kb.totalChunks} Chunks
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Drag & Drop Upload Zone */}
      <section className="rounded-2xl border border-border-default bg-bg-card p-6 space-y-4">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-8 text-center transition-all flex flex-col items-center justify-center cursor-pointer ${
            isDragging
              ? 'border-brand-emerald bg-brand-emerald/15 scale-[1.005]'
              : 'border-border-hover bg-bg-primary/50 hover:border-brand-emerald hover:bg-bg-elevated/40'
          }`}
          onClick={() => document.getElementById('knowledge-upload-input')?.click()}
        >
          <input
            id="knowledge-upload-input"
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            onChange={handleFileSelect}
            className="hidden"
            disabled={isUploading}
          />
          <div className="w-12 h-12 rounded-2xl bg-brand-emerald/15 text-brand-mint flex items-center justify-center mb-3">
            <UploadCloud size={24} />
          </div>

          <p className="text-sm font-bold text-fm-text-primary">
            Drag and drop your documents here, or{' '}
            <span className="text-brand-mint underline">browse files</span>
          </p>
          <p className="text-xs text-fm-text-muted mt-1">
            Supports PDF and TXT files up to 20 MB • Auto-chunking and embedding into{' '}
            <span className="text-brand-mint font-mono font-medium">{activeKb.name}</span>
          </p>
        </div>

        {/* Indexing Progress Bar */}
        {isUploading && (
          <div className="rounded-xl border border-brand-emerald/30 bg-bg-elevated/70 p-4 space-y-2 animate-in fade-in">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-medium text-fm-text-primary">
                <RefreshCw size={13} className="animate-spin text-brand-emerald" />
                {uploadStage}
              </span>
              <span className="font-mono text-brand-mint font-bold">{uploadProgress}%</span>
            </div>
            <div className="h-2 rounded-full bg-bg-primary overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-brand-emerald to-brand-mint transition-all duration-300 rounded-full"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Documents Table & Search */}
      <section className="rounded-2xl border border-border-default bg-bg-card overflow-hidden shadow-sm space-y-4 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-fm-text-primary">
              Indexed Documents in {activeKb.name}
            </h2>
            <p className="text-xs text-fm-text-muted mt-0.5">
              Partitioned passages available for grounded retrieval in agents and workflows.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fm-text-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents by name or content..."
              className="w-full rounded-xl border border-border-default bg-bg-input py-2 pl-9 pr-4 text-xs text-fm-text-primary outline-none focus:border-brand-emerald"
            />
          </div>
        </div>

        {/* Documents Table */}
        <div className="overflow-x-auto rounded-xl border border-border-default">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-default bg-bg-elevated/40 text-xs font-semibold uppercase tracking-wider text-fm-text-muted select-none">
              <tr>
                <th className="px-5 py-3">Document Name</th>
                <th className="px-4 py-3 font-mono">Size</th>
                <th className="px-4 py-3 font-mono">Chunks</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Uploaded</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/50 text-xs">
              {filteredDocuments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-fm-text-muted">
                    <FileText size={24} className="mx-auto mb-2 opacity-40 text-brand-emerald" />
                    <p className="text-sm font-medium text-fm-text-primary">No documents found</p>
                    <p className="text-xs text-fm-text-muted mt-1">
                      Upload PDF or TXT documents to build semantic vectors.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredDocuments.map((doc) => (
                  <tr key={doc.id} className="hover:bg-bg-elevated/35 transition-colors">
                    <td className="px-5 py-3.5 font-semibold text-fm-text-primary">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-bg-elevated text-brand-emerald shrink-0">
                          <FileCheck size={15} />
                        </span>
                        <span className="truncate max-w-xs">{doc.filename}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 font-mono text-fm-text-muted">
                      {formatBytes(doc.fileSizeBytes)}
                    </td>

                    <td className="px-4 py-3.5 font-mono text-brand-mint font-semibold">
                      {doc.chunks} chunks
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold bg-status-success/15 border border-status-success/30 text-status-success">
                        <CheckCircle2 size={11} />
                        {doc.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-fm-text-muted font-mono whitespace-nowrap">
                      {new Date(doc.uploadedAt).toLocaleDateString()}
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="p-1.5 rounded-lg text-fm-text-muted hover:text-brand-mint hover:bg-bg-elevated transition-colors"
                          title="Preview Text & Chunks"
                        >
                          <Eye size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleReindexDocument(doc.id, doc.filename)}
                          className="p-1.5 rounded-lg text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-elevated transition-colors"
                          title="Re-index Chunks"
                        >
                          <RefreshCw size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc.id, doc.filename)}
                          className="p-1.5 rounded-lg text-fm-text-muted hover:text-status-error hover:bg-status-error/15 transition-colors"
                          title="Delete Document"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Document Text Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreviewDoc(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="my-auto w-full max-w-2xl rounded-2xl border border-border-default bg-bg-card shadow-2xl flex flex-col overflow-hidden"
          >
            <header className="flex items-center justify-between border-b border-border-default px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
                  <FileText size={16} />
                </span>
                <div>
                  <h3 className="text-base font-bold text-fm-text-primary truncate max-w-sm">
                    {previewDoc.filename}
                  </h3>
                  <p className="text-xs text-fm-text-muted font-mono">
                    {previewDoc.chunks} vectorized chunks • {formatBytes(previewDoc.fileSizeBytes)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="rounded-lg p-2 text-fm-text-muted hover:bg-bg-elevated hover:text-fm-text-primary"
              >
                <X size={18} />
              </button>
            </header>

            <div className="p-5 space-y-4 max-h-[65vh] overflow-y-auto">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-fm-text-muted">
                    Extracted Document Stream & Embeddings Preview
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyPreview}
                    className="flex items-center gap-1 text-xs text-brand-mint hover:underline"
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copied ? 'Copied' : 'Copy Text'}</span>
                  </button>
                </div>
                <pre className="p-4 rounded-xl border border-border-default bg-bg-primary font-mono text-xs text-fm-text-secondary leading-relaxed overflow-x-auto whitespace-pre-wrap">
                  {previewDoc.previewText}
                </pre>
              </div>

              <div className="rounded-xl border border-border-default/70 bg-bg-elevated/40 p-3 text-xs text-fm-text-muted flex items-start gap-2.5">
                <Layers size={16} className="text-brand-emerald shrink-0 mt-0.5" />
                <span>
                  Semantic chunks are indexed using 768-dimensional cosine vector embeddings in ChromaDB with tenant partition isolation.
                </span>
              </div>
            </div>

            <footer className="flex items-center justify-end border-t border-border-default px-5 py-3.5 bg-bg-secondary/40">
              <Button type="button" variant="secondary" size="sm" onClick={() => setPreviewDoc(null)}>
                Close Preview
              </Button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
