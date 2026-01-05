from typing import Type
from pydantic import BaseModel, Field
from crewai.tools import BaseTool
import os
from dotenv import load_dotenv
from ollama import Client

load_dotenv()




class OllamaSearchInput(BaseModel):
    """Input schema for Ollama web search tool"""
    query: str = Field(..., min_length=1, description="The search query to look up on the web.")
    limit: int = Field(3, ge=1, le=10, description="Maximum number of results to fetch.")

class OllamaSearchTool(BaseTool):
    name: str = "Ollama Web Search"
    description: str = (
        "Search the web using Ollama and return a concise list of results "
        "(title, URL, and short description snippet)."
    )
    args_schema: Type[BaseModel] = OllamaSearchInput

    def _run(self, query: str, limit: int = 3) -> str:
        #api_key = settings.Ollama_api_key or os.getenv("Ollama_API_KEY")
        # Configure Ollama client with API key for web search
        _ollama_api_key = os.getenv('OLLAMA_API_KEY')
        if not _ollama_api_key:
            return "Web search unavailable - API not configured."

        try:
            _ollama_client = Client(
                host='https://api.ollama.com',
                headers={'Authorization': f'Bearer {_ollama_api_key}'} if _ollama_api_key else {}
            )


            response = _ollama_client.web_search(query=query,max_results=limit)
            #results_list = getattr(response, "data", None)
            results_list = response.results

            if not isinstance(results_list, list) or not results_list:
                return "No relevant web search results found."

            search_contents= []
            for result in results_list:
                if not isinstance(result, dict):
                    continue
                url = result.get("url", "No URL")
                title = result.get("title", "No title")
                description = (result.get("description") or "").strip()
                snippet = description[:1000] if description else "[no description available]"
                search_contents.append(f"Title: {title}\nURL: {url}\nContent: {snippet}")

            return "\n\n---\n\n".join(search_contents) if search_contents else "No relevant web search results found."
        except Exception as e:
            return f"Web search unavailable due to technical issues: {e}"
