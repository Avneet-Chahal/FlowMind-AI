import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';
import {
  fetchKnowledgeDocuments,
  getAIErrorMessage,
  MAX_KNOWLEDGE_UPLOAD_BYTES,
  uploadKnowledgeDocument,
  type KnowledgeDocument,
} from '@/services/ai';

interface KnowledgeBasePanelProps {
  knowledgeBaseId: string;
  compact?: boolean;
}

function formatFileSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function KnowledgeBasePanel({
  knowledgeBaseId,
  compact = false,
}: KnowledgeBasePanelProps) {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [loadError, setLoadError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadDocuments = useCallback(async () => {
    if (!knowledgeBaseId) return;
    setIsLoading(true);
    try {
      setDocuments(await fetchKnowledgeDocuments(knowledgeBaseId));
      setLoadError('');
    } catch (error) {
      setLoadError(getAIErrorMessage(error, 'Could not load indexed documents.'));
    } finally {
      setIsLoading(false);
    }
  }, [knowledgeBaseId]);

  useEffect(() => {
    if (!knowledgeBaseId) return;
    let active = true;
    fetchKnowledgeDocuments(knowledgeBaseId)
      .then((loadedDocuments) => {
        if (active) {
          setDocuments(loadedDocuments);
          setLoadError('');
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(getAIErrorMessage(error, 'Could not load indexed documents.'));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [knowledgeBaseId]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0] ?? null;
    setUploadError('');
    setSuccessMessage('');
    if (!selectedFile) {
      setFile(null);
      return;
    }

    const extension = selectedFile.name.split('.').pop()?.toLowerCase();
    if (extension !== 'pdf' && extension !== 'txt') {
      setFile(null);
      setUploadError('Choose a PDF or TXT file.');
      event.target.value = '';
      return;
    }
    if (selectedFile.size > MAX_KNOWLEDGE_UPLOAD_BYTES) {
      setFile(null);
      setUploadError('The file is larger than the 20 MB upload limit.');
      event.target.value = '';
      return;
    }
    if (selectedFile.size === 0) {
      setFile(null);
      setUploadError('The selected file is empty.');
      event.target.value = '';
      return;
    }
    setFile(selectedFile);
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadError('');
    setSuccessMessage('');
    if (!file) {
      setUploadError('Choose a PDF or TXT file to upload.');
      return;
    }
    if (!knowledgeBaseId) {
      setUploadError('Sign in again to upload to your personal knowledge base.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    try {
      const result = await uploadKnowledgeDocument(
        knowledgeBaseId,
        file,
        (progress) => {
          if (progress.total && progress.total > 0) {
            setUploadProgress(
              Math.min(100, Math.round((progress.loaded / progress.total) * 100)),
            );
          }
        },
      );
      setSuccessMessage(
        `${result.filename} indexed into ${result.chunks} searchable chunks.`,
      );
      toast.success(`${result.filename} added to your knowledge base.`);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadDocuments();
    } catch (error) {
      setUploadError(getAIErrorMessage(error, 'Document upload and indexing failed.'));
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
  }

  return (
    <section
      className={`flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border-default bg-bg-card ${
        compact ? 'h-full' : 'min-h-[560px]'
      }`}
      aria-label="Personal knowledge base"
    >
      <header className="flex items-start justify-between gap-3 border-b border-border-default px-4 py-4 sm:px-5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-emerald">
            Knowledge base
          </p>
          <h2 className="mt-1 truncate text-base font-semibold text-fm-text-primary">
            Indexed Documents
          </h2>
          <p className="mt-1 text-xs leading-5 text-fm-text-muted">
            Private to your FlowMind account
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadDocuments()}
          disabled={isLoading || !knowledgeBaseId}
          aria-label="Refresh indexed documents"
          className="shrink-0 rounded-lg border border-border-default p-2 text-fm-text-muted transition-colors hover:border-border-hover hover:bg-bg-elevated hover:text-fm-text-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </header>

      <form onSubmit={handleUpload} className="space-y-3 border-b border-border-default p-4 sm:px-5">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,application/pdf,text/plain"
          onChange={handleFileChange}
          className="sr-only"
          id="knowledge-document-upload"
          disabled={isUploading || !knowledgeBaseId}
        />
        <label
          htmlFor="knowledge-document-upload"
          className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border-hover bg-bg-primary/50 px-3 py-3 transition-colors hover:bg-bg-elevated/60 ${
            isUploading || !knowledgeBaseId ? 'cursor-not-allowed opacity-60' : ''
          }`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
            <UploadCloud size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-fm-text-primary">
              {file ? file.name : 'Choose a PDF or TXT'}
            </span>
            <span className="mt-0.5 block text-[11px] text-fm-text-muted">
              {file ? formatFileSize(file.size) : 'Up to 20 MB'}
            </span>
          </span>
        </label>
        <Button
          type="submit"
          size="sm"
          fullWidth
          isLoading={isUploading}
          disabled={!file || !knowledgeBaseId}
        >
          <UploadCloud size={15} />
          {isUploading ? 'Uploading and indexing…' : 'Add to knowledge base'}
        </Button>

        {isUploading && (
          <div role="status" aria-live="polite">
            <div className="mb-1.5 flex justify-between text-[11px] text-fm-text-muted">
              <span>
                {uploadProgress === 100
                  ? 'File uploaded; indexing chunks…'
                  : 'Uploading document…'}
              </span>
              {uploadProgress !== null && <span>{uploadProgress}%</span>}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-bg-elevated">
              <div
                className={`h-full rounded-full bg-gradient-to-r from-brand-emerald to-brand-mint transition-all duration-200 ${
                  uploadProgress === null ? 'w-1/3 animate-pulse' : ''
                }`}
                style={uploadProgress === null ? undefined : { width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {uploadError && (
            <motion.p
              key="upload-error"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="flex items-start gap-2 text-xs leading-5 text-status-error"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              {uploadError}
            </motion.p>
          )}
          {successMessage && (
            <motion.p
              key="upload-success"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="status"
              className="flex items-start gap-2 text-xs leading-5 text-status-success"
            >
              <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
              {successMessage}
            </motion.p>
          )}
        </AnimatePresence>
      </form>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {!knowledgeBaseId ? (
          <div className="flex h-full min-h-36 flex-col items-center justify-center px-5 py-6 text-center">
            <AlertCircle size={20} className="mb-2 text-status-error" />
            <p role="alert" className="text-xs leading-5 text-status-error">
              Sign in again to access your personal knowledge base.
            </p>
          </div>
        ) : loadError ? (
          <div className="flex h-full min-h-36 flex-col items-center justify-center px-5 py-6 text-center">
            <AlertCircle size={20} className="mb-2 text-status-error" />
            <p role="alert" className="text-xs leading-5 text-status-error">{loadError}</p>
            <button
              type="button"
              onClick={() => void loadDocuments()}
              className="mt-3 text-xs font-medium text-brand-emerald hover:text-brand-mint"
            >
              Try again
            </button>
          </div>
        ) : isLoading ? (
          <div className="space-y-3 p-4" aria-label="Loading documents">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-16 animate-pulse rounded-xl bg-bg-elevated/70" />
            ))}
          </div>
        ) : documents.length === 0 ? (
          <div className="flex h-full min-h-40 flex-col items-center justify-center px-5 py-8 text-center">
            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-border-default bg-bg-elevated text-fm-text-muted">
              <FileText size={19} />
            </span>
            <p className="text-sm font-medium text-fm-text-primary">No documents yet</p>
            <p className="mt-1 max-w-xs text-xs leading-5 text-fm-text-muted">
              Add a document to ground your AI agents with private contextual knowledge.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border-default/70">
            {documents.map((document) => (
              <motion.li
                key={document.document_id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3 px-4 py-3.5 sm:px-5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-bg-elevated text-brand-emerald">
                  <FileText size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium text-fm-text-primary">
                    {document.filename}
                  </span>
                  <span className="mt-1 block text-[11px] text-fm-text-muted">
                    {document.chunks} searchable {document.chunks === 1 ? 'chunk' : 'chunks'}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-status-success/20 bg-status-success/10 px-2 py-1 text-[10px] font-medium text-status-success">
                  <CheckCircle2 size={11} />
                  Indexed
                </span>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
