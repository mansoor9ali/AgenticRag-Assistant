"""
Settings wrapper for backwards compatibility.
Provides a settings object that wraps the config getter functions.
"""
from backend.config.config import (
    get_ollama_api_key, get_openai_api_key, get_google_api_key,
    get_ollama_base_url, get_llm_provider, get_llm_model,
    get_embedding_provider, get_embedding_model, get_vector_dim,
    get_top_k, get_batch_size, get_rerank_top_k,
    get_milvus_db_path, get_collection_name, get_milvus_uri,
    get_hf_cache_dir, get_temperature, get_max_tokens, get_docs_path
)


class Settings:
    """Settings class that provides attribute access to configuration values."""

    @property
    def ollama_api_key(self) -> str | None:
        return get_ollama_api_key()

    @property
    def openai_api_key(self) -> str | None:
        return get_openai_api_key()

    @property
    def google_api_key(self) -> str | None:
        return get_google_api_key()

    @property
    def gemini_api_key(self) -> str | None:
        return get_google_api_key()

    @property
    def ollama_base_url(self) -> str:
        return get_ollama_base_url()

    @property
    def llm_provider(self) -> str:
        return get_llm_provider()

    @property
    def llm_model(self) -> str:
        return get_llm_model()

    @property
    def embedding_provider(self) -> str:
        return get_embedding_provider()

    @property
    def embedding_model(self) -> str:
        return get_embedding_model()

    @property
    def vector_dim(self) -> int:
        return get_vector_dim()

    @property
    def top_k(self) -> int:
        return get_top_k()

    @property
    def batch_size(self) -> int:
        return get_batch_size()

    @property
    def rerank_top_k(self) -> int:
        return get_rerank_top_k()

    @property
    def milvus_db_path(self) -> str:
        return get_milvus_db_path()

    @property
    def collection_name(self) -> str:
        return get_collection_name()

    @property
    def milvus_uri(self) -> str:
        return get_milvus_uri()

    @property
    def hf_cache_dir(self) -> str:
        return get_hf_cache_dir()

    @property
    def temperature(self) -> float:
        return get_temperature()

    @property
    def max_tokens(self) -> int:
        return get_max_tokens()

    @property
    def docs_path(self) -> str | None:
        return get_docs_path()


# Singleton instance
settings = Settings()

