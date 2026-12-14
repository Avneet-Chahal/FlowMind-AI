"""Authenticated document upload, listing, and grounded query endpoints."""

import base64
import binascii
import logging
from typing import Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from starlette.concurrency import run_in_threadpool

from app.api.dependencies import require_current_user
from app.core.config import get_settings
from app.models.schemas import (
    DocumentParseRequest,
    DocumentParseResponse,
    DocumentSummary,
    DocumentOperationResponse,
    DocumentUploadResponse,
    RAGQueryRequest,
    RAGQueryResponse,
)
from app.services.gemini import AIConfigurationError, AIProviderError
from app.services.rag.pipeline import (
    NO_CONTEXT_ANSWER,
    DocumentValidationError,
    answer_with_context,
    index_document,
    list_document_summaries,
    delete_document,
    parse_document,
    reindex_document,
    retrieve_chunks,
    source_references,
)

router = APIRouter(prefix="/rag", tags=["RAG"])
logger = logging.getLogger(__name__)


@router.post(
    "/documents",
    response_model=DocumentUploadResponse,
    status_code=201,
    summary="Upload and index a document",
    description=(
        "Extracts text from a PDF or UTF-8 TXT, splits it into overlapping chunks, "
        "embeds each chunk with Gemini, and stores the vectors in the authenticated "
        "user's persistent Chroma collection. Maximum upload size is configurable "
        "with MAX_UPLOAD_BYTES (20 MiB by default)."
    ),
)
async def upload_document(
    knowledge_base_id: str = Form(
        ...,
        min_length=1,
        max_length=128,
        pattern=r"^[A-Za-z0-9._:-]+$",
        description="User-scoped collection ID; letters, digits, dot, underscore, colon or hyphen.",
    ),
    file: UploadFile = File(...),
    current_user: dict[str, Any] = Depends(require_current_user),
) -> DocumentUploadResponse:
    settings = get_settings()
    try:
        content = await file.read(settings.max_upload_bytes + 1)
    finally:
        await file.close()
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Document exceeds the {settings.max_upload_bytes}-byte upload limit",
        )
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A document filename is required",
        )
    try:
        document_id, chunk_count, filename = await run_in_threadpool(
            index_document,
            user_id=current_user["id"],
            knowledge_base_id=knowledge_base_id,
            filename=file.filename,
            content=content,
        )
    except DocumentValidationError as exc:
        logger.warning("Rejected document upload: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    except AIConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except AIProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    return DocumentUploadResponse(
        document_id=document_id,
        filename=filename,
        knowledge_base_id=knowledge_base_id,
        chunks=chunk_count,
        status="indexed",
        message="Document was extracted, embedded, and indexed successfully",
    )


@router.get(
    "/documents",
    response_model=list[DocumentSummary],
    summary="List indexed documents",
    description=(
        "Lists documents indexed in the requested knowledge base for the authenticated "
        "user. Collections are isolated by user ID and knowledge-base ID."
    ),
)
async def get_documents(
    knowledge_base_id: str = Query(
        ...,
        min_length=1,
        max_length=128,
        pattern=r"^[A-Za-z0-9._:-]+$",
        description="Knowledge-base collection ID used during upload.",
    ),
    current_user: dict[str, Any] = Depends(require_current_user),
) -> list[DocumentSummary]:
    try:
        documents = await run_in_threadpool(
            list_document_summaries,
            user_id=current_user["id"],
            knowledge_base_id=knowledge_base_id,
        )
    except AIConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except AIProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    return [DocumentSummary.model_validate(document) for document in documents]


@router.post(
    "/documents/parse",
    response_model=DocumentParseResponse,
    summary="Extract text from a document",
    description="Extracts and cleans text from a PDF or UTF-8 TXT without indexing it.",
)
async def parse_uploaded_document(
    request: DocumentParseRequest,
    current_user: dict[str, Any] = Depends(require_current_user),
) -> DocumentParseResponse:
    settings = get_settings()
    max_encoded_bytes = ((settings.max_upload_bytes + 2) // 3) * 4
    if len(request.content_base64) > max_encoded_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Document exceeds the {settings.max_upload_bytes}-byte upload limit",
        )
    try:
        content = base64.b64decode(request.content_base64, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Document content must be valid Base64",
        ) from exc
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Document exceeds the {settings.max_upload_bytes}-byte upload limit",
        )
    try:
        parsed = await run_in_threadpool(
            parse_document,
            filename=request.filename,
            content=content,
        )
    except DocumentValidationError as exc:
        logger.warning("Rejected document parse: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return DocumentParseResponse.model_validate(parsed)


@router.post(
    "/query",
    response_model=RAGQueryResponse,
    summary="Ask a question about indexed documents",
    description=(
        "Embeds the question with Gemini, retrieves semantically relevant chunks from "
        "the authenticated user's Chroma collection, and asks Gemini to answer using "
        "only that context. Returns an explicit abstention if no relevant context exists."
    ),
)
async def query_knowledge_base(
    request: RAGQueryRequest,
    current_user: dict[str, Any] = Depends(require_current_user),
) -> RAGQueryResponse:
    try:
        chunks = await run_in_threadpool(
            retrieve_chunks,
            user_id=current_user["id"],
            knowledge_base_id=request.knowledge_base_id,
            query=request.query,
            top_k=request.top_k,
        )
        answer = (
            await run_in_threadpool(
                answer_with_context,
                query=request.query,
                chunks=chunks,
            )
            if chunks
            else NO_CONTEXT_ANSWER
        )
    except AIConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except AIProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    return RAGQueryResponse(
        answer=answer,
        sources=source_references(chunks) if request.include_sources else [],
        query=request.query,
        knowledge_base_id=request.knowledge_base_id,
    )


@router.delete(
    "/documents/{document_id}",
    response_model=DocumentOperationResponse,
    summary="Delete an indexed document",
)
async def delete_indexed_document(
    document_id: str,
    knowledge_base_id: str = Query(
        ...,
        min_length=1,
        max_length=128,
        pattern=r"^[A-Za-z0-9._:-]+$",
    ),
    current_user: dict[str, Any] = Depends(require_current_user),
) -> DocumentOperationResponse:
    try:
        deleted_chunks = await run_in_threadpool(
            delete_document,
            user_id=current_user["id"],
            knowledge_base_id=knowledge_base_id,
            document_id=document_id,
        )
    except DocumentValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except AIConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except AIProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    return DocumentOperationResponse(
        document_id=document_id,
        knowledge_base_id=knowledge_base_id,
        chunks=deleted_chunks,
        status="deleted",
        message="Document and all of its indexed chunks were deleted",
    )


@router.post(
    "/documents/{document_id}/reindex",
    response_model=DocumentOperationResponse,
    summary="Reindex an existing document",
)
async def reindex_indexed_document(
    document_id: str,
    knowledge_base_id: str = Query(
        ...,
        min_length=1,
        max_length=128,
        pattern=r"^[A-Za-z0-9._:-]+$",
    ),
    current_user: dict[str, Any] = Depends(require_current_user),
) -> DocumentOperationResponse:
    try:
        chunk_count = await run_in_threadpool(
            reindex_document,
            user_id=current_user["id"],
            knowledge_base_id=knowledge_base_id,
            document_id=document_id,
        )
    except DocumentValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except AIConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except AIProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    return DocumentOperationResponse(
        document_id=document_id,
        knowledge_base_id=knowledge_base_id,
        chunks=chunk_count,
        status="indexed",
        message="Document was re-extracted and reindexed successfully",
    )
