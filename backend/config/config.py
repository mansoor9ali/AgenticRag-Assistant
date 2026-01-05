"""
Simple configuration module using environment variables.
All settings are loaded from .env file with sensible defaults.
"""
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()


def get_env(key: str, default: str = None) -> str | None:
    """Get environment variable with optional default."""
    return os.getenv(key, default)


def get_env_int(key: str, default: int) -> int:
    """Get environment variable as integer."""
    value = os.getenv(key)
    return int(value) if value else default


def get_env_float(key: str, default: float) -> float:
    """Get environment variable as float."""
    value = os.getenv(key)
    return float(value) if value else default


def get_env_bool(key: str, default: bool = False) -> bool:
    """Get environment variable as boolean."""
    value = os.getenv(key)
    if value is None:
        return default
    return value.lower() in ('true', '1', 'yes')


# ============================================================================
# Configuration getters with defaults
# ============================================================================

# API Keys (Optional)
def get_ollama_api_key() -> str | None:
    return get_env("OLLAMA_API_KEY")


def get_openai_api_key() -> str | None:
    return get_env("OPENAI_API_KEY")


def get_google_api_key() -> str | None:
    return get_env("GOOGLE_API_KEY") or get_env("GEMINI_API_KEY")


# Ollama Configuration
def get_ollama_base_url() -> str:
    return get_env("OLLAMA_BASE_URL", "http://localhost:11434")


# LLM Provider Configuration
def get_llm_provider() -> str:
    return get_env("LLM_PROVIDER", "gemini")


def get_llm_model() -> str:
    return get_env("LLM_MODEL", "gemini-3-pro-preview")


# Embedding Configuration
def get_embedding_provider() -> str:
    return get_env("EMBEDDING_PROVIDER", "gemini")


def get_embedding_model() -> str:
    return get_env("EMBEDDING_MODEL", "gemini-embedding-exp-03-07")


def get_vector_dim() -> int:
    # Gemini embedding dimension is 768 by default
    return get_env_int("VECTOR_DIM", 3072)


# Retrieval Configuration
def get_top_k() -> int:
    return get_env_int("TOP_K", 5)


def get_batch_size() -> int:
    return get_env_int("BATCH_SIZE", 512)


def get_rerank_top_k() -> int:
    return get_env_int("RERANK_TOP_K", 5)


# Milvus Database Configuration
def get_milvus_db_path() -> str:
    return get_env("MILVUS_DB_PATH", "data/milvus_agent_rag.db")


def get_collection_name() -> str:
    return get_env("COLLECTION_NAME", "agent_rag_collection_")


def get_milvus_uri() -> str:
    return get_env("MILVUS_URI", "http://localhost:19530")


# Cache Configuration
def get_hf_cache_dir() -> str:
    return get_env("HF_CACHE_DIR", "./cache/hf_cache")


# LLM Settings
def get_temperature() -> float:
    return get_env_float("LLM_TEMPERATURE", 0.6)


def get_max_tokens() -> int:
    return get_env_int("LLM_MAX_TOKENS", 1000)


# Document path (for testing)
def get_docs_path() -> str | None:
    return get_env("DOCS_PATH")
