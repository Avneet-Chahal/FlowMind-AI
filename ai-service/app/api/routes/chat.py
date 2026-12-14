"""Gemini chat completion endpoint."""

from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from langchain_core.messages import HumanMessage, SystemMessage
from starlette.concurrency import run_in_threadpool

from app.api.dependencies import require_current_user
from app.models.schemas import ChatMessageRequest, ChatMessageResponse
from app.services.gemini import (
    AIConfigurationError,
    AIProviderError,
    GeminiQuotaExceededError,
    create_chat_model,
    invoke_chat_model,
    message_text,
)

router = APIRouter(prefix="/chat", tags=["Chat"])


def _complete_chat(request: ChatMessageRequest) -> str:
    model = create_chat_model(
        temperature=request.temperature,
        max_tokens=request.max_tokens,
    )
    system_prompt = request.system_prompt or (
        "You are a helpful FlowMind AI assistant. Be accurate and concise."
    )
    response = invoke_chat_model(
        model,
        [
            SystemMessage(content=system_prompt),
            HumanMessage(content=request.message),
        ],
        retry_on_rate_limit=False,
    )
    answer = message_text(response)
    if not answer:
        raise RuntimeError("Gemini returned an empty chat response")
    return answer


@router.post("/completions", response_model=ChatMessageResponse)
async def chat_completion(
    request: ChatMessageRequest,
    _: dict = Depends(require_current_user),
) -> ChatMessageResponse:
    try:
        answer = await run_in_threadpool(_complete_chat, request)
    except AIConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except GeminiQuotaExceededError as exc:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(exc),
        ) from exc
    except AIProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    return ChatMessageResponse(
        message=answer,
        agent_id=request.agent_id,
        session_id=request.session_id or str(uuid4()),
    )
