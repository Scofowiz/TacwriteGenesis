/**
 * Sync store for CRDT synchronization and offline state.
 */

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

type SyncStatus = 'connected' | 'connecting' | 'disconnected' | 'error' | 'offline';

interface PendingChange {
  id: string;
  documentId: string;
  type: 'content' | 'metadata' | 'version';
  timestamp: number;
  retryCount: number;
  data: unknown;
}

interface SyncState {
  // Connection state
  status: SyncStatus;
  isOnline: boolean;
  lastConnectedAt: Date | null;
  lastSyncAt: Date | null;
  
  // Per-document sync state
  documentSyncStatus: Record<string, {
    localVersion: number;
    remoteVersion: number;
    isSyncing: boolean;
    lastError: string | null;
  }>;
  
  // Pending changes queue
  pendingChanges: PendingChange[];
  pendingCount: number;
  
  // Conflict state
  hasConflicts: boolean;
  conflictDocumentIds: string[];
  
  // Error state
  lastError: string | null;
  consecutiveErrors: number;
  
  // Actions
  setStatus: (status: SyncStatus) => void;
  setOnline: (isOnline: boolean) => void;
  markConnected: () => void;
  markSynced: (documentId?: string) => void;
  setDocumentSyncStatus: (documentId: string, status: Partial<SyncState['documentSyncStatus'][string]>) => void;
  addPendingChange: (change: Omit<PendingChange, 'id' | 'timestamp' | 'retryCount'>) => void;
  removePendingChange: (id: string) => void;
  retryPendingChange: (id: string) => void;
  clearPendingChanges: (documentId?: string) => void;
  setConflict: (documentId: string, hasConflict: boolean) => void;
  clearConflicts: () => void;
  setError: (error: string | null) => void;
  incrementErrorCount: () => void;
  resetErrorCount: () => void;
  reset: () => void;
}

const initialState = {
  status: 'disconnected' as SyncStatus,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  lastConnectedAt: null,
  lastSyncAt: null,
  documentSyncStatus: {},
  pendingChanges: [],
  pendingCount: 0,
  hasConflicts: false,
  conflictDocumentIds: [],
  lastError: null,
  consecutiveErrors: 0,
};

export const useSyncStore = create<SyncState>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        setStatus: status =>
          set({ status }, false, 'sync/setStatus'),

        setOnline: isOnline =>
          set(
            {
              isOnline,
              status: isOnline ? get().status : 'offline',
            },
            false,
            'sync/setOnline'
          ),

        markConnected: () =>
          set(
            {
              status: 'connected',
              lastConnectedAt: new Date(),
              consecutiveErrors: 0,
              lastError: null,
            },
            false,
            'sync/markConnected'
          ),

        markSynced: documentId =>
          set(
            state => {
              const now = new Date();
              if (documentId) {
                return {
                  lastSyncAt: now,
                  documentSyncStatus: {
                    ...state.documentSyncStatus,
                    [documentId]: {
                      ...state.documentSyncStatus[documentId],
                      isSyncing: false,
                      lastError: null,
                    },
                  },
                };
              }
              return { lastSyncAt: now };
            },
            false,
            'sync/markSynced'
          ),

        setDocumentSyncStatus: (documentId, status) =>
          set(
            state => ({
              documentSyncStatus: {
                ...state.documentSyncStatus,
                [documentId]: {
                  localVersion: 0,
                  remoteVersion: 0,
                  isSyncing: false,
                  lastError: null,
                  ...state.documentSyncStatus[documentId],
                  ...status,
                },
              },
            }),
            false,
            'sync/setDocumentSyncStatus'
          ),

        addPendingChange: change =>
          set(
            state => {
              const newChange: PendingChange = {
                ...change,
                id: `${change.documentId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                timestamp: Date.now(),
                retryCount: 0,
              };
              return {
                pendingChanges: [...state.pendingChanges, newChange],
                pendingCount: state.pendingCount + 1,
              };
            },
            false,
            'sync/addPendingChange'
          ),

        removePendingChange: id =>
          set(
            state => ({
              pendingChanges: state.pendingChanges.filter(c => c.id !== id),
              pendingCount: Math.max(0, state.pendingCount - 1),
            }),
            false,
            'sync/removePendingChange'
          ),

        retryPendingChange: id =>
          set(
            state => ({
              pendingChanges: state.pendingChanges.map(c =>
                c.id === id ? { ...c, retryCount: c.retryCount + 1 } : c
              ),
            }),
            false,
            'sync/retryPendingChange'
          ),

        clearPendingChanges: documentId =>
          set(
            state => {
              if (documentId) {
                const filtered = state.pendingChanges.filter(
                  c => c.documentId !== documentId
                );
                return {
                  pendingChanges: filtered,
                  pendingCount: filtered.length,
                };
              }
              return {
                pendingChanges: [],
                pendingCount: 0,
              };
            },
            false,
            'sync/clearPendingChanges'
          ),

        setConflict: (documentId, hasConflict) =>
          set(
            state => {
              const conflictIds = hasConflict
                ? [...new Set([...state.conflictDocumentIds, documentId])]
                : state.conflictDocumentIds.filter(id => id !== documentId);
              return {
                conflictDocumentIds: conflictIds,
                hasConflicts: conflictIds.length > 0,
              };
            },
            false,
            'sync/setConflict'
          ),

        clearConflicts: () =>
          set(
            { hasConflicts: false, conflictDocumentIds: [] },
            false,
            'sync/clearConflicts'
          ),

        setError: error =>
          set({ lastError: error }, false, 'sync/setError'),

        incrementErrorCount: () =>
          set(
            state => ({ consecutiveErrors: state.consecutiveErrors + 1 }),
            false,
            'sync/incrementErrorCount'
          ),

        resetErrorCount: () =>
          set({ consecutiveErrors: 0, lastError: null }, false, 'sync/resetErrorCount'),

        reset: () =>
          set(initialState, false, 'sync/reset'),
      }),
      {
        name: 'tacwrite-sync',
        partialize: state => ({
          pendingChanges: state.pendingChanges,
          pendingCount: state.pendingCount,
          conflictDocumentIds: state.conflictDocumentIds,
        }),
      }
    ),
    { name: 'SyncStore' }
  )
);

// Selectors
export const selectSyncStatus = (state: SyncState) => state.status;
export const selectIsOnline = (state: SyncState) => state.isOnline;
export const selectIsConnected = (state: SyncState) => state.status === 'connected';
export const selectPendingChanges = (state: SyncState) => state.pendingChanges;
export const selectPendingCount = (state: SyncState) => state.pendingCount;
export const selectHasConflicts = (state: SyncState) => state.hasConflicts;
export const selectConflictDocumentIds = (state: SyncState) => state.conflictDocumentIds;
export const selectDocumentSyncStatus = (documentId: string) => (state: SyncState) =>
  state.documentSyncStatus[documentId];
export const selectLastError = (state: SyncState) => state.lastError;
export const selectConsecutiveErrors = (state: SyncState) => state.consecutiveErrors;
