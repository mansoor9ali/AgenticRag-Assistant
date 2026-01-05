import { useState, useCallback, useRef } from 'react';
import { API_BASE_URL } from '@/lib/utils';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  logIndex?: number;
}

export interface Citation {
  rank: number;
  score: number;
  node_id: string;
  snippet: string;
}

export interface QueryResult {
  answer: string;
  webSearchUsed: boolean;
  citations: Citation[];
  workflowLogs: string;
}

export interface Session {
  sessionId: string;
  filename: string;
  chunkCount: number;
}

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [workflowLogs, setWorkflowLogs] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [currentLogs, setCurrentLogs] = useState<string>('');
  const [streamingContent, setStreamingContent] = useState<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);

  const uploadDocument = useCallback(async (file: File): Promise<Session> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/api/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to upload document');
    }

    const data = await response.json();
    const newSession: Session = {
      sessionId: data.session_id,
      filename: data.filename,
      chunkCount: data.chunk_count,
    };

    setSession(newSession);
    setMessages([]);
    setWorkflowLogs([]);
    return newSession;
  }, []);

  const sendMessage = useCallback(async (query: string): Promise<QueryResult> => {
    if (!session) {
      throw new Error('No session. Please upload a document first.');
    }

    // Add user message
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date(),
      logIndex: workflowLogs.length,
    };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setStreamingContent('');
    setCurrentLogs('');

    try {
      // Use streaming endpoint
      setIsStreaming(true);
      abortControllerRef.current = new AbortController();

      const response = await fetch(
        `${API_BASE_URL}/api/query/stream?session_id=${encodeURIComponent(session.sessionId)}&query=${encodeURIComponent(query)}`,
        { signal: abortControllerRef.current.signal }
      );

      if (!response.ok) {
        throw new Error('Failed to query document');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      let answer = '';
      let webSearchUsed = false;
      let citations: Citation[] = [];
      let logs = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));

                switch (data.type) {
                  case 'start':
                    // Query started
                    break;
                  case 'logs':
                    logs = data.content;
                    setCurrentLogs(data.content);
                    break;
                  case 'token':
                    setStreamingContent(prev => prev + data.content);
                    break;
                  case 'done':
                    answer = data.answer;
                    webSearchUsed = data.web_search_used;
                    citations = data.citations || [];
                    break;
                  case 'error':
                    throw new Error(data.message);
                }
              } catch (e) {
                // Skip invalid JSON
              }
            }
          }
        }
      }

      // Store logs
      setWorkflowLogs(prev => [...prev, logs]);

      // Add assistant message
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: answer,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);

      return {
        answer,
        webSearchUsed,
        citations,
        workflowLogs: logs,
      };
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
      setStreamingContent('');
      abortControllerRef.current = null;
    }
  }, [session, workflowLogs.length]);

  const clearChat = useCallback(() => {
    setMessages([]);
    setWorkflowLogs([]);
    setCurrentLogs('');
  }, []);

  const deleteSession = useCallback(async () => {
    if (!session) return;

    try {
      await fetch(`${API_BASE_URL}/api/session/${session.sessionId}`, {
        method: 'DELETE',
      });
    } catch (e) {
      // Ignore cleanup errors
    }

    setSession(null);
    setMessages([]);
    setWorkflowLogs([]);
  }, [session]);

  const cancelQuery = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  return {
    messages,
    workflowLogs,
    isLoading,
    isStreaming,
    session,
    currentLogs,
    streamingContent,
    uploadDocument,
    sendMessage,
    clearChat,
    deleteSession,
    cancelQuery,
  };
}
