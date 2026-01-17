/**
 * Save status hook.
 * T081: Create save status hook
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Editor } from '@tiptap/react';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error' | 'offline';

export interface SaveStatus {
  state: SaveState;
  lastSavedAt: Date | null;
  error: Error | null;
  isSynced: boolean;
  pendingChanges: number;
}

export interface UseSaveStatusOptions {
  /** Time to show "saved" state before returning to idle (ms) */
  savedDisplayDuration?: number;
  /** Debounce time for state changes (ms) */
  debounceMs?: number;
}

const DEFAULT_OPTIONS: UseSaveStatusOptions = {
  savedDisplayDuration: 2000,
  debounceMs: 100,
};

/**
 * Hook to track document save status.
 */
export function useSaveStatus(
  editor: Editor | null,
  options: UseSaveStatusOptions = {}
): SaveStatus & {
  setSaving: () => void;
  setSaved: () => void;
  setError: (error: Error) => void;
  setOffline: () => void;
  incrementPendingChanges: () => void;
  clearPendingChanges: () => void;
} {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  const [state, setState] = useState<SaveState>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [error, setErrorState] = useState<Error | null>(null);
  const [isSynced, setIsSynced] = useState(true);
  const [pendingChanges, setPendingChanges] = useState(0);

  const savedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clear timeout on unmount
  useEffect(() => {
    return () => {
      if (savedTimeoutRef.current) {
        clearTimeout(savedTimeoutRef.current);
      }
    };
  }, []);

  // Set saving state
  const setSaving = useCallback(() => {
    if (savedTimeoutRef.current) {
      clearTimeout(savedTimeoutRef.current);
      savedTimeoutRef.current = null;
    }
    setState('saving');
    setErrorState(null);
  }, []);

  // Set saved state (with auto-reset to idle)
  const setSaved = useCallback(() => {
    setState('saved');
    setLastSavedAt(new Date());
    setErrorState(null);
    setIsSynced(true);
    setPendingChanges(0);

    // Auto-reset to idle after duration
    if (savedTimeoutRef.current) {
      clearTimeout(savedTimeoutRef.current);
    }
    savedTimeoutRef.current = setTimeout(() => {
      setState('idle');
    }, opts.savedDisplayDuration);
  }, [opts.savedDisplayDuration]);

  // Set error state
  const setError = useCallback((err: Error) => {
    setState('error');
    setErrorState(err);
    setIsSynced(false);
  }, []);

  // Set offline state
  const setOffline = useCallback(() => {
    setState('offline');
    setIsSynced(false);
  }, []);

  // Track pending changes
  const incrementPendingChanges = useCallback(() => {
    setPendingChanges((prev) => prev + 1);
    setIsSynced(false);
  }, []);

  const clearPendingChanges = useCallback(() => {
    setPendingChanges(0);
  }, []);

  // Listen to editor changes
  useEffect(() => {
    if (!editor) return;

    const handleUpdate = () => {
      incrementPendingChanges();
    };

    editor.on('update', handleUpdate);
    return () => {
      editor.off('update', handleUpdate);
    };
  }, [editor, incrementPendingChanges]);

  // Listen to online/offline status
  useEffect(() => {
    const handleOnline = () => {
      if (state === 'offline') {
        setState('idle');
      }
    };

    const handleOffline = () => {
      setOffline();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check initial status
    if (!navigator.onLine) {
      setOffline();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [state, setOffline]);

  return {
    state,
    lastSavedAt,
    error,
    isSynced,
    pendingChanges,
    setSaving,
    setSaved,
    setError,
    setOffline,
    incrementPendingChanges,
    clearPendingChanges,
  };
}

/**
 * Format last saved time for display.
 */
export function formatLastSaved(date: Date | null): string {
  if (!date) return 'Never saved';

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffMs / 60000);

  if (diffSecs < 5) return 'Just now';
  if (diffSecs < 60) return `${diffSecs}s ago`;
  if (diffMins < 60) return `${diffMins}m ago`;
  
  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default useSaveStatus;
