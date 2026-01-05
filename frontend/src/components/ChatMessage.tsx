'use client';

import React from 'react';
import { User, Bot, Globe, FileText, Copy, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Message, Citation } from '@/hooks/useChat';
import { WorkflowLogs } from './WorkflowLogs';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';

// Code block component with copy functionality
function CodeBlock({ children, className, ...props }: React.HTMLAttributes<HTMLElement>) {
  const [copied, setCopied] = React.useState(false);
  const codeRef = React.useRef<HTMLElement>(null);

  const handleCopy = async () => {
    const code = codeRef.current?.textContent || '';
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group">
      <button
        onClick={handleCopy}
        className="absolute right-2 top-2 p-1.5 rounded-md bg-gray-700 hover:bg-gray-600 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity"
        title="Copy code"
      >
        {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
      </button>
      <code ref={codeRef} className={className} {...props}>
        {children}
      </code>
    </div>
  );
}

interface ChatMessageProps {
  message: Message;
  workflowLogs?: string;
  citations?: Citation[];
  webSearchUsed?: boolean;
  isStreaming?: boolean;
  streamingContent?: string;
}

export function ChatMessage({
  message,
  workflowLogs,
  citations,
  webSearchUsed,
  isStreaming,
  streamingContent,
}: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div className={cn('flex gap-4 p-4 message-enter', isUser ? 'bg-gray-50' : 'bg-white')}>
      {/* Avatar */}
      <div
        className={cn(
          'flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center',
          isUser ? 'bg-primary text-white' : 'bg-gradient-to-br from-purple-500 to-blue-500 text-white'
        )}
      >
        {isUser ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-semibold text-gray-900">
            {isUser ? 'You' : 'Assistant'}
          </span>
          <span className="text-xs text-gray-400">
            {message.timestamp.toLocaleTimeString()}
          </span>
        </div>

        {/* Message content */}
        <div className="prose prose-sm max-w-none text-gray-700 prose-headings:text-gray-900 prose-code:text-purple-600 prose-code:bg-gray-100 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-pre:bg-gray-900 prose-pre:text-gray-100">
          {isStreaming ? (
            <p>
              {streamingContent}
              <span className="typing-cursor">|</span>
            </p>
          ) : isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeHighlight]}
              components={{
                code({ node, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  const isInline = !match && !className;

                  if (isInline) {
                    return (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    );
                  }

                  return (
                    <CodeBlock className={className} {...props}>
                      {children}
                    </CodeBlock>
                  );
                },
                // Custom table styling
                table({ children }) {
                  return (
                    <div className="overflow-x-auto my-4">
                      <table className="min-w-full divide-y divide-gray-200 border border-gray-200 rounded-lg">
                        {children}
                      </table>
                    </div>
                  );
                },
                th({ children }) {
                  return (
                    <th className="px-4 py-2 bg-gray-50 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      {children}
                    </th>
                  );
                },
                td({ children }) {
                  return (
                    <td className="px-4 py-2 text-sm text-gray-700 border-t border-gray-100">
                      {children}
                    </td>
                  );
                },
                // Custom list styling
                ul({ children }) {
                  return <ul className="list-disc list-inside space-y-1 my-2">{children}</ul>;
                },
                ol({ children }) {
                  return <ol className="list-decimal list-inside space-y-1 my-2">{children}</ol>;
                },
                // Custom blockquote styling
                blockquote({ children }) {
                  return (
                    <blockquote className="border-l-4 border-purple-500 pl-4 py-2 my-4 bg-purple-50 rounded-r-lg italic text-gray-700">
                      {children}
                    </blockquote>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          )}
        </div>

        {/* Source indicator */}
        {!isUser && !isStreaming && (
          <div className="mt-3">
            {webSearchUsed ? (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm">
                <Globe className="w-4 h-4" />
                <span>Response includes web search results</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-sm">
                <FileText className="w-4 h-4" />
                <span>Based on your document</span>
              </div>
            )}
          </div>
        )}

        {/* Citations */}
        {!isUser && citations && citations.length > 0 && !isStreaming && (
          <Citations citations={citations} />
        )}

        {/* Workflow logs - show for user messages that triggered a query */}
        {isUser && workflowLogs && (
          <WorkflowLogs logs={workflowLogs} />
        )}
      </div>
    </div>
  );
}

interface CitationsProps {
  citations: Citation[];
}

function Citations({ citations }: CitationsProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);

  return (
    <div className="mt-3">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
      >
        <FileText className="w-4 h-4" />
        <span>Citations ({citations.length})</span>
      </button>

      {isExpanded && (
        <div className="mt-2 space-y-2">
          {citations.map((citation, index) => (
            <div
              key={index}
              className="p-3 bg-gray-50 rounded-lg border border-gray-100"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-medium text-gray-500">
                  [{citation.rank}]
                </span>
                <span className="text-xs text-gray-400">
                  Score: {typeof citation.score === 'number' ? citation.score.toFixed(3) : citation.score}
                </span>
                <span className="text-xs text-gray-400">
                  ID: {citation.node_id}
                </span>
              </div>
              {citation.snippet && (
                <pre className="text-xs text-gray-600 bg-white p-2 rounded border overflow-x-auto">
                  {citation.snippet}
                </pre>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
