/**
 * Trash Bin Component - displays deleted documents with restore option.
 */

import React, { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, addDays } from 'date-fns';

interface TrashDocument {
  id: string;
  title: string;
  deletedAt: Date;
  expiresAt: Date;
  wordCount: number;
}

interface TrashBinProps {
  isOpen: boolean;
  onClose: () => void;
  onRestore: (documentId: string) => void;
}

// API functions (would be implemented with actual API calls)
async function fetchTrashDocuments(): Promise<TrashDocument[]> {
  const response = await fetch('/api/documents/trash');
  if (!response.ok) throw new Error('Failed to fetch trash');
  return response.json();
}

async function restoreDocument(documentId: string): Promise<void> {
  const response = await fetch(`/api/documents/${documentId}/restore`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error('Failed to restore document');
}

async function permanentlyDeleteDocument(documentId: string): Promise<void> {
  const response = await fetch(`/api/documents/${documentId}`, {
    method: 'DELETE',
    headers: { 'X-Permanent': 'true' },
  });
  if (!response.ok) throw new Error('Failed to delete document');
}

async function emptyTrash(): Promise<void> {
  const response = await fetch('/api/documents/trash', {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to empty trash');
}

export function TrashBin({ isOpen, onClose, onRestore }: TrashBinProps) {
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null);
  const queryClient = useQueryClient();
  
  // Fetch trash documents
  const { data: documents, isLoading, error } = useQuery({
    queryKey: ['trash-documents'],
    queryFn: fetchTrashDocuments,
    enabled: isOpen,
  });
  
  // Restore mutation
  const restoreMutation = useMutation({
    mutationFn: restoreDocument,
    onSuccess: (_, documentId) => {
      queryClient.invalidateQueries({ queryKey: ['trash-documents'] });
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      onRestore(documentId);
    },
  });
  
  // Permanent delete mutation
  const deleteMutation = useMutation({
    mutationFn: permanentlyDeleteDocument,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trash-documents'] });
      setSelectedDoc(null);
    },
  });
  
  // Empty trash mutation
  const emptyMutation = useMutation({
    mutationFn: emptyTrash,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trash-documents'] });
    },
  });
  
  const handleRestore = useCallback((documentId: string) => {
    restoreMutation.mutate(documentId);
  }, [restoreMutation]);
  
  const handlePermanentDelete = useCallback((documentId: string) => {
    if (window.confirm('Permanently delete this document? This cannot be undone.')) {
      deleteMutation.mutate(documentId);
    }
  }, [deleteMutation]);
  
  const handleEmptyTrash = useCallback(() => {
    if (window.confirm('Permanently delete all documents in trash? This cannot be undone.')) {
      emptyMutation.mutate();
    }
  }, [emptyMutation]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-80 bg-white dark:bg-gray-900 shadow-lg border-l border-gray-200 dark:border-gray-700 z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Trash
          </h2>
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        )}
        
        {error && (
          <div className="p-4 text-red-600 dark:text-red-400">
            Failed to load trash
          </div>
        )}
        
        {documents && documents.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 px-4">
            <svg className="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <p className="text-gray-500 dark:text-gray-400 text-center">
              Trash is empty
            </p>
            <p className="text-sm text-gray-400 dark:text-gray-500 text-center mt-1">
              Deleted documents appear here for 30 days
            </p>
          </div>
        )}
        
        {documents && documents.length > 0 && (
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {documents.map((doc) => (
              <TrashDocumentItem
                key={doc.id}
                document={doc}
                isSelected={selectedDoc === doc.id}
                onSelect={() => setSelectedDoc(doc.id)}
                onRestore={() => handleRestore(doc.id)}
                onDelete={() => handlePermanentDelete(doc.id)}
                isRestoring={restoreMutation.isPending}
                isDeleting={deleteMutation.isPending}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Footer */}
      {documents && documents.length > 0 && (
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            Documents are permanently deleted after 30 days
          </p>
          <button
            onClick={handleEmptyTrash}
            disabled={emptyMutation.isPending}
            className="w-full px-4 py-2 text-red-600 dark:text-red-400 border border-red-300 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
          >
            {emptyMutation.isPending ? 'Emptying...' : 'Empty Trash'}
          </button>
        </div>
      )}
    </div>
  );
}

interface TrashDocumentItemProps {
  document: TrashDocument;
  isSelected: boolean;
  onSelect: () => void;
  onRestore: () => void;
  onDelete: () => void;
  isRestoring: boolean;
  isDeleting: boolean;
}

function TrashDocumentItem({
  document,
  isSelected,
  onSelect,
  onRestore,
  onDelete,
  isRestoring,
  isDeleting,
}: TrashDocumentItemProps) {
  const deletedAgo = formatDistanceToNow(document.deletedAt, { addSuffix: true });
  const expiresIn = formatDistanceToNow(document.expiresAt, { addSuffix: false });
  
  return (
    <li
      className={`p-3 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors ${
        isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''
      }`}
      onClick={onSelect}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-gray-900 dark:text-white truncate">
            {document.title || 'Untitled'}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Deleted {deletedAgo}
          </p>
          <p className="text-xs text-red-500 dark:text-red-400 mt-0.5">
            Expires in {expiresIn}
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            {document.wordCount.toLocaleString()} words
          </p>
        </div>
        
        <div className="flex gap-1 ml-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRestore();
            }}
            disabled={isRestoring}
            className="p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/20 rounded"
            title="Restore"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            disabled={isDeleting}
            className="p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/20 rounded"
            title="Delete permanently"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </li>
  );
}
