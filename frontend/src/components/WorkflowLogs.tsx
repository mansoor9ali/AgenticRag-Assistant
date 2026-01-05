'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Terminal } from 'lucide-react';
import { ansiToHtml, cn } from '@/lib/utils';

interface WorkflowLogsProps {
  logs: string;
  title?: string;
  defaultExpanded?: boolean;
}

export function WorkflowLogs({ logs, title = 'Workflow Execution Details', defaultExpanded = false }: WorkflowLogsProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  if (!logs || !logs.trim()) {
    return null;
  }

  return (
    <div className="mt-3 border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center gap-2 px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        {isExpanded ? (
          <ChevronDown className="w-4 h-4 text-gray-500" />
        ) : (
          <ChevronRight className="w-4 h-4 text-gray-500" />
        )}
        <Terminal className="w-4 h-4 text-primary" />
        <span className="text-sm font-medium text-gray-700">{title}</span>
        <span className="ml-auto text-xs text-gray-400">
          {isExpanded ? 'Click to collapse' : 'Click to expand'}
        </span>
      </button>

      <div
        className={cn(
          'overflow-hidden transition-all duration-300',
          isExpanded ? 'max-h-[500px]' : 'max-h-0'
        )}
      >
        <div className="workflow-logs overflow-auto max-h-[500px]">
          <div
            dangerouslySetInnerHTML={{ __html: ansiToHtml(logs) }}
          />
        </div>
      </div>
    </div>
  );
}

// Live logs component for streaming
interface LiveLogsProps {
  logs: string;
  isActive: boolean;
}

export function LiveLogs({ logs, isActive }: LiveLogsProps) {
  if (!logs && !isActive) {
    return null;
  }

  return (
    <div className="mt-3 border border-blue-200 rounded-lg overflow-hidden bg-white shadow-sm">
      <div className="flex items-center gap-2 px-4 py-3 bg-blue-50">
        <Terminal className="w-4 h-4 text-blue-600" />
        <span className="text-sm font-medium text-blue-700">Live Execution</span>
        {isActive && (
          <span className="ml-auto flex items-center gap-1">
            <span className="status-dot status-loading" />
            <span className="text-xs text-blue-500">Processing...</span>
          </span>
        )}
      </div>

      <div className="workflow-logs overflow-auto max-h-[400px]">
        {logs ? (
          <div dangerouslySetInnerHTML={{ __html: ansiToHtml(logs) }} />
        ) : (
          <div className="text-gray-400 italic">Waiting for logs...</div>
        )}
      </div>
    </div>
  );
}
