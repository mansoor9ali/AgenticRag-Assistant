"""
FastAPI backend for AgenticRAG application.
Wraps existing backend logic and provides REST API + SSE streaming.
"""
import os
import sys
import uuid
import asyncio
import io
from contextlib import redirect_stdout
from typing import Optional, Dict, Any
import tempfile
import json

# Disable CrewAI telemetry
os.environ["CREWAI_TELEMETRY_OPT_OUT"] = "true"
os.environ["OTEL_SDK_DISABLED"] = "true"

import nest_asyncio
nest_asyncio.apply()

from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel
import requests

# Add project root to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from dotenv import load_dotenv
load_dotenv()

from backend.src.embeddings.embed_data import EmbedData
from backend.src.indexing.milvus_vdb import MilvusVDB
from backend.src.retrieval.retriever import Retriever
from backend.src.generation.rag import RAG
from backend.src.workflows.agenticrag_workflow import AgenticRAGWorkflow
from pypdf import PdfReader
from backend.config.config import (
    get_embedding_model, get_batch_size, get_collection_name,
    get_vector_dim, get_milvus_db_path, get_top_k,
    get_llm_model, get_temperature, get_max_tokens,
    get_ollama_base_url, get_ollama_api_key
)

app = FastAPI(
    title="AgenticRAG API",
    description="API for Agentic RAG Assistant",
    version="1.0.0"
)

# CORS middleware for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session storage
sessions: Dict[str, Dict[str, Any]] = {}


class QueryRequest(BaseModel):
    query: str
    session_id: str


class ConfigRequest(BaseModel):
    model: Optional[str] = None


def load_and_split_pdf(file_path: str, chunk_size: int = 512, chunk_overlap: int = 50):
    """Load and split PDF into chunks."""
    try:
        reader = PdfReader(file_path)
        full_text_parts = []
        for page in reader.pages:
            text = page.extract_text() or ""
            if text:
                full_text_parts.append(text)
        full_text = "\n".join(full_text_parts)

        words = full_text.split()
        chunks = []
        i = 0
        step = max(1, chunk_size - chunk_overlap)
        while i < len(words):
            segment = words[i : i + chunk_size]
            chunks.append(" ".join(segment))
            i += step
        return [c for c in chunks if c.strip()]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error loading PDF: {e}")


def initialize_workflow(file_path: str, session_id: str):
    """Initialize the RAG workflow for a given document."""
    try:
        # Step 1: Load and split document
        text_chunks = load_and_split_pdf(file_path)

        if not text_chunks:
            raise HTTPException(status_code=400, detail="No text extracted from PDF")

        # Step 2: Create embeddings
        embed_data = EmbedData(
            embed_model_name=get_embedding_model(),
            batch_size=get_batch_size()
        )
        embed_data.embed(text_chunks)

        # Step 3: Setup vector database
        collection_name = f"{get_collection_name()}_{session_id}"

        vector_db = MilvusVDB(
            collection_name=collection_name,
            vector_dim=get_vector_dim(),
            batch_size=get_batch_size(),
            db_file=f"{get_milvus_db_path()}_{session_id}.db"
        )

        vector_db.initialize_client()
        vector_db.create_collection()
        vector_db.ingest_data(embed_data)

        # Step 4: Setup retrieval
        retriever = Retriever(
            vector_db=vector_db,
            embed_data=embed_data,
            top_k=get_top_k()
        )

        # Step 5: Setup RAG system
        rag_system = RAG(
            retriever=retriever,
            llm_model=get_llm_model(),
            temperature=get_temperature(),
            max_tokens=get_max_tokens()
        )

        # Step 6: Setup workflow
        workflow = AgenticRAGWorkflow(
            retriever=retriever,
            rag_system=rag_system,
            ollama_api_key=get_ollama_api_key()
        )

        return {
            "workflow": workflow,
            "retriever": retriever,
            "vector_db": vector_db,
            "chunk_count": len(text_chunks)
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error initializing workflow: {e}")


@app.get("/")
async def root():
    """Health check endpoint."""
    return {"status": "ok", "message": "AgenticRAG API is running"}


@app.get("/api/health")
async def health_check():
    """Check API and Ollama health."""
    ollama_status = "disconnected"
    ollama_models = []

    try:
        response = requests.get(f"{get_ollama_base_url()}/api/tags", timeout=5)
        if response.status_code == 200:
            ollama_status = "connected"
            models = response.json().get("models", [])
            ollama_models = [m.get("name", "") for m in models]
    except Exception:
        pass

    return {
        "api_status": "ok",
        "ollama_status": ollama_status,
        "ollama_models": ollama_models,
        "default_model": get_llm_model()
    }


@app.post("/api/upload")
async def upload_document(file: UploadFile = File(...)):
    """Upload a PDF document and initialize the workflow."""
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    session_id = str(uuid.uuid4())[:8]

    # Save uploaded file temporarily
    with tempfile.NamedTemporaryFile(delete=False, suffix='.pdf') as tmp_file:
        content = await file.read()
        tmp_file.write(content)
        tmp_path = tmp_file.name

    try:
        # Initialize workflow
        result = initialize_workflow(tmp_path, session_id)

        # Store session
        sessions[session_id] = {
            "workflow": result["workflow"],
            "retriever": result["retriever"],
            "vector_db": result["vector_db"],
            "filename": file.filename,
            "messages": [],
            "workflow_logs": []
        }

        return {
            "session_id": session_id,
            "filename": file.filename,
            "chunk_count": result["chunk_count"],
            "status": "ready"
        }
    finally:
        # Clean up temp file
        os.unlink(tmp_path)


@app.post("/api/query")
async def query_document(request: QueryRequest):
    """Query the document and get a response with workflow logs."""
    session_id = request.session_id
    query = request.query

    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found. Please upload a document first.")

    session = sessions[session_id]
    workflow = session["workflow"]
    retriever = session["retriever"]

    # Capture workflow logs
    log_buffer = io.StringIO()

    try:
        with redirect_stdout(log_buffer):
            result = await workflow.run_workflow(query)

        logs = log_buffer.getvalue()

        # Get citations
        citations = []
        try:
            citation_data = retriever.get_citations(query, top_k=get_top_k(), snippet_chars=300)
            if citation_data:
                citations = citation_data
        except Exception:
            pass

        # Store message in session
        message_index = len(session["messages"])
        session["messages"].append({
            "role": "user",
            "content": query,
            "log_index": message_index
        })
        session["workflow_logs"].append(logs)

        # Prepare response
        if isinstance(result, dict) and "answer" in result:
            answer = result["answer"]
            web_search_used = result.get("web_search_used", False)
        else:
            answer = str(result)
            web_search_used = False

        session["messages"].append({
            "role": "assistant",
            "content": answer
        })

        return {
            "answer": answer,
            "web_search_used": web_search_used,
            "citations": citations,
            "workflow_logs": logs,
            "message_index": message_index
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing query: {e}")


@app.get("/api/query/stream")
async def query_document_stream(session_id: str, query: str):
    """Stream query response with real-time workflow logs via SSE."""
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    session = sessions[session_id]
    workflow = session["workflow"]
    retriever = session["retriever"]

    async def event_generator():
        log_buffer = io.StringIO()

        try:
            # Send start event
            yield f"data: {json.dumps({'type': 'start', 'message': 'Processing query...'})}\n\n"

            # Run workflow with log capture
            with redirect_stdout(log_buffer):
                result = await workflow.run_workflow(query)

            logs = log_buffer.getvalue()

            # Send logs event
            yield f"data: {json.dumps({'type': 'logs', 'content': logs})}\n\n"

            # Get citations
            citations = []
            try:
                citation_data = retriever.get_citations(query, top_k=get_top_k(), snippet_chars=300)
                if citation_data:
                    citations = citation_data
            except Exception:
                pass

            # Prepare response
            if isinstance(result, dict) and "answer" in result:
                answer = result["answer"]
                web_search_used = result.get("web_search_used", False)
            else:
                answer = str(result)
                web_search_used = False

            # Store in session
            message_index = len(session["messages"])
            session["messages"].append({"role": "user", "content": query, "log_index": message_index})
            session["workflow_logs"].append(logs)
            session["messages"].append({"role": "assistant", "content": answer})

            # Stream answer word by word
            words = answer.split()
            for i, word in enumerate(words):
                yield f"data: {json.dumps({'type': 'token', 'content': word + ' '})}\n\n"
                await asyncio.sleep(0.03)

            # Send final result
            yield f"data: {json.dumps({'type': 'done', 'answer': answer, 'web_search_used': web_search_used, 'citations': citations})}\n\n"

        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        }
    )


@app.get("/api/session/{session_id}")
async def get_session(session_id: str):
    """Get session info and chat history."""
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    session = sessions[session_id]
    return {
        "session_id": session_id,
        "filename": session.get("filename"),
        "messages": session.get("messages", []),
        "workflow_logs": session.get("workflow_logs", [])
    }


@app.delete("/api/session/{session_id}")
async def delete_session(session_id: str):
    """Delete a session and cleanup resources."""
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    session = sessions[session_id]

    # Cleanup vector database
    try:
        if session.get("vector_db"):
            session["vector_db"].close()
    except Exception:
        pass

    del sessions[session_id]
    return {"status": "deleted", "session_id": session_id}


@app.get("/api/sessions")
async def list_sessions():
    """List all active sessions."""
    return {
        "sessions": [
            {
                "session_id": sid,
                "filename": s.get("filename"),
                "message_count": len(s.get("messages", []))
            }
            for sid, s in sessions.items()
        ]
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
