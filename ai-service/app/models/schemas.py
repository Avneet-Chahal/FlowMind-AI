"""FlowMind AI Service — Pydantic Schemas."""

from datetime import datetime, timezone
from enum import Enum
from typing import Literal, Optional

from pydantic import BaseModel, Field


# --- Generic Response ---

class StatusResponse(BaseModel):
    status: str
    service: str
    version: str
    gemini_configured: bool
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ApiResponse(BaseModel):
    data: object | None = None
    message: str
    success: bool
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# --- Chat ---

class ChatRole(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"


class ChatMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=10000)
    agent_id: str
    session_id: Optional[str] = None
    system_prompt: Optional[str] = Field(default=None, max_length=4000)
    temperature: Optional[float] = None
    max_tokens: Optional[int] = Field(default=None, gt=0, le=8192)


class ChatMessageResponse(BaseModel):
    message: str
    agent_id: str
    session_id: str
    role: ChatRole = ChatRole.ASSISTANT
    metadata: dict | None = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# --- RAG ---

class SourceReference(BaseModel):
    """A citation to a retrieved chunk."""

    document_id: str
    document_name: str
    chunk_index: int
    page: int | None = None
    reference: str
    relevance_score: float


class DocumentUploadResponse(BaseModel):
    """Outcome of indexing an uploaded document."""

    document_id: str
    filename: str
    knowledge_base_id: str
    chunks: int
    status: str
    message: str


class DocumentPage(BaseModel):
    """Extracted text from one document page."""

    page: int | None
    text: str


class DocumentParseRequest(BaseModel):
    """Base64-encoded document content to extract."""

    filename: str = Field(..., min_length=1, max_length=255)
    content_base64: str = Field(..., min_length=1)


class DocumentParseResponse(BaseModel):
    """Extracted document text, retaining page boundaries when available."""

    filename: str
    text: str
    pages: list[DocumentPage]
    page_count: int


class DocumentSummary(BaseModel):
    """Indexed document and its stored chunk count."""

    document_id: str
    filename: str
    chunks: int


class DocumentOperationResponse(BaseModel):
    """Outcome of document deletion or reindexing."""

    document_id: str
    knowledge_base_id: str
    chunks: int
    status: str
    message: str


class RAGQueryRequest(BaseModel):
    query: str = Field(
        ...,
        min_length=1,
        max_length=5000,
        description="Question to answer using only the selected knowledge base.",
    )
    knowledge_base_id: str = Field(
        ...,
        min_length=1,
        max_length=128,
        pattern=r"^[A-Za-z0-9._:-]+$",
        description="User-scoped collection ID used during document upload.",
    )
    top_k: int = Field(
        default=5,
        ge=1,
        le=20,
        description="Maximum number of semantically relevant chunks to retrieve.",
    )
    include_sources: bool = Field(
        default=True,
        description="Whether to include the retrieved source references in the response.",
    )


class RAGQueryResponse(BaseModel):
    """Grounded answer and source references."""

    answer: str
    sources: list[SourceReference]
    query: str
    knowledge_base_id: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AgentChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=10000)


AgentToolName = Literal[
    "knowledge_search",
    "document_analysis",
    "workflow_information",
]


class AgentExecutionRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=10000)
    agent_id: str = Field(default="flowmind-agent", min_length=1, max_length=128)
    agent_name: str = Field(default="FlowMind Agent", min_length=1, max_length=80)
    instructions: str | None = Field(default=None, max_length=4000)
    session_id: Optional[str] = None
    knowledge_base_id: str | None = Field(
        default=None,
        min_length=1,
        max_length=128,
        pattern=r"^[A-Za-z0-9._:-]+$",
    )
    enabled_tools: list[AgentToolName] | None = Field(default=None, max_length=3)
    history: list[AgentChatTurn] = Field(default_factory=list, max_length=40)
    temperature: Optional[float] = Field(default=None, ge=0.0, le=2.0)
    max_tokens: Optional[int] = Field(default=None, gt=0, le=8192)


class AgentExecutionStep(BaseModel):
    node: Literal["reasoning", "tool", "final"]
    status: Literal["completed"]
    description: str
    tool_name: str | None = None


class AgentExecutionResponse(BaseModel):
    answer: str
    agent_id: str
    session_id: str
    sources: list[SourceReference]
    tools_executed: list[dict[str, str]]
    execution_steps: list[AgentExecutionStep]
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
