"""Gemini model construction and response normalization."""

import logging
from collections.abc import Sequence

from google.genai.errors import ClientError, ServerError
from google.genai.types import HttpOptions, HttpRetryOptions
from langchain_core.messages import AIMessage, BaseMessage
from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langchain_google_genai._common import GoogleGenerativeAIError
from langchain_google_genai.chat_models import GoogleRateLimitError

from app.core.config import get_settings

logger = logging.getLogger(__name__)

GEMINI_CHAT_RETRIES = 6
GEMINI_RETRYABLE_HTTP_STATUS_CODES = (408, 500, 502, 503, 504)
GEMINI_QUOTA_ERROR_MESSAGE = (
    "Gemini daily free-tier quota has been reached. "
    "Please try again after the quota resets."
)


class AIConfigurationError(RuntimeError):
    """Raised when the AI provider cannot be configured."""


class AIProviderError(RuntimeError):
    """Raised when Gemini rejects or cannot complete a request."""


class GeminiQuotaExceededError(AIProviderError):
    """Raised when Gemini reports an exhausted request quota."""


GEMINI_PROVIDER_ERRORS = (GoogleGenerativeAIError, ClientError, ServerError)


def _api_key() -> str:
    settings = get_settings()
    key = settings.gemini_api_key.get_secret_value().strip()
    if not key:
        raise AIConfigurationError(
            "Gemini is not configured. Set GEMINI_API_KEY in ai-service/.env."
        )
    return key


def create_chat_model(
    temperature: float | None = None,
    max_tokens: int | None = None,
) -> ChatGoogleGenerativeAI:
    """Create a chat model using the configured Gemini credentials."""
    settings = get_settings()
    return ChatGoogleGenerativeAI(
        model=settings.llm_model,
        api_key=_api_key(),
        temperature=settings.llm_temperature if temperature is None else temperature,
        max_tokens=settings.llm_max_tokens if max_tokens is None else max_tokens,
        request_timeout=settings.llm_timeout_seconds,
    )


def create_embeddings() -> GoogleGenerativeAIEmbeddings:
    """Create the configured Gemini embedding model."""
    settings = get_settings()
    return GoogleGenerativeAIEmbeddings(
        model=settings.embedding_model,
        api_key=_api_key(),
    )


def invoke_chat_model(
    model: ChatGoogleGenerativeAI,
    messages: Sequence[BaseMessage],
    *,
    retry_on_rate_limit: bool = True,
) -> AIMessage:
    try:
        if retry_on_rate_limit:
            return model.invoke(messages)
        return model.invoke(
            messages,
            http_options=HttpOptions(
                retry_options=HttpRetryOptions(
                    attempts=GEMINI_CHAT_RETRIES,
                    http_status_codes=list(GEMINI_RETRYABLE_HTTP_STATUS_CODES),
                )
            ),
        )
    except GEMINI_PROVIDER_ERRORS as exc:
        is_quota_error = isinstance(exc, GoogleRateLimitError) or (
            isinstance(exc, ClientError)
            and (exc.code == 429 or exc.status == "RESOURCE_EXHAUSTED")
        )
        if not retry_on_rate_limit and is_quota_error:
            logger.warning("Gemini request quota exhausted")
            raise GeminiQuotaExceededError(GEMINI_QUOTA_ERROR_MESSAGE) from exc
        logger.error("Gemini chat request failed (%s)", type(exc).__name__)
        raise AIProviderError("Gemini could not complete the request") from exc


def message_text(message: AIMessage) -> str:
    """Normalize Gemini text output across LangChain content-block formats."""
    content = message.content
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts = [
            item["text"]
            for item in content
            if isinstance(item, dict) and isinstance(item.get("text"), str)
        ]
        return "\n".join(parts).strip()
    return ""
