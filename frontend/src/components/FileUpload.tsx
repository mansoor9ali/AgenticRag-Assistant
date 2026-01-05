'use client';

import React, { useCallback, useState } from 'react';
import { Upload, FileText, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { cn, formatFileSize } from '@/lib/utils';

interface FileUploadProps {
  onUpload: (file: File) => Promise<void>;
  isUploading: boolean;
  uploadedFile?: { name: string; chunkCount: number } | null;
}

export function FileUpload({ onUpload, isUploading, uploadedFile }: FileUploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      setError(null);

      const file = e.dataTransfer.files[0];
      if (file && file.type === 'application/pdf') {
        try {
          await onUpload(file);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Upload failed');
        }
      } else {
        setError('Please upload a PDF file');
      }
    },
    [onUpload]
  );

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      setError(null);
      const file = e.target.files?.[0];
      if (file) {
        if (file.type === 'application/pdf') {
          try {
            await onUpload(file);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Upload failed');
          }
        } else {
          setError('Please upload a PDF file');
        }
      }
    },
    [onUpload]
  );

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
        <FileText className="w-4 h-4" />
        Upload Document
      </h3>

      {/* Upload area */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        className={cn(
          'border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer',
          dragOver
            ? 'border-primary bg-primary/5'
            : 'border-gray-300 hover:border-primary hover:bg-gray-50',
          isUploading && 'pointer-events-none opacity-60'
        )}
      >
        <input
          type="file"
          accept=".pdf"
          onChange={handleFileChange}
          className="hidden"
          id="file-upload"
          disabled={isUploading}
        />
        <label htmlFor="file-upload" className="cursor-pointer">
          {isUploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-10 h-10 text-primary animate-spin" />
              <span className="text-sm text-gray-600">Processing document...</span>
              <span className="text-xs text-gray-400">This may take a moment</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="w-10 h-10 text-gray-400" />
              <span className="text-sm text-gray-600">
                Drop your PDF here or click to browse
              </span>
              <span className="text-xs text-gray-400">Supports PDF files</span>
            </div>
          )}
        </label>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Success message */}
      {uploadedFile && !isUploading && (
        <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-green-800 truncate">
              {uploadedFile.name}
            </p>
            <p className="text-xs text-green-600 mt-0.5">
              {uploadedFile.chunkCount} text chunks created
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
