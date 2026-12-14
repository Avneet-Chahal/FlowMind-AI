"""Persistent, user-scoped document indexing and retrieval."""

import hashlib
import logging
import re
import unicodedata
from contextlib import contextmanager
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from typing import Any, Generator
from uuid import uuid4

import chromadb
from langchain_chroma import Chroma
from langchain_core.documents import Document
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader
from pypdf.errors import ParseError, PdfReadError

from app.core.config import AI_SERVICE_ROOT, get_settings
from app.models.schemas import SourceReference
from app.services.gemini import (
    AIProviderError,
    GEMINI_PROVIDER_ERRORS,
    create_chat_model,
    create_embeddings,
    invoke_chat_model,
    message_text,
)

NO_CONTEXT_ANSWER = (
    "I couldn't find relevant information in the selected knowledge base to answer that."
)
logger = logging.getLogger(__name__)


class DocumentValidationError(ValueError):
    """Raised when an uploaded document is invalid or unsupported."""


@dataclass(frozen=True)
class RetrievedChunk:
    document: Document
    score: float


def _collection_name(user_id: str, knowledge_base_id: str) -> str:
    identity = f"{user_id}\0{knowledge_base_id}".encode("utf-8")
    return f"flowmind_{hashlib.sha256(identity).hexdigest()[:48]}"


def _persist_directory() -> Path:
    path = get_settings().chroma_persist_dir
    return path if path.is_absolute() else AI_SERVICE_ROOT / path


@contextmanager
def open_vector_store(
    user_id: str,
    knowledge_base_id: str,
    *,
    with_embeddings: bool = True,
) -> Generator[Chroma, None, None]:
    settings = get_settings()
    if settings.vector_store_type.lower() != "chroma":
        raise ValueError(f"Unsupported vector store: {settings.vector_store_type}")
    persist_directory = _persist_directory()
    persist_directory.mkdir(parents=True, exist_ok=True)
    embeddings = create_embeddings() if with_embeddings else None
    client = chromadb.PersistentClient(path=str(persist_directory))
    try:
        yield Chroma(
            collection_name=_collection_name(user_id, knowledge_base_id),
            embedding_function=embeddings,
            client=client,
            collection_metadata={"hnsw:space": "cosine"},
        )
    except GEMINI_PROVIDER_ERRORS as exc:
        logger.error("Gemini embedding request failed (%s)", type(exc).__name__)
        raise AIProviderError("Gemini could not process document embeddings") from exc
    finally:
        client.close()


def clean_text(text: str) -> str:
    normalized = unicodedata.normalize("NFKC", text)
    normalized = "".join(
        character
        for character in normalized
        if character in "\n\t" or unicodedata.category(character)[0] != "C"
    )
    normalized = normalized.replace("\r\n", "\n").replace("\r", "\n")
    normalized = re.sub(r"[^\S\n]+", " ", normalized)
    normalized = re.sub(r"\n[ \t]*\n(?:[ \t]*\n)+", "\n\n", normalized)
    return normalized.strip()


def _document_pages(filename: str, content: bytes) -> list[Document]:
    suffix = Path(filename).suffix.lower()
    if suffix == ".txt":
        try:
            text = content.decode("utf-8-sig")
        except UnicodeDecodeError as exc:
            raise DocumentValidationError("TXT files must use UTF-8 encoding") from exc
        return [Document(page_content=text, metadata={})]

    if suffix != ".pdf":
        raise DocumentValidationError("Only PDF and TXT documents are supported")
    if not content.startswith(b"%PDF-"):
        raise DocumentValidationError("The uploaded file is not a valid PDF")

    try:
        reader = PdfReader(BytesIO(content), strict=False)
        if reader.is_encrypted:
            raise DocumentValidationError("Encrypted PDF files are not supported")
        return [
            Document(page_content=page.extract_text() or "", metadata={"page": index})
            for index, page in enumerate(reader.pages, start=1)
        ]
    except (PdfReadError, ParseError) as exc:
        raise DocumentValidationError("The uploaded PDF could not be read") from exc


def parse_document(*, filename: str, content: bytes) -> dict[str, Any]:
    """Extract and clean PDF or UTF-8 TXT text without indexing it."""
    settings = get_settings()
    if len(content) > settings.max_upload_bytes:
        raise DocumentValidationError(
            f"Document exceeds the {settings.max_upload_bytes}-byte upload limit"
        )
    safe_filename = filename.replace("\\", "/").rsplit("/", 1)[-1].strip()
    if not safe_filename:
        raise DocumentValidationError("A document filename is required")

    pages = _document_pages(safe_filename, content)
    for page in pages:
        page.page_content = clean_text(page.page_content)
    pages = [page for page in pages if page.page_content]
    if not pages:
        raise DocumentValidationError("No extractable text was found in the document")

    extracted_pages = [
        {"page": page.metadata.get("page"), "text": page.page_content}
        for page in pages
    ]
    return {
        "filename": safe_filename,
        "text": "\n\n".join(page["text"] for page in extracted_pages),
        "pages": extracted_pages,
        "page_count": len(extracted_pages),
    }


def index_document(
    *,
    user_id: str,
    knowledge_base_id: str,
    filename: str,
    content: bytes,
) -> tuple[str, int, str]:
    settings = get_settings()
    if len(content) > settings.max_upload_bytes:
        raise DocumentValidationError(
            f"Document exceeds the {settings.max_upload_bytes}-byte upload limit"
        )
    safe_filename = filename.replace("\\", "/").rsplit("/", 1)[-1].strip()
    if not safe_filename:
        raise DocumentValidationError("A document filename is required")
    if not knowledge_base_id.strip() or len(knowledge_base_id) > 128:
        raise DocumentValidationError("Knowledge base ID must be 1 to 128 characters")
    if not re.fullmatch(r"[A-Za-z0-9._:-]+", knowledge_base_id):
        raise DocumentValidationError(
            "Knowledge base ID may contain only letters, numbers, '.', '_', ':' and '-'"
        )

    pages = _document_pages(safe_filename, content)
    for page in pages:
        page.page_content = clean_text(page.page_content)
        if page.page_content:
            page.metadata["filename"] = safe_filename
    pages = [page for page in pages if page.page_content]
    if not pages:
        raise DocumentValidationError("No extractable text was found in the document")

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=min(settings.chunk_overlap, settings.chunk_size - 1),
        add_start_index=True,
    )
    chunks = splitter.split_documents(pages)
    if not chunks:
        raise DocumentValidationError("The document did not produce any text chunks")

    document_id = str(uuid4())
    for chunk_index, chunk in enumerate(chunks):
        chunk.metadata.update(
            {
                "user_id": user_id,
                "knowledge_base_id": knowledge_base_id,
                "document_id": document_id,
                "filename": safe_filename,
                "chunk_index": chunk_index,
            }
        )

    with open_vector_store(user_id, knowledge_base_id) as store:
        store.add_documents(
            chunks,
            ids=[str(uuid4()) for _ in chunks],
        )
    logger.info(
        "Indexed RAG document document_id=%s chunks=%d",
        document_id,
        len(chunks),
    )
    return document_id, len(chunks), safe_filename


def retrieve_chunks(
    *,
    user_id: str,
    knowledge_base_id: str,
    query: str,
    top_k: int,
) -> list[RetrievedChunk]:
    settings = get_settings()
    with open_vector_store(user_id, knowledge_base_id) as store:
        results = store.similarity_search_with_relevance_scores(query, k=top_k)
    retrieved = [
        RetrievedChunk(document=document, score=float(score))
        for document, score in results
        if score >= settings.retrieval_score_threshold
    ]
    logger.debug("Retrieved %d relevant RAG chunks", len(retrieved))
    return retrieved


def source_references(chunks: list[RetrievedChunk]) -> list[SourceReference]:
    return [
        SourceReference(
            document_id=str(chunk.document.metadata["document_id"]),
            document_name=str(chunk.document.metadata["filename"]),
            chunk_index=int(chunk.document.metadata["chunk_index"]),
            page=(
                int(chunk.document.metadata["page"])
                if "page" in chunk.document.metadata
                else None
            ),
            reference=(
                f"{chunk.document.metadata['filename']}, "
                f"chunk {int(chunk.document.metadata['chunk_index']) + 1}"
                + (
                    f", page {int(chunk.document.metadata['page'])}"
                    if "page" in chunk.document.metadata
                    else ""
                )
            ),
            relevance_score=max(0.0, min(1.0, chunk.score)),
        )
        for chunk in chunks
    ]


def answer_with_context(
    *,
    query: str,
    chunks: list[RetrievedChunk],
    temperature: float | None = None,
    max_tokens: int | None = None,
) -> str:
    if not chunks:
        return NO_CONTEXT_ANSWER

    context = "\n\n".join(
        f"[{index}] Source: {chunk.document.metadata['filename']}"
        + (
            f", page {chunk.document.metadata['page']}"
            if "page" in chunk.document.metadata
            else ""
        )
        + f"\n{chunk.document.page_content}"
        for index, chunk in enumerate(chunks, start=1)
    )
    model = create_chat_model(temperature=temperature, max_tokens=max_tokens)
    response = invoke_chat_model(
        model,
        [
            SystemMessage(
                content=(
                    "Answer the user using only the supplied document context. "
                    "If the context does not contain the answer, say that you cannot "
                    "find the answer in the selected knowledge base. Do not fill gaps "
                    "with outside knowledge. Cite supporting sources using [1], [2], etc."
                )
            ),
            HumanMessage(
                content=f"DOCUMENT CONTEXT:\n{context}\n\nQUESTION:\n{query}"
            ),
        ]
    )
    answer = message_text(response)
    if not answer:
        raise RuntimeError("Gemini returned an empty response")
    return answer


def list_document_summaries(
    *,
    user_id: str,
    knowledge_base_id: str,
) -> list[dict[str, Any]]:
    with open_vector_store(
        user_id,
        knowledge_base_id,
        with_embeddings=False,
    ) as store:
        records = store.get(include=["metadatas"])
    counts: dict[str, dict[str, Any]] = {}
    for metadata in records.get("metadatas") or []:
        if not metadata:
            continue
        document_id = str(metadata["document_id"])
        summary = counts.setdefault(
            document_id,
            {
                "document_id": document_id,
                "filename": str(metadata["filename"]),
                "chunks": 0,
            },
        )
        summary["chunks"] += 1
    return list(counts.values())


def delete_document(
    *,
    user_id: str,
    knowledge_base_id: str,
    document_id: str,
) -> int:
    """Delete all Chroma chunks belonging to one user-scoped document."""
    with open_vector_store(
        user_id,
        knowledge_base_id,
        with_embeddings=False,
    ) as store:
        records = store.get(
            where={"document_id": document_id},
            include=["metadatas"],
        )
        ids = records.get("ids") or []
        if not ids:
            raise DocumentValidationError("Document was not found")
        store.delete(ids=ids)
    logger.info(
        "Deleted RAG document document_id=%s chunks=%d",
        document_id,
        len(ids),
    )
    return len(ids)


def reindex_document(
    *,
    user_id: str,
    knowledge_base_id: str,
    document_id: str,
) -> int:
    """Re-embed existing extracted chunk text without accepting new file content."""
    settings = get_settings()
    with open_vector_store(
        user_id,
        knowledge_base_id,
        with_embeddings=False,
    ) as source_store:
        records = source_store.get(
            where={"document_id": document_id},
            include=["documents", "metadatas"],
        )

    documents = records.get("documents") or []
    metadatas = records.get("metadatas") or []
    ids = records.get("ids") or []
    if not ids or not documents or not metadatas:
        raise DocumentValidationError("Document was not found")

    text_parts = [
        str(text).strip()
        for text in documents
        if text is not None and str(text).strip()
    ]
    if not text_parts:
        raise DocumentValidationError("Document has no extractable text to reindex")

    combined_text = "\n\n".join(text_parts)
    filename = str(metadatas[0].get("filename") or "document")
    first_metadata = dict(metadatas[0])

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=min(settings.chunk_overlap, settings.chunk_size - 1),
        add_start_index=True,
    )
    chunks = splitter.create_documents([combined_text])

    for chunk_index, chunk in enumerate(chunks):
        chunk.metadata.update(first_metadata)
        chunk.metadata.update(
            {
                "user_id": user_id,
                "knowledge_base_id": knowledge_base_id,
                "document_id": document_id,
                "filename": filename,
                "chunk_index": chunk_index,
            }
        )

    with open_vector_store(user_id, knowledge_base_id) as store:
        store.delete(ids=ids)
        store.add_documents(
            chunks,
            ids=[str(uuid4()) for _ in chunks],
        )
    logger.info(
        "Reindexed RAG document document_id=%s chunks=%d",
        document_id,
        len(chunks),
    )
    return len(chunks)
