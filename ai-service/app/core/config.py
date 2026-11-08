"""FlowMind AI Service — Configuration."""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Service
    app_name: str = "FlowMind AI Service"
    app_version: str = "0.1.0"
    debug: bool = False
    host: str = "0.0.0.0"
    port: int = 8000

    # LLM
    openai_api_key: str = ""
    llm_model: str = "gpt-4"
    llm_temperature: float = 0.7
    llm_max_tokens: int = 2048

    # Embeddings
    embedding_model: str = "text-embedding-3-small"

    # Backend
    backend_service_url: str = "http://localhost:8080/api"

    # Vector Store
    vector_store_type: str = "chroma"
    chroma_persist_dir: str = "./data/chroma"

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": False,
        "extra": "ignore",
    }


@lru_cache()
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
