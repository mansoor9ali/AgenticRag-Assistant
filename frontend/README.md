# AgenticRAG Frontend

A modern Next.js frontend for the AgenticRAG Assistant application.

## Features

- **Real-time Workflow Logs**: View agentic RAG execution details with ANSI color support
- **PDF Document Upload**: Drag-and-drop or click to upload documents
- **Streaming Responses**: Real-time streaming of AI responses via SSE
- **Citations Display**: View source citations with similarity scores
- **System Status**: Monitor API and Ollama connection status
- **Session Management**: Multiple document sessions support

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Backend API running on port 8000

### Installation

```bash
cd frontend
npm install
```

### Configuration

Create a `.env.local` file:

```bash
cp .env.local.example .env.local
```

Default configuration:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

## Architecture

```
src/
├── app/
│   ├── globals.css      # Global styles + ANSI color classes
│   ├── layout.tsx       # Root layout
│   └── page.tsx         # Main chat page
├── components/
│   ├── ChatInput.tsx    # Message input with send/cancel
│   ├── ChatMessage.tsx  # Message display with citations
│   ├── FileUpload.tsx   # PDF upload component
│   ├── Sidebar.tsx      # Configuration sidebar
│   └── WorkflowLogs.tsx # Collapsible logs with ANSI support
├── hooks/
│   └── useChat.ts       # Chat state management + SSE
└── lib/
    └── utils.ts         # Utilities + ANSI to HTML converter
```

## Key Components

### WorkflowLogs
Displays agentic workflow execution details with ANSI color support, similar to the Streamlit implementation.

### useChat Hook
Manages:
- Document upload and session creation
- Message sending with SSE streaming
- Workflow log capture
- Session cleanup

## Tech Stack

- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Lucide React** - Icons
- **Server-Sent Events** - Real-time streaming
