/**
 * AutoSaveProvider - wraps editor with auto-save functionality.
 * 
 * Triggers saves on every keystroke with 50ms debounce.
 * Creates version snapshots every 30 seconds.
 */

import React, { createContext, useContext, useCallback, useMemo, ReactNode } from 'react';
import { useAutoSave } from '../../hooks/useAutoSave';
import { useVersionSnapshot } from '../../hooks/useVersionSnapshot';
import { useOffline } from '../../hooks/useOffline';
import { useDocumentStore } from '../../stores/document';
import { useAuthStore } from '../../stores/auth';
import type { JSONContent } from '@tiptap/core';

interface AutoSaveContextValue {
  // Auto-save
  saveContent: (content: JSONContent, html: string) => void;
  saveNow: () => Promise<void>;
  isSaving: boolean;
  lastSavedAt: Date | null;
  
  // Versioning
  createSnapshot: (description?: string) => Promise<void>;
  lastSnapshotAt: Date | null;
  versionCount: number;
  
  // Connectivity
  isOnline: boolean;
  isOffline: boolean;
  wasOffline: boolean;
  
  // Status
  saveStatus: 'saved' | 'saving' | 'pending' | 'error' | 'offline';
}

const AutoSaveContext = createContext<AutoSaveContextValue | null>(null);

interface AutoSaveProviderProps {
  children: ReactNode;
  documentId: string;
  onSaveError?: (error: Error) => void;
  onSaveSuccess?: () => void;
  onVersionCreated?: (versionNumber: number) => void;
}

export function AutoSaveProvider({
  children,
  documentId,
  onSaveError,
  onSaveSuccess,
  onVersionCreated,
}: AutoSaveProviderProps) {
  const { user } = useAuthStore();
  const userId = user?.id ?? 'anonymous';

  // Offline detection
  const { isOnline, isOffline, wasOffline, checkConnection } = useOffline();

  // Auto-save hook (50ms debounce)
  const {
    save: saveContent,
    saveNow,
    isSaving,
    lastSavedAt,
  } = useAutoSave({
    documentId,
    userId,
    debounceMs: 50,
    onSave: onSaveSuccess,
    onError: onSaveError,
    enabled: true,
  });

  // Version snapshot hook (30 second intervals)
  const {
    createSnapshot,
    lastSnapshotAt,
    versionCount,
  } = useVersionSnapshot({
    documentId,
    userId,
    intervalMs: 30000,
    enabled: true,
    onSnapshot: onVersionCreated,
    onError: onSaveError,
  });

  // Compute save status
  const saveStatus = useMemo((): AutoSaveContextValue['saveStatus'] => {
    if (isOffline) return 'offline';
    if (isSaving) return 'saving';
    if (lastSavedAt) return 'saved';
    return 'pending';
  }, [isOffline, isSaving, lastSavedAt]);

  const contextValue = useMemo((): AutoSaveContextValue => ({
    saveContent,
    saveNow,
    isSaving,
    lastSavedAt,
    createSnapshot,
    lastSnapshotAt,
    versionCount,
    isOnline,
    isOffline,
    wasOffline,
    saveStatus,
  }), [
    saveContent,
    saveNow,
    isSaving,
    lastSavedAt,
    createSnapshot,
    lastSnapshotAt,
    versionCount,
    isOnline,
    isOffline,
    wasOffline,
    saveStatus,
  ]);

  return (
    <AutoSaveContext.Provider value={contextValue}>
      {children}
    </AutoSaveContext.Provider>
  );
}

/**
 * Hook to access auto-save context.
 */
export function useAutoSaveContext(): AutoSaveContextValue {
  const context = useContext(AutoSaveContext);
  if (!context) {
    throw new Error('useAutoSaveContext must be used within an AutoSaveProvider');
  }
  return context;
}

/**
 * Save status indicator component.
 */
export function SaveStatusIndicator() {
  const { saveStatus, lastSavedAt, isOffline, wasOffline } = useAutoSaveContext();

  const statusConfig = useMemo(() => {
    switch (saveStatus) {
      case 'saved':
        return {
          icon: '✓',
          text: lastSavedAt ? `Saved ${formatRelativeTime(lastSavedAt)}` : 'Saved',
          className: 'text-green-600',
        };
      case 'saving':
        return {
          icon: '↻',
          text: 'Saving...',
          className: 'text-blue-600 animate-spin-slow',
        };
      case 'pending':
        return {
          icon: '○',
          text: 'Unsaved changes',
          className: 'text-yellow-600',
        };
      case 'offline':
        return {
          icon: '⊘',
          text: 'Offline (saved locally)',
          className: 'text-orange-600',
        };
      case 'error':
        return {
          icon: '✕',
          text: 'Save failed',
          className: 'text-red-600',
        };
    }
  }, [saveStatus, lastSavedAt]);

  return (
    <div className={`flex items-center gap-1.5 text-sm ${statusConfig.className}`}>
      <span className="w-4 text-center">{statusConfig.icon}</span>
      <span>{statusConfig.text}</span>
      {wasOffline && (
        <span className="ml-2 text-xs text-blue-500">
          (Syncing...)
        </span>
      )}
    </div>
  );
}

/**
 * Format a date as relative time (e.g., "just now", "2 minutes ago").
 */
function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);

  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  
  return date.toLocaleDateString();
}
