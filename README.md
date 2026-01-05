# AgenticRAG Assistant

A powerful Retrieval-Augmented Generation (RAG) assistant with agentic capabilities, combining document-based knowledge retrieval with intelligent web search fallback. Built with FastAPI, Next.js, CrewAI Flows, and Milvus vector database.

![Assistant Chat Interface](images/assistant_chat.png)

## 🌟 Features

- **Agentic RAG Workflow**: Intelligent routing system that evaluates RAG responses and performs web searches when needed
- **Multi-Provider LLM Support**: Works with Ollama (local) and Google Gemini
- **Vector Database**: Milvus-powered semantic search for document retrieval
- **Real-time Streaming**: Server-Sent Events (SSE) for streaming responses
- **Modern Frontend**: Next.js 14 with React and Tailwind CSS
- **PDF Processing**: Upload and process PDF documents for knowledge extraction
- **Web Search Fallback**: Automatic web search when document knowledge is insufficient

## 🏗️ Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Next.js       │────▶│   FastAPI       │────▶│   Milvus        │
│   Frontend      │◀────│   Backend       │◀────│   Vector DB     │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                               │
                               ▼
                        ┌─────────────────┐
                        │   CrewAI Flow   │
                        │   (Agentic RAG) │
                        └─────────────────┘
                               │
               ┌───────────────┼───────────────┐
               ▼               ▼               ▼
        ┌───────────┐   ┌───────────┐   ┌───────────┐
        │ Retriever │   │ Evaluator │   │ Web Search│
        └───────────┘   └───────────┘   └───────────┘
```

## 📋 Prerequisites

- Python 3.12+
- Node.js 18+
- Docker & Docker Compose
- [Ollama](https://ollama.ai/) (for local LLM) or Google Gemini API key

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/agenticrag-assistant.git
cd agenticrag-assistant
```

### 2. Start Milvus Vector Database

```bash
docker-compose up -d
```

This starts:
- **Milvus Standalone** (port 19530) - Vector database
- **etcd** - Metadata storage
- **MinIO** (ports 9000, 9001) - Object storage
- **Attu WebUI** (port 9094) - Milvus management interface

![Milvus Vector Database](images/milvus_vector_db.png)

### 3. Set Up Backend

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows
.\venv\Scripts\activate
# Linux/Mac
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file in the project root:

```env
# LLM Provider Configuration
LLM_PROVIDER=gemini          # Options: gemini, ollama
LLM_MODEL=gemini-3-pro-preview

# API Keys
GOOGLE_API_KEY=your_google_api_key_here
# OLLAMA_API_KEY=optional_for_ollama

# Ollama Configuration (if using Ollama)
OLLAMA_BASE_URL=http://localhost:11434

# Embedding Configuration
EMBEDDING_PROVIDER=gemini
EMBEDDING_MODEL=gemini-embedding-exp-03-07
VECTOR_DIM=3072

# Retrieval Configuration
TOP_K=5
BATCH_SIZE=512

# Milvus Configuration
MILVUS_URI=http://localhost:19530
COLLECTION_NAME=agent_rag_collection_

# LLM Settings
LLM_TEMPERATURE=0.6
LLM_MAX_TOKENS=1000
```

### 5. Start the Backend

```bash
# Option 1: Using Python script
python run_api.py

# Option 2: Using batch file (Windows)
run_api.bat
```

The API will be available at `http://localhost:8000`

### 6. Set Up Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will be available at `http://localhost:3000`

## 📁 Project Structure

```
agenticrag-assistant/
├── backend/
│   ├── api/
│   │   └── main.py              # FastAPI application
│   ├── config/
│   │   └── config.py            # Configuration management
│   └── src/
│       ├── embeddings/          # Embedding generation
│       ├── generation/          # RAG response generation
│       ├── indexing/            # Milvus vector indexing
│       ├── retrieval/           # Document retrieval
│       ├── tools/               # Custom tools (web search)
│       └── workflows/           # CrewAI agentic workflow
├── frontend/
│   └── src/
│       ├── app/                 # Next.js app router
│       ├── components/          # React components
│       ├── hooks/               # Custom React hooks
│       └── lib/                 # Utility functions
├── volumes/                     # Docker volumes for Milvus
├── docker-compose.yml           # Docker services configuration
├── requirements.txt             # Python dependencies
└── run_api.py                   # Backend startup script
```

## 🔧 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/upload` | Upload PDF document for processing |
| `POST` | `/query` | Submit a query (streaming response) |
| `GET` | `/sessions/{session_id}` | Get session information |
| `DELETE` | `/sessions/{session_id}` | Delete a session |
| `GET` | `/health` | Health check endpoint |
| `GET` | `/models` | List available models |

## 🤖 Agentic Workflow

The AgenticRAG workflow uses CrewAI Flows to implement an intelligent routing system:

1. **Retrieve**: Fetches relevant documents from Milvus vector database
2. **Generate**: Creates initial RAG response using retrieved context
3. **Evaluate**: Assesses response quality (GOOD/BAD routing)
4. **Web Search** (if needed): Performs web search for additional information
5. **Synthesize**: Combines RAG and web search results into final answer

## 🛠️ Configuration Options

### LLM Providers

**Google Gemini:**
```env
LLM_PROVIDER=gemini
LLM_MODEL=gemini-3-pro-preview
GOOGLE_API_KEY=your_api_key
```

**Ollama (Local):**
```env
LLM_PROVIDER=ollama
LLM_MODEL=llama3.2
OLLAMA_BASE_URL=http://localhost:11434
```

### Embedding Providers

**Google Gemini:**
```env
EMBEDDING_PROVIDER=gemini
EMBEDDING_MODEL=gemini-embedding-exp-03-07
VECTOR_DIM=3072
```

**HuggingFace (Local):**
```env
EMBEDDING_PROVIDER=huggingface
EMBEDDING_MODEL=BAAI/bge-large-en-v1.5
VECTOR_DIM=1024
```

## 🐳 Docker Services

| Service | Port | Description |
|---------|------|-------------|
| Milvus Standalone | 19530 | Vector database |
| Milvus Health | 9091 | Health check endpoint |
| MinIO | 9000 | Object storage API |
| MinIO Console | 9001 | MinIO web interface |
| Attu (Milvus WebUI) | 9094 | Milvus management UI |

## 📦 Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **CrewAI Flows** - Agentic workflow orchestration
- **Milvus** - Vector database for semantic search
- **LangChain** - LLM integration utilities
- **PyPDF** - PDF document processing

### Frontend
- **Next.js 14** - React framework with App Router
- **React 18** - UI library
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Icon library
- **React Markdown** - Markdown rendering

## 🔍 Usage Example

1. **Upload a Document**: Click the upload button and select a PDF file
2. **Wait for Processing**: The system will extract text, create embeddings, and index in Milvus
3. **Ask Questions**: Type your question about the document
4. **Get Intelligent Answers**: The system retrieves relevant context, generates an answer, and performs web search if needed

## 🧪 Development

### Running Tests

```bash
# Backend tests
python -m pytest backend/tests/

# Frontend tests
cd frontend && npm test
```

### Code Formatting

```bash
# Python (Black)
black backend/

# TypeScript (Prettier)
cd frontend && npm run format
```

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 🙏 Acknowledgements
Mansoor Ali Syed -  mansoor.ali@live.com