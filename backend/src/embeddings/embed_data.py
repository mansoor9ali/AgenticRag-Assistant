import numpy as np
from typing import List, Optional
from loguru import logger
from backend.config.config import (
    get_embedding_model, get_batch_size, get_hf_cache_dir,
    get_embedding_provider, get_google_api_key
)


def batch_iterate(lst: List, batch_size: int):
    for i in range(0, len(lst), batch_size):
        yield lst[i:i+batch_size]


class EmbedData:
    """Handles document embedding with binary quantization support.

    Supports multiple embedding providers:
    - gemini: Google Gemini embeddings via google-genai
    - huggingface: Local models via sentence-transformers
    """
    def __init__(
        self,
        embed_model_name: str = None,
        batch_size: int = None,
        cache_folder: str = None,
        provider: str = None
    ):
        self.provider = provider or get_embedding_provider()
        self.embed_model_name = embed_model_name or get_embedding_model()
        self.batch_size = batch_size or get_batch_size()
        self.cache_folder = cache_folder or get_hf_cache_dir()

        self.embed_model = None
        self.genai_client = None
        self._load_embed_model()

        self.embeddings = []
        self.binary_embeddings = []
        self.contexts = []

    def _load_embed_model(self):
        """Load the embedding model based on provider"""
        logger.info(f"Loading embedding model: {self.embed_model_name} (provider: {self.provider})")

        if self.provider == "gemini":
            self._setup_gemini_client()
        else:
            self._setup_sentence_transformer()

    def _setup_gemini_client(self):
        """Setup Google Gemini client for embeddings"""
        try:
            from google import genai

            api_key = get_google_api_key()
            if not api_key:
                raise ValueError("GOOGLE_API_KEY or GEMINI_API_KEY not set")

            self.genai_client = genai.Client(api_key=api_key)
            logger.info(f"Initialized Gemini embedding client with model: {self.embed_model_name}")
        except ImportError:
            raise ImportError("google-genai package required. Install with: pip install google-genai")

    def _setup_sentence_transformer(self):
        """Setup sentence-transformers for local embeddings"""
        from sentence_transformers import SentenceTransformer

        self.embed_model = SentenceTransformer(
            model_name_or_path=self.embed_model_name,
            cache_folder=self.cache_folder,
            trust_remote_code=True,
        )

    def _binary_quantize(self, embeddings: List[List[float]]):
        """Convert float32 embeddings to binary vectors."""
        embeddings_array = np.array(embeddings)
        binary_embeddings = np.where(embeddings_array > 0, 1, 0).astype(np.uint8)
        
        # Pack bits into bytes (8 dimensions per byte)
        packed_embeddings = np.packbits(binary_embeddings, axis=1)
        return [vec.tobytes() for vec in packed_embeddings]

    def generate_embedding(self, contexts: List[str]):
        """Generate embeddings for a list of texts"""
        if self.provider == "gemini":
            return self._generate_gemini_embedding(contexts)
        else:
            return self._generate_st_embedding(contexts)

    def _generate_gemini_embedding(self, contexts: List[str]) -> List[List[float]]:
        """Generate embeddings using Google Gemini"""
        all_embeddings = []
        for text in contexts:
            response = self.genai_client.models.embed_content(
                model=self.embed_model_name,
                contents=text
            )
            all_embeddings.append(response.embeddings[0].values)
        return all_embeddings

    def _generate_st_embedding(self, contexts: List[str]) -> List[List[float]]:
        """Generate embeddings using sentence-transformers"""
        embeddings = self.embed_model.encode(
            sentences=contexts,
            batch_size=min(self.batch_size, max(1, len(contexts))),
            convert_to_numpy=True,
            normalize_embeddings=False,
            show_progress_bar=False,
        )
        return embeddings.tolist()

    def embed(self, contexts: List[str]):
        self.contexts = contexts
        logger.info(f"Generating embeddings for {len(contexts)} contexts...")

        for batch_context in batch_iterate(contexts, self.batch_size):
            # Generate float32 embeddings
            batch_embeddings = self.generate_embedding(batch_context)
            self.embeddings.extend(batch_embeddings)

            # Convert to binary and store
            binary_batch = self._binary_quantize(batch_embeddings)
            self.binary_embeddings.extend(binary_batch)

        logger.info(f"Generated {len(self.embeddings)} embeddings with binary quantization")

    def get_query_embedding(self, query: str):
        """Generate embedding for a single query"""
        if self.provider == "gemini":
            response = self.genai_client.models.embed_content(
                model=self.embed_model_name,
                contents=query
            )
            return response.embeddings[0].values
        else:
            embedding = self.embed_model.encode(
                sentences=[query],
                convert_to_numpy=True,
                normalize_embeddings=False,
                show_progress_bar=False,
            )
            return embedding[0].tolist()

    def binary_quantize_query(self, query_embedding: List[float]):
        # Convert query embedding to binary format
        embedding_array = np.array([query_embedding])
        binary_embedding = np.where(embedding_array > 0, 1, 0).astype(np.uint8)
        packed_embedding = np.packbits(binary_embedding, axis=1)
        return packed_embedding[0].tobytes()

    def clear(self):
        self.embeddings.clear()
        self.binary_embeddings.clear()
        self.contexts.clear()
        logger.info("Cleared all embeddings and contexts")