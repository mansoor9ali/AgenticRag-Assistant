'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Scale, MessageSquare, Zap } from 'lucide-react';
import { Sidebar } from '@/components/Sidebar';
import { ChatMessage } from '@/components/ChatMessage';
import { ChatInput } from '@/components/ChatInput';
import { LiveLogs } from '@/components/WorkflowLogs';
import { useChat, Citation } from '@/hooks/useChat';

export default function Home() {
  const {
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
  } = useChat();

  const [isUploading, setIsUploading] = useState(false);
  const [latestCitations, setLatestCitations] = useState<Citation[]>([]);
  const [latestWebSearchUsed, setLatestWebSearchUsed] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent, currentLogs]);

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    try {
      await uploadDocument(file);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSendMessage = async (query: string) => {
    try {
      const result = await sendMessage(query);
      setLatestCitations(result.citations);
      setLatestWebSearchUsed(result.webSearchUsed);
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar
        session={session}
        onUpload={handleUpload}
        onClearChat={clearChat}
        onDeleteSession={deleteSession}
        isUploading={isUploading}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-blue-600 rounded-lg flex items-center justify-center">
                <Scale className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  AgenticRAG Assistant
                </h1>
                <p className="text-sm text-gray-500">
                  AI-powered document analysis with agentic workflows
                </p>
              </div>
            </div>

            {/* Status indicator */}
            {session ? (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-sm">
                <span className="status-dot status-connected" />
                <span>Ready</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm">
                <Zap className="w-4 h-4" />
                <span>Upload a document to start</span>
              </div>
            )}
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center max-w-md mx-auto px-4">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageSquare className="w-8 h-8 text-gray-400" />
                </div>
                <h2 className="text-xl font-semibold text-gray-700 mb-2">
                  {session ? 'Ready to chat!' : 'Welcome to AgenticRAG'}
                </h2>
                <p className="text-gray-500">
                  {session
                    ? `Your document "${session.filename}" is loaded. Ask questions about it below.`
                    : 'Upload a PDF document using the sidebar to get started with AI-powered document analysis.'}
                </p>

                {session && (
                  <div className="mt-6 space-y-2">
                    <p className="text-sm text-gray-400">Try asking:</p>
                    <div className="flex flex-wrap gap-2 justify-center">
                      {[
                        'What is this document about?',
                        'Summarize the key points',
                        'What are the main conclusions?',
                      ].map((q, i) => (
                        <button
                          key={i}
                          onClick={() => handleSendMessage(q)}
                          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full text-sm transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {messages.map((message, index) => {
                const isLastAssistant =
                  message.role === 'assistant' &&
                  index === messages.length - 1;

                return (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    workflowLogs={
                      message.role === 'user' && message.logIndex !== undefined
                        ? workflowLogs[message.logIndex]
                        : undefined
                    }
                    citations={isLastAssistant ? latestCitations : undefined}
                    webSearchUsed={isLastAssistant ? latestWebSearchUsed : undefined}
                  />
                );
              })}

              {/* Streaming response */}
              {isStreaming && streamingContent && (
                <ChatMessage
                  message={{
                    id: 'streaming',
                    role: 'assistant',
                    content: '',
                    timestamp: new Date(),
                  }}
                  isStreaming={true}
                  streamingContent={streamingContent}
                />
              )}

              {/* Live logs during processing */}
              {isLoading && (
                <div className="p-4">
                  <LiveLogs logs={currentLogs} isActive={isLoading} />
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Chat Input */}
        <ChatInput
          onSend={handleSendMessage}
          onCancel={cancelQuery}
          isLoading={isLoading}
          isDisabled={!session}
        />
      </div>
    </div>
  );
}
