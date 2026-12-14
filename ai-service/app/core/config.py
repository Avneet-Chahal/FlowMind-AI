"""FlowMind AI Service — Configuration."""

from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

AI_SERVICE_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Service
    app_name: str = "FlowMind AI Service"
    app_version: str = "0.1.0"
    debug: bool = Field(default=False, validation_alias="AI_SERVICE_DEBUG")
    host: str = Field(default="0.0.0.0", validation_alias="AI_SERVICE_HOST")
    port: int = Field(default=8000, validation_alias="AI_SERVICE_PORT")
    cors_allowed_origins: str = Field(
        default="http://localhost:3000",
        validation_alias="AI_SERVICE_CORS_ORIGINS",
    )

    # LLM
    gemini_api_key: SecretStr = Field(
        default=SecretStr(""),
        validation_alias="GEMINI_API_KEY",
    )
    llm_model: str = Field(
        default="gemini-2.5-flash",
        validation_alias="GEMINI_CHAT_MODEL",
    )
    llm_temperature: float = Field(
        default=0.7,
        ge=0.0,
        le=2.0,
        validation_alias="LLM_TEMPERATURE",
    )
    llm_max_tokens: int = Field(
        default=2048,
        gt=0,
        le=8192,
        validation_alias="LLM_MAX_TOKENS",
    )
    llm_timeout_seconds: float = Field(
        default=60.0,
        gt=0,
        le=300,
        validation_alias="LLM_TIMEOUT_SECONDS",
    )

    # Embeddings
    embedding_model: str = Field(
        default="gemini-embedding-001",
        validation_alias="GEMINI_EMBEDDING_MODEL",
    )

    # Backend
    backend_service_url: str = Field(
        default="http://localhost:8080/api",
        validation_alias="BACKEND_SERVICE_URL",
    )

    # Vector Store
    vector_store_type: str = Field(default="chroma", validation_alias="VECTOR_STORE_TYPE")
    chroma_persist_dir: Path = Field(
        default=AI_SERVICE_ROOT / "data" / "chroma",
        validation_alias="CHROMA_PERSIST_DIR",
    )
    max_upload_bytes: int = Field(default=20 * 1024 * 1024, gt=0)
    chunk_size: int = Field(default=1200, gt=0)
    chunk_overlap: int = Field(default=200, ge=0)
    retrieval_score_threshold: float = Field(default=0.35, ge=0.0, le=1.0)

    model_config = SettingsConfigDict(
        env_file=AI_SERVICE_ROOT / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @property
    def gemini_configured(self) -> bool:
        return bool(self.gemini_api_key.get_secret_value().strip())


@lru_cache()
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
