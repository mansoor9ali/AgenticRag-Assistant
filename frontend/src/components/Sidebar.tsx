'use client';

import React, { useEffect, useState } from 'react';
import {
  Settings,
  CheckCircle,
  XCircle,
  Loader2,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { FileUpload } from './FileUpload';
import { API_BASE_URL } from '@/lib/utils';
import { Session } from '@/hooks/useChat';

interface HealthStatus {
  apiStatus: 'ok' | 'error';
  ollamaStatus: 'connected' | 'disconnected';
  ollamaModels: string[];
  defaultModel: string;
}

interface SidebarProps {
  session: Session | null;
  onUpload: (file: File) => Promise<void>;
  onClearChat: () => void;
  onDeleteSession: () => void;
  isUploading: boolean;
}

export function Sidebar({
  session,
  onUpload,
  onClearChat,
  onDeleteSession,
  isUploading,
}: SidebarProps) {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);

  const checkHealth = async () => {
    setIsCheckingHealth(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/health`);
      if (response.ok) {
        const data = await response.json();
        setHealth({
          apiStatus: data.api_status,
          ollamaStatus: data.ollama_status,
          ollamaModels: data.ollama_models,
          defaultModel: data.default_model,
        });
      } else {
        setHealth({
          apiStatus: 'error',
          ollamaStatus: 'disconnected',
          ollamaModels: [],
          defaultModel: '',
        });
      }
    } catch (e) {
      setHealth({
        apiStatus: 'error',
        ollamaStatus: 'disconnected',
        ollamaModels: [],
        defaultModel: '',
      });
    } finally {
      setIsCheckingHealth(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          Configuration
        </h2>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Connection Status */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-700">System Status</h3>

          <div className="space-y-2">
            {/* API Status */}
            <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
              <span className="text-sm text-gray-600">Backend API Server</span>
              {isCheckingHealth ? (
                <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
              ) : health?.apiStatus === 'ok' ? (
                <span className="flex items-center gap-1 text-green-600 text-sm">
                  <span className="status-dot status-connected" />
                  Connected
                </span>
              ) : (
                <span className="flex items-center gap-1 text-red-600 text-sm">
                  <span className="status-dot status-disconnected" />
                  Disconnected
                </span>
              )}
            </div>

            {/* Ollama Status */}
            <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
              <span className="text-sm text-gray-600">Ollama Web Search</span>
              {isCheckingHealth ? (
                <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
              ) : health?.ollamaStatus === 'connected' ? (
                <span className="flex items-center gap-1 text-green-600 text-sm">
                  <span className="status-dot status-connected" />
                  Connected
                </span>
              ) : (
                <span className="flex items-center gap-1 text-red-600 text-sm">
                  <span className="status-dot status-disconnected" />
                  Disconnected
                </span>
              )}
            </div>

            {/* Model Info */}
            {health?.defaultModel && (
              <div className="p-2 bg-gray-50 rounded-lg">
                <span className="text-xs text-gray-500">Active Model</span>
                <p className="text-sm font-medium text-gray-700 truncate">
                  {health.defaultModel}
                </p>
              </div>
            )}

            <button
              onClick={checkHealth}
              disabled={isCheckingHealth}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isCheckingHealth ? 'animate-spin' : ''}`} />
              Refresh Status
            </button>
          </div>
        </div>

        {/* Divider */}
        <hr className="border-gray-200" />

        {/* File Upload */}
        <FileUpload
          onUpload={onUpload}
          isUploading={isUploading}
          uploadedFile={
            session ? { name: session.filename, chunkCount: session.chunkCount } : null
          }
        />

        {/* Session Info */}
        {session && (
          <>
            <hr className="border-gray-200" />
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-700">Session</h3>
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">Session ID</p>
                <p className="text-sm font-mono text-gray-700">{session.sessionId}</p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-4 border-t border-gray-200 space-y-2">
        <button
          onClick={onClearChat}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Clear Chat
        </button>

        {session && (
          <button
            onClick={onDeleteSession}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Delete Session
          </button>
        )}
      </div>
    </div>
  );
}
