/**
 * Crash Recovery Modal - prompts user to restore unsaved work after crash.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { 
  getAllDocuments, 
  type LocalDocument,
  deleteDocument as deleteLocalDocument,
} from '../../services/persistence/documents';
import { getVersions } from '../../services/persistence/versions';

interface RecoverableDocument {
  document: LocalDocument;
  isDirty: boolean;
  lastVersion: Date | null;
  hasConflict: boolean;
}

interface CrashRecoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRecover: (documentId: string) => void;
  onDiscard: (documentId: string) => void;
}

export function CrashRecoveryModal({
  isOpen,
  onClose,
  onRecover,
  onDiscard,
}: CrashRecoveryModalProps) {
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null);
  
  // Fetch documents with unsaved changes
  const { data: recoverableDocuments, isLoading, refetch } = useQuery({
    queryKey: ['recoverable-documents'],
    queryFn: async (): Promise<RecoverableDocument[]> => {
      const documents = await getAllDocuments();
      const recoverable: RecoverableDocument[] = [];
      
      for (const doc of documents) {
        if (doc.isDirty || doc.lastSyncError) {
          const versions = await getVersions(doc.id, 1);
          recoverable.push({
            document: doc,
            isDirty: doc.isDirty,
            lastVersion: versions[0]?.createdAt ?? null,
            hasConflict: !!doc.lastSyncError,
          });
        }
      }
      
      return recoverable;
    },
    enabled: isOpen,
  });
  
  const handleRecover = useCallback((documentId: string) => {
    onRecover(documentId);
    refetch();
  }, [onRecover, refetch]);
  
  const handleDiscard = useCallback(async (documentId: string) => {
    if (window.confirm('Discard unsaved changes? This cannot be undone.')) {
      await deleteLocalDocument(documentId);
      onDiscard(documentId);
      refetch();
    }
  }, [onDiscard, refetch]);
  
  const handleRecoverAll = useCallback(() => {
    recoverableDocuments?.forEach((item) => {
      onRecover(item.document.id);
    });
    onClose();
  }, [recoverableDocuments, onRecover, onClose]);
  
  const handleDiscardAll = useCallback(async () => {
    if (window.confirm('Discard all unsaved changes? This cannot be undone.')) {
      for (const item of recoverableDocuments ?? []) {
        await deleteLocalDocument(item.document.id);
        onDiscard(item.document.id);
      }
      onClose();
    }
  }, [recoverableDocuments, onDiscard, onClose]);

  if (!isOpen) return null;
  
  const hasDocuments = recoverableDocuments && recoverableDocuments.length > 0;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-yellow-50 dark:bg-yellow-900/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-yellow-100 dark:bg-yellow-900/40 flex items-center justify-center">
              <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Unsaved Work Detected
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                We found work that wasn't saved before your last session ended.
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-4 max-h-80 overflow-y-auto">
          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          )}
          
          {!hasDocuments && !isLoading && (
            <div className="text-center py-8">
              <p className="text-gray-500 dark:text-gray-400">
                No unsaved work found. You're all caught up!
              </p>
            </div>
          )}
          
          {hasDocuments && (
            <ul className="space-y-3">
              {recoverableDocuments.map((item) => (
                <RecoverableDocumentItem
                  key={item.document.id}
                  item={item}
                  isSelected={selectedDoc === item.document.id}
                  onSelect={() => setSelectedDoc(item.document.id)}
                  onRecover={() => handleRecover(item.document.id)}
                  onDiscard={() => handleDiscard(item.document.id)}
                />
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
          {hasDocuments ? (
            <div className="flex gap-3">
              <button
                onClick={handleRecoverAll}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                Recover All ({recoverableDocuments.length})
              </button>
              <button
                onClick={handleDiscardAll}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Discard All
              </button>
            </div>
          ) : (
            <button
              onClick={onClose}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
            >
              Continue
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface RecoverableDocumentItemProps {
  item: RecoverableDocument;
  isSelected: boolean;
  onSelect: () => void;
  onRecover: () => void;
  onDiscard: () => void;
}

function RecoverableDocumentItem({
  item,
  isSelected,
  onSelect,
  onRecover,
  onDiscard,
}: RecoverableDocumentItemProps) {
  const { document } = item;
  const timeAgo = formatDistanceToNow(document.updatedAt, { addSuffix: true });
  
  return (
    <li
      className={`p-3 rounded-lg border transition-colors cursor-pointer ${
        isSelected
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
      }`}
      onClick={onSelect}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-gray-900 dark:text-white truncate">
              {document.title || 'Untitled'}
            </h3>
            {item.hasConflict && (
              <span className="px-1.5 py-0.5 text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded">
                Conflict
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Last edited {timeAgo}
          </p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-0.5">
            {document.wordCount?.toLocaleString() ?? 0} words
          </p>
        </div>
        
        <div className="flex gap-1 ml-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRecover();
            }}
            className="p-2 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded"
            title="Recover"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDiscard();
            }}
            className="p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
            title="Discard"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    </li>
  );
}

/**
 * Hook to check for recoverable documents on app load.
 */
export function useCrashRecovery() {
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [checkedRecovery, setCheckedRecovery] = useState(false);
  
  useEffect(() => {
    const checkForRecovery = async () => {
      try {
        const documents = await getAllDocuments();
        const hasUnsaved = documents.some((doc) => doc.isDirty || doc.lastSyncError);
        
        if (hasUnsaved) {
          setShowRecoveryModal(true);
        }
        
        setCheckedRecovery(true);
      } catch (error) {
        console.error('Failed to check for recovery:', error);
        setCheckedRecovery(true);
      }
    };
    
    checkForRecovery();
  }, []);
  
  return {
    showRecoveryModal,
    setShowRecoveryModal,
    checkedRecovery,
  };
}
