from typing import Optional
from loguru import logger
from crewai import LLM
from pydantic import BaseModel
from backend.src.retrieval.retriever import Retriever
from backend.config.config import (
    get_llm_model, get_ollama_base_url, get_temperature, get_max_tokens,
    get_llm_provider, get_google_api_key
)

class ChatMessage(BaseModel):
    role: str
    content: str

class RAG:
    """RAG system supporting multiple LLM providers (Gemini, Ollama)."""

    def __init__(
        self,
        retriever: Retriever,
        llm_model: str = None,
        ollama_base_url: str = None,
        temperature: float = None,
        max_tokens: int = None,
        provider: str = None
    ):
        self.retriever = retriever
        self.provider = provider or get_llm_provider()
        self.llm_model = llm_model or get_llm_model()
        self.ollama_base_url = ollama_base_url or get_ollama_base_url()
        self.temperature = temperature or get_temperature()
        self.max_tokens = max_tokens or get_max_tokens()

        # Initialize LLM
        self.llm = self._setup_llm()

        # System message
        self.system_message = ChatMessage(
            role="system",
            content="You are a helpful assistant that answers questions based on the provided context. "
                   "Always base your answers on the given information and clearly indicate when you don't know something."
        )

        # RAG prompt template
        self.prompt_template = (
            "CONTEXT:\n"
            "{context}\n"
            "---------------------\n"
            "Based on the context information above, please answer the following question. "
            "If the context doesn't contain enough information to answer the question, or "
            "even if you know the answer, but it is not relevant to the provided context, "
            "clearly state that you don't know and explain what information is missing.\n\n"
            "QUESTION: {query}\n"
            "ANSWER: "
        )

    def _setup_llm(self):
        """Setup LLM based on provider configuration"""
        if self.provider == "gemini":
            return self._setup_gemini_llm()
        else:
            return self._setup_ollama_llm()

    def _setup_gemini_llm(self):
        """Setup Google Gemini LLM via CrewAI"""
        import os
        # Set API key for CrewAI to use
        api_key = get_google_api_key()
        if api_key:
            os.environ["GEMINI_API_KEY"] = api_key

        llm = LLM(
            model=f"gemini/{self.llm_model}",
            temperature=self.temperature
        )
        logger.info(f"Initialized Gemini LLM: {self.llm_model}")
        return llm

    def _setup_ollama_llm(self):
        """Setup Ollama LLM"""
        llm = LLM(
            model=f"ollama/{self.llm_model}",
            base_url=self.ollama_base_url,
            temperature=self.temperature
        )
        logger.info(f"Initialized Ollama LLM: {self.llm_model}")
        return llm

    def generate_context(self, query: str, top_k: Optional[int] = None):
        # Generate context from retrieval results
        return self.retriever.get_combined_context(query, top_k)

    def query(self, query: str, top_k: Optional[int] = None):
        # Generate context from retrieval
        context = self.generate_context(query, top_k)
        
        # Create prompt from template
        prompt = self.prompt_template.format(context=context, query=query)
        return self.llm.call(f"{self.system_message.content}\n\n{prompt}")

    def get_detailed_response(self, query: str, top_k: Optional[int] = None):
        # Get retrieval results with scores
        retrieval_results = self.retriever.search_with_scores(query, top_k)
        
        # Generate context
        context = self.retriever.get_combined_context(query, top_k)
        
        # Generate response
        response = self.query(query, top_k=top_k)
        
        return {
            "response": response,
            "context": context,
            "sources": retrieval_results,
            "query": query,
            "model": self.llm_model
        }

    def set_prompt_template(self, template: str):
        # Set custom prompt template
        self.prompt_template = template
        logger.info("Updated prompt template")

    def set_system_message(self, content: str):
        # Set custom system message
        self.system_message = ChatMessage(role="system", content=content)
        logger.info("Updated system message")