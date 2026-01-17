/**
 * Version History Panel - displays document versions with one-click restore.
 */

import React, { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { getVersions, restoreVersion, type VersionInfo } from '../../services/persistence/versions';
import { useDocumentStore } from '../../stores/document';

interface VersionHistoryPanelProps {
  documentId: string;
  isOpen: boolean;
  onClose: () => void;
}

export function VersionHistoryPanel({
  documentId,
  isOpen,
  onClose,
}: VersionHistoryPanelProps) {
  const [selectedVersion, setSelectedVersion] = useState<VersionInfo | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const queryClient = useQueryClient();
  
  // Fetch versions
  const { data: versions, isLoading, error } = useQuery({
    queryKey: ['versions', documentId],
    queryFn: () => getVersions(documentId, 50),
    enabled: isOpen,
  });
  
  // Restore mutation
  const restoreMutation = useMutation({
    mutationFn: async (versionId: string) => {
      return restoreVersion(documentId, versionId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document', documentId] });
      queryClient.invalidateQueries({ queryKey: ['versions', documentId] });
      setSelectedVersion(null);
    },
  });
  
  const handleRestore = useCallback((version: VersionInfo) => {
    if (window.confirm(`Restore to version from ${formatDistanceToNow(version.createdAt, { addSuffix: true })}?`)) {
      restoreMutation.mutate(version.id);
    }
  }, [restoreMutation]);
  
  const handleCompare = useCallback((version: VersionInfo) => {
    setSelectedVersion(version);
    setIsComparing(true);
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-80 bg-white dark:bg-gray-900 shadow-lg border-l border-gray-200 dark:border-gray-700 z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Version History
        </h2>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Version List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        )}
        
        {error && (
          <div className="p-4 text-red-600 dark:text-red-400">
            Failed to load versions
          </div>
        )}
        
        {versions && versions.length === 0 && (
          <div className="p-4 text-gray-500 dark:text-gray-400 text-center">
            No versions yet
          </div>
        )}
        
        {versions && versions.length > 0 && (
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {versions.map((version, index) => (
              <VersionItem
                key={version.id}
                version={version}
                isLatest={index === 0}
                isSelected={selectedVersion?.id === version.id}
                onSelect={() => setSelectedVersion(version)}
                onRestore={() => handleRestore(version)}
                onCompare={() => handleCompare(version)}
                isRestoring={restoreMutation.isPending}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Selected Version Details */}
      {selectedVersion && !isComparing && (
        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <h3 className="font-medium text-gray-900 dark:text-white mb-2">
            Version {selectedVersion.versionNumber}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
            {formatDistanceToNow(selectedVersion.createdAt, { addSuffix: true })}
          </p>
          {selectedVersion.changeDescription && (
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
              {selectedVersion.changeDescription}
            </p>
          )}
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
            {selectedVersion.wordCount.toLocaleString()} words
          </p>
          
          <div className="flex gap-2">
            <button
              onClick={() => handleRestore(selectedVersion)}
              disabled={restoreMutation.isPending}
              className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {restoreMutation.isPending ? 'Restoring...' : 'Restore'}
            </button>
            <button
              onClick={() => setSelectedVersion(null)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface VersionItemProps {
  version: VersionInfo;
  isLatest: boolean;
  isSelected: boolean;
  onSelect: () => void;
  onRestore: () => void;
  onCompare: () => void;
  isRestoring: boolean;
}

function VersionItem({
  version,
  isLatest,
  isSelected,
  onSelect,
  onRestore,
  onCompare,
  isRestoring,
}: VersionItemProps) {
  const timeAgo = formatDistanceToNow(version.createdAt, { addSuffix: true });
  
  return (
    <li
      className={`p-3 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors ${
        isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''
      }`}
      onClick={onSelect}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              v{version.versionNumber}
            </span>
            {isLatest && (
              <span className="px-1.5 py-0.5 text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded">
                Current
              </span>
            )}
            {version.isAutoSave && (
              <span className="px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 rounded">
                Auto
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {timeAgo}
          </p>
          {version.changeDescription && (
            <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 truncate">
              {version.changeDescription}
            </p>
          )}
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            {version.wordCount.toLocaleString()} words
          </p>
        </div>
        
        {!isLatest && (
          <div className="flex gap-1 ml-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRestore();
              }}
              disabled={isRestoring}
              className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
              title="Restore this version"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
