import { useState, useMemo, useEffect, useCallback, useRef, type DragEvent, type ChangeEvent } from 'react';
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
  Sparkles,
  FileCheck,
  Check,
  Copy,
  AlertCircle,
  Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';
import { useAuthStore } from '@/store/authStore';
import { getUserKnowledgeBaseId } from '@/services/ai';
import {
  fetchKnowledgeBases,
  createKnowledgeBase,
  fetchBaseDocuments,
  deleteBaseDocument,
  reindexBaseDocument,
  uploadDocument,
  getKnowledgeErrorMessage,
  type KnowledgeBaseModel,
  type KnowledgeDocumentModel,
} from '@/services/knowledgeService';
import '@/styles/knowledge.css';

const documentStatusStyles: Record<KnowledgeDocumentModel['status'], string> = {
  indexed: 'border-status-success/30 bg-status-success/15 text-status-success',
  indexing: 'border-brand-emerald/30 bg-brand-emerald/15 text-brand-mint',
  deleted: 'border-border-default bg-bg-elevated text-fm-text-muted',
  error: 'border-status-error/30 bg-status-error/15 text-status-error',
};

const documentStatusLabels: Record<KnowledgeDocumentModel['status'], string> = {
  indexed: 'Indexed',
  indexing: 'Indexing…',
  deleted: 'Deleted',
  error: 'Error',
};

function getDocumentFileType(filename: string): string {
  const extension = filename.split('.').pop();
  return extension && extension !== filename ? extension.toUpperCase() : 'File';
}

export default function KnowledgePage() {
  const userId = useAuthStore((state) => state.user?.id);
  const defaultExternalId = useMemo(
    () => (userId ? getUserKnowledgeBaseId(userId) : 'flowmind-default'),
    [userId],
  );

  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBaseModel[]>([]);
  const [selectedBaseId, setSelectedBaseId] = useState<string>('');
  const [documents, setDocuments] = useState<KnowledgeDocumentModel[]>([]);
  const documentRequestId = useRef(0);

  // Loading & Error States
  const [isLoadingBases, setIsLoadingBases] = useState(true);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [pageError, setPageError] = useState('');

  // Search & Filter
  const [search, setSearch] = useState('');

  // Drag-and-drop & Upload states
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Preview Modal
  const [previewDoc, setPreviewDoc] = useState<KnowledgeDocumentModel | null>(null);
  const [copied, setCopied] = useState(false);

  // Create KB Modal State
  const [createKbModalOpen, setCreateKbModalOpen] = useState(false);
  const [newKbName, setNewKbName] = useState('');
  const [isCreatingKb, setIsCreatingKb] = useState(false);

  // Active knowledge base
  const activeBase = useMemo(
    () => knowledgeBases.find((b) => b.id === selectedBaseId) ?? knowledgeBases[0] ?? null,
    [knowledgeBases, selectedBaseId],
  );

  // 1. Load Knowledge Bases from Spring Boot
  const loadKnowledgeBases = useCallback(async () => {
    setIsLoadingBases(true);
    setPageError('');
    try {
      let bases = await fetchKnowledgeBases();
      // If user has 0 bases, automatically bootstrap the primary default knowledge base
      if (bases.length === 0 && userId) {
        try {
          const defaultBase = await createKnowledgeBase({
            name: 'Primary Account Knowledge Base',
            externalId: defaultExternalId,
          });
          bases = [defaultBase];
        } catch {
          // If creation fails (e.g. concurrent), re-fetch
          bases = await fetchKnowledgeBases();
        }
      }
      setKnowledgeBases(bases);
      if (bases.length > 0) {
        setSelectedBaseId((curr) =>
          curr && bases.some((b) => b.id === curr) ? curr : bases[0].id,
        );
      }
    } catch (err) {
      setPageError(getKnowledgeErrorMessage(err, 'Failed to load knowledge bases from server.'));
    } finally {
      setIsLoadingBases(false);
    }
  }, [userId, defaultExternalId]);

  useEffect(() => {
    void loadKnowledgeBases();
  }, [loadKnowledgeBases]);

  // 2. Load Documents for the Selected Knowledge Base
  const loadDocuments = useCallback(async (baseId: string) => {
    if (!baseId) return;
    const requestId = ++documentRequestId.current;
    setIsLoadingDocs(true);
    try {
      const docs = await fetchBaseDocuments(baseId);
      if (requestId === documentRequestId.current) setDocuments(docs);
    } catch (err) {
      if (requestId === documentRequestId.current) {
        toast.error(getKnowledgeErrorMessage(err, 'Could not load documents for this knowledge base.'));
      }
    } finally {
      if (requestId === documentRequestId.current) setIsLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    if (activeBase?.id) {
      void loadDocuments(activeBase.id);
    } else {
      documentRequestId.current += 1;
      setDocuments([]);
      setIsLoadingDocs(false);
    }
  }, [activeBase?.id, loadDocuments]);

  // Filtered documents by search
  const filteredDocuments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter(
      (doc) =>
        doc.filename.toLowerCase().includes(q) ||
        doc.externalId.toLowerCase().includes(q),
    );
  }, [documents, search]);

  // Handle Drag Events
  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      void processUpload(file);
    }
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      void processUpload(file);
      e.target.value = '';
    }
  }

  // Upload document to FastAPI using activeBase.externalId
  async function processUpload(file: File) {
    if (!activeBase) {
      toast.error('Please select or create a knowledge base first.');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && ext !== 'txt') {
      toast.error('Only .pdf and .txt documents are supported for semantic indexing.');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      toast.error('File size exceeds maximum 20 MB limit.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(10);

    try {
      const result = await uploadDocument(activeBase.externalId, file, (progress) => {
        setUploadProgress(progress);
      });
      setUploadProgress(100);
      toast.success(`${result.filename} indexed successfully into ${result.chunks} chunks.`);
      await loadDocuments(activeBase.id);
    } catch (err) {
      toast.error(getKnowledgeErrorMessage(err, `Failed to upload and index ${file.name}.`));
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  }

  // Delete Document
  async function handleDeleteDocument(documentId: string, filename: string) {
    if (!activeBase) return;
    if (!window.confirm(`Delete "${filename}" from this knowledge base? All vector embeddings will be pruned.`)) return;

    try {
      await deleteBaseDocument(activeBase.id, documentId);
      toast.success(`Removed ${filename}.`);
      await loadDocuments(activeBase.id);
    } catch (err) {
      toast.error(getKnowledgeErrorMessage(err, `Could not delete ${filename}.`));
    }
  }

  // Reindex Document
  async function handleReindexDocument(documentId: string, filename: string) {
    if (!activeBase) return;

    try {
      toast.success(`Reindexing ${filename}…`);
      await reindexBaseDocument(activeBase.id, documentId);
      toast.success(`${filename} vectors refreshed successfully.`);
      await loadDocuments(activeBase.id);
    } catch (err) {
      toast.error(getKnowledgeErrorMessage(err, `Could not reindex ${filename}.`));
    }
  }

  // Create Knowledge Base
  async function handleCreateBase(e: React.FormEvent) {
    e.preventDefault();
    if (!newKbName.trim()) {
      toast.error('Knowledge base name is required.');
      return;
    }

    setIsCreatingKb(true);
    try {
      const newBase = await createKnowledgeBase({
        name: newKbName.trim(),
      });
      toast.success(`Created knowledge base "${newBase.name}".`);
      setNewKbName('');
      setCreateKbModalOpen(false);
      await loadKnowledgeBases();
      setSelectedBaseId(newBase.id);
    } catch (err) {
      toast.error(getKnowledgeErrorMessage(err, 'Failed to create knowledge base.'));
    } finally {
      setIsCreatingKb(false);
    }
  }

  function handleCopyPreview() {
    if (!previewDoc) return;
    navigator.clipboard.writeText(previewDoc.filename);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="fm-knowledge-page mx-auto w-full max-w-[1500px] space-y-6 p-4 sm:p-6 xl:p-8">
      {/* Header */}
      <header className="fm-knowledge-header flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="fm-knowledge-header-icon flex h-6 w-6 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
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

        <div className="fm-knowledge-header-actions flex items-center gap-2.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setCreateKbModalOpen(true)}
          >
            <Plus size={14} />
            New Knowledge Base
          </Button>

          <Link
            to="/playground"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-emerald via-brand-forest to-brand-cobalt px-4 py-2 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(124,58,237,0.25)] hover:brightness-110 transition-all cursor-pointer"
          >
            <Sparkles size={15} />
            Query in AI Playground
          </Link>
        </div>
      </header>

      {/* Global Error Banner */}
      {pageError && (
        <div
          role="alert"
          className="fm-knowledge-error flex items-center justify-between rounded-xl border border-status-error/30 bg-status-error/10 p-4 text-xs text-status-error"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{pageError}</span>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void loadKnowledgeBases()}
          >
            <RefreshCw size={13} />
            Retry
          </Button>
        </div>
      )}

      {/* Knowledge Base Selection Cards */}
      <section className="fm-knowledge-bases space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-fm-text-muted">
            Knowledge Bases ({knowledgeBases.length})
          </h2>
          {activeBase && (
            <span className="text-xs font-mono text-brand-mint">
              Target Collection: {activeBase.externalId}
            </span>
          )}
        </div>

        {isLoadingBases ? (
          <div className="fm-knowledge-base-grid grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="fm-knowledge-base-skeleton h-32 rounded-2xl border border-border-default bg-bg-card p-5 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="fm-knowledge-base-grid grid grid-cols-1 md:grid-cols-3 gap-4">
            {knowledgeBases.map((kb) => {
              const isSelected = activeBase?.id === kb.id;
              return (
                <div
                  key={kb.id}
                  onClick={() => setSelectedBaseId(kb.id)}
                  className={`fm-knowledge-base-card rounded-2xl border p-5 cursor-pointer transition-all relative flex flex-col justify-between space-y-3 ${isSelected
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
                        <span className="text-[10px] font-mono text-fm-text-muted">Select</span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-fm-text-primary leading-tight">
                      {kb.name}
                    </h3>
                    <p className="mt-1 text-[11px] font-mono text-fm-text-muted truncate">
                      {kb.externalId}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-border-default/60 flex items-center justify-between text-[11px] text-fm-text-muted">
                    <span className="flex items-center gap-1">
                      <FileCheck size={12} className="text-brand-emerald" />
                      Collection linked
                    </span>
                    <span className="text-[10px] font-mono">
                      {new Date(kb.updatedAt || kb.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Drag-and-Drop Ingestion Area */}
      <section className="fm-knowledge-upload-section space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-fm-text-muted">
          Document Ingestion ({activeBase?.name || 'Knowledge Base'})
        </h2>

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`fm-knowledge-dropzone relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all ${isDragging
            ? 'border-brand-emerald bg-brand-emerald/10 scale-[0.99]'
            : 'border-border-default bg-bg-card hover:border-brand-emerald/50'
            }`}
        >
          <input
            type="file"
            id="file-upload-input"
            accept=".pdf,.txt,application/pdf,text/plain"
            onChange={handleFileInputChange}
            className="sr-only"
            disabled={isUploading || !activeBase}
          />

          <span className="fm-knowledge-upload-icon flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-emerald/15 text-brand-mint mb-3">
            <UploadCloud size={24} className={isUploading ? 'animate-bounce' : ''} />
          </span>

          <h3 className="text-base font-semibold text-fm-text-primary">
            {isUploading ? 'Extracting & Indexing Vectors…' : 'Drag & drop your files here'}
          </h3>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-fm-text-muted">
            Upload text specifications, policy manuals, or architecture guides (PDF or TXT, up to 20 MB).
          </p>

          <label
            htmlFor="file-upload-input"
            className={`mt-4 inline-flex items-center gap-2 rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 px-4 py-2 text-xs font-semibold text-brand-mint hover:bg-brand-emerald/20 transition-all cursor-pointer ${isUploading || !activeBase ? 'pointer-events-none opacity-50' : ''
              }`}
          >
            <UploadCloud size={14} />
            Browse from Computer
          </label>

          {isUploading && (
            <div className="mt-5 w-full max-w-md space-y-1.5">
              <div className="flex justify-between text-[11px] font-mono text-fm-text-muted">
                <span>Semantic Chunk Embeddings</span>
                <span className="text-brand-mint font-semibold">{uploadProgress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-elevated">
                <div
                  className="h-full bg-gradient-to-r from-brand-emerald to-brand-mint transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Indexed Documents Table */}
      <section className="fm-documents-section space-y-4">
        <div className="fm-documents-toolbar flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText size={16} className="text-brand-emerald" />
            <h2 className="text-base font-bold text-fm-text-primary">
              Indexed Documents ({documents.length})
            </h2>
            <button
              type="button"
              onClick={() => activeBase?.id && void loadDocuments(activeBase.id)}
              disabled={isLoadingDocs || !activeBase}
              className="p-1 rounded-lg text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-elevated transition-colors"
              title="Refresh Documents"
            >
              <RefreshCw size={13} className={isLoadingDocs ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fm-text-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search indexed files..."
              className="w-full rounded-xl border border-border-default bg-bg-input py-2 pl-9 pr-3 text-xs text-fm-text-primary outline-none placeholder:text-fm-text-muted focus:border-brand-emerald"
            />
          </div>
        </div>

        <div className="fm-documents-table-panel rounded-2xl border border-border-default bg-bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="fm-documents-table w-full text-left text-sm">
              <thead className="border-b border-border-default bg-bg-secondary/60 text-xs font-semibold uppercase tracking-wider text-fm-text-muted">
                <tr>
                  <th scope="col" className="px-5 py-3.5">
                    Document
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Type
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    External ID
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Indexed Chunks
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Uploaded
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Updated
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-default/60">
                {isLoadingDocs ? (
                  Array.from({ length: 3 }).map((_, idx) => (
                    <tr key={`skel_${idx}`} className="fm-document-skeleton-row animate-pulse">
                      <td className="px-5 py-4">
                        <div className="h-4 w-40 bg-bg-elevated rounded" />
                      </td>
                      <td className="px-4 py-4">
                        <div className="h-5 w-12 bg-bg-elevated rounded-md" />
                      </td>
                      <td className="px-4 py-4">
                        <div className="h-4 w-28 bg-bg-elevated rounded" />
                      </td>
                      <td className="px-4 py-4">
                        <div className="h-4 w-16 bg-bg-elevated rounded" />
                      </td>
                      <td className="px-4 py-4">
                        <div className="h-5 w-20 bg-bg-elevated rounded-full" />
                      </td>
                      <td className="px-4 py-4">
                        <div className="h-4 w-24 bg-bg-elevated rounded" />
                      </td>
                      <td className="px-4 py-4">
                        <div className="h-4 w-24 bg-bg-elevated rounded" />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="h-6 w-20 bg-bg-elevated rounded ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : filteredDocuments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="fm-documents-empty py-14 text-center">
                      <FileText size={28} className="mx-auto mb-2 opacity-40 text-brand-emerald" />
                      <p className="text-sm font-medium text-fm-text-primary">No documents found</p>
                      <p className="text-xs text-fm-text-muted mt-1">
                        {search
                          ? 'No files matched your search query.'
                          : 'Drop a PDF or TXT above to index your first document into this knowledge base.'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredDocuments.map((doc) => {
                    const isIndexed = doc.status === 'indexed';
                    const isIndexing = doc.status === 'indexing';

                    return (
                      <tr
                        key={doc.id}
                        className="fm-document-row hover:bg-bg-elevated/35 transition-colors cursor-pointer"
                        onClick={() => setPreviewDoc(doc)}
                      >
                        <td className="fm-document-name-cell px-5 py-3.5 font-semibold text-fm-text-primary">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-emerald/10 text-brand-mint shrink-0">
                              <FileText size={15} />
                            </span>
                            <span className="truncate max-w-xs">{doc.filename}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="fm-document-type inline-flex rounded-md border border-brand-emerald/20 bg-brand-emerald/10 px-2 py-1 text-[10px] font-semibold tracking-wide text-brand-mint">
                            {getDocumentFileType(doc.filename)}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-xs font-mono text-fm-text-muted">
                          {doc.externalId}
                        </td>

                        <td className="px-4 py-3.5 text-xs font-mono text-brand-mint">
                          {doc.chunks} chunks
                        </td>

                        <td className="px-4 py-3.5">
                          <span className={`fm-document-status inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${documentStatusStyles[doc.status]} ${isIndexing ? 'animate-pulse' : ''}`}>
                            {isIndexed ? (
                              <CheckCircle2 size={11} />
                            ) : isIndexing ? (
                              <RefreshCw size={11} className="animate-spin" />
                            ) : doc.status === 'deleted' ? (
                              <X size={11} />
                            ) : (
                              <AlertCircle size={11} />
                            )}
                            {documentStatusLabels[doc.status]}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-xs text-fm-text-muted font-mono whitespace-nowrap">
                          {new Date(doc.createdAt).toLocaleDateString()}
                        </td>

                        <td className="px-4 py-3.5 text-xs text-fm-text-muted font-mono whitespace-nowrap">
                          {new Date(doc.updatedAt || doc.createdAt).toLocaleDateString()}
                        </td>

                        <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setPreviewDoc(doc)}
                              className="p-1.5 rounded-lg text-fm-text-muted hover:text-brand-mint hover:bg-bg-elevated transition-colors"
                              title="Preview Details"
                            >
                              <Eye size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleReindexDocument(doc.id, doc.filename)}
                              className="p-1.5 rounded-lg text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-elevated transition-colors"
                              title="Re-index Document"
                            >
                              <RefreshCw size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleDeleteDocument(doc.id, doc.filename)}
                              className="p-1.5 rounded-lg text-fm-text-muted hover:text-status-error hover:bg-status-error/15 transition-colors"
                              title="Delete Document"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Document Preview Modal */}
      {previewDoc && (
        <div
          className="fm-document-preview-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreviewDoc(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="fm-knowledge-dialog w-full max-w-xl overflow-hidden rounded-2xl border border-border-default bg-bg-card shadow-2xl flex flex-col max-h-[85vh]"
          >
            <header className="flex items-center justify-between border-b border-border-default bg-bg-card px-5 py-4 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0 pr-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint shrink-0">
                  <FileText size={16} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-fm-text-primary truncate">
                    {previewDoc.filename}
                  </h3>
                  <p className="text-[11px] font-mono text-fm-text-muted">
                    External ID: {previewDoc.externalId}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="rounded-lg p-1.5 text-fm-text-muted hover:text-fm-text-primary hover:bg-bg-elevated transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </header>

            <div className="fm-document-preview-summary flex items-center justify-between gap-4 px-5 py-3 bg-bg-secondary/60 border-b border-border-default text-xs shrink-0 font-mono text-fm-text-muted">
              <div>
                <span>Chunks:</span>{' '}
                <span className="text-brand-mint font-semibold">{previewDoc.chunks}</span>
              </div>
              <div>
                <span>Status:</span>{' '}
                <span className={`font-semibold ${documentStatusStyles[previewDoc.status]}`}>
                  {documentStatusLabels[previewDoc.status]}
                </span>
              </div>
              <div>
                <span>Uploaded:</span>{' '}
                <span className="text-fm-text-primary">
                  {new Date(previewDoc.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div>
                <span>Updated:</span>{' '}
                <span className="text-fm-text-primary">
                  {new Date(previewDoc.updatedAt || previewDoc.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="p-5 flex-1 overflow-y-auto space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-fm-text-secondary">
                  Document Metadata & Verification
                </span>
                <button
                  type="button"
                  onClick={handleCopyPreview}
                  className="flex items-center gap-1 text-[11px] text-fm-text-muted hover:text-brand-mint"
                >
                  {copied ? <Check size={12} className="text-brand-mint" /> : <Copy size={12} />}
                  <span>{copied ? 'Copied' : 'Copy Name'}</span>
                </button>
              </div>

              <div className="rounded-xl border border-border-default bg-bg-primary/80 p-4 font-mono text-xs text-fm-text-secondary leading-relaxed">
                <p className="mb-2 text-brand-mint"># Document Record Verified</p>
                <p>Filename: {previewDoc.filename}</p>
                <p>File type: {getDocumentFileType(previewDoc.filename)}</p>
                <p>Database ID: {previewDoc.id}</p>
                <p>Chroma Collection: {activeBase?.externalId}</p>
                <p>Chunk Partition Count: {previewDoc.chunks}</p>
                <p>Status: {documentStatusLabels[previewDoc.status]}</p>
                <p>Uploaded: {new Date(previewDoc.createdAt).toLocaleDateString()}</p>
              </div>
            </div>

            <footer className="border-t border-border-default px-5 py-3.5 bg-bg-card flex justify-end gap-2 shrink-0">
              <Button type="button" variant="secondary" size="sm" onClick={() => setPreviewDoc(null)}>
                Close
              </Button>
            </footer>
          </div>
        </div>
      )}

      {/* Create Knowledge Base Modal */}
      {createKbModalOpen && (
        <div
          className="fm-knowledge-create-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !isCreatingKb) setCreateKbModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="fm-knowledge-dialog w-full max-w-md overflow-hidden rounded-2xl border border-border-default bg-bg-card shadow-2xl"
          >
            <form onSubmit={handleCreateBase}>
              <div className="flex items-center justify-between border-b border-border-default px-5 py-4">
                <div className="flex items-center gap-2">
                  <Database size={16} className="text-brand-emerald" />
                  <h3 className="text-sm font-bold text-fm-text-primary">
                    Create Knowledge Base
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateKbModalOpen(false)}
                  disabled={isCreatingKb}
                  className="rounded-lg p-1 text-fm-text-muted hover:text-fm-text-primary"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-fm-text-secondary mb-1.5">
                    Knowledge Base Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newKbName}
                    onChange={(e) => setNewKbName(e.target.value)}
                    placeholder="e.g. SOC-2 Compliance Vault"
                    maxLength={120}
                    className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2 text-xs text-fm-text-primary outline-none focus:border-brand-emerald"
                  />
                </div>

              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border-default px-5 py-3.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setCreateKbModalOpen(false)}
                  disabled={isCreatingKb}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" isLoading={isCreatingKb} disabled={isCreatingKb}>
                  <Check size={14} />
                  {isCreatingKb ? 'Creating…' : 'Create Knowledge Base'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
