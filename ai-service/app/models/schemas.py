"""FlowMind AI Service — Pydantic Schemas."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


# --- Generic Response ---

class StatusResponse(BaseModel):
    status: str
    service: str
    version: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class ApiResponse(BaseModel):
    data: object | None = None
    message: str
    success: bool
    timestamp: datetime = Field(default_factory=datetime.utcnow)


# --- Chat ---

class ChatRole(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"


class ChatMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=10000)
    agent_id: str
    session_id: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None


class ChatMessageResponse(BaseModel):
    message: str
    agent_id: str
    session_id: str
    role: ChatRole = ChatRole.ASSISTANT
    metadata: dict | None = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)


# --- RAG ---

class DocumentUploadResponse(BaseModel):
    document_id: str
    filename: str
    chunks: int
    status: str
    message: str


class RAGQueryRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=5000)
    knowledge_base_id: str
    top_k: int = Field(default=5, ge=1, le=20)
    include_sources: bool = True


class RAGQueryResponse(BaseModel):
    answer: str
    sources: list[dict] | None = None
    query: str
    knowledge_base_id: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
