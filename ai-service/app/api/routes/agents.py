"""LangGraph-powered agent execution endpoint."""

from fastapi import APIRouter, Depends, HTTPException, status
from starlette.concurrency import run_in_threadpool

from app.api.dependencies import (
    AuthenticatedUserContext,
    require_current_user_context,
)
from app.models.schemas import AgentExecutionRequest, AgentExecutionResponse
from app.services.agent import (
    AgentConfigurationError,
    WorkflowInformationError,
    execute_agent,
)
from app.services.gemini import AIConfigurationError, AIProviderError

router = APIRouter(prefix="/agents", tags=["Agents"])


@router.post(
    "/execute",
    response_model=AgentExecutionResponse,
    summary="Execute an authenticated LangGraph agent",
    description=(
        "Runs an agent with optional user-scoped knowledge search and document "
        "analysis, plus read-only access to the authenticated user's workflows. "
        "The bearer token is forwarded only to the protected workflow API."
    ),
)
async def execute_agent_request(
    request: AgentExecutionRequest,
    current_user: AuthenticatedUserContext = Depends(require_current_user_context),
) -> AgentExecutionResponse:
    try:
        return await run_in_threadpool(
            execute_agent,
            message=request.message,
            agent_id=request.agent_id,
            agent_name=request.agent_name,
            instructions=request.instructions,
            session_id=request.session_id,
            user_id=current_user.profile["id"],
            authorization=current_user.authorization,
            knowledge_base_id=request.knowledge_base_id,
            enabled_tools=request.enabled_tools,
            history=[turn.model_dump() for turn in request.history],
            temperature=request.temperature,
            max_tokens=request.max_tokens,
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
    except AgentConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    except WorkflowInformationError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.detail,
        ) from exc
