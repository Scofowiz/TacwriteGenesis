/**
 * Version snapshot hook - creates snapshots every 30 seconds.
 * 
 * Provides point-in-time recovery with one-click restore.
 */

import { useCallback, useEffect, useRef } from 'react';
import { useEditorStore } from '../../stores/editor';
import { createVersion } from '../persistence/versions';
import type { JSONContent } from '@tiptap/core';

interface UseVersionSnapshotOptions {
  documentId: string;
  userId: string;
  intervalMs?: number;
  enabled?: boolean;
  onSnapshot?: (versionNumber: number) => void;
  onError?: (error: Error) => void;
}

interface UseVersionSnapshotReturn {
  createSnapshot: (description?: string) => Promise<void>;
  lastSnapshotAt: Date | null;
  versionCount: number;
}

export function useVersionSnapshot({
  documentId,
  userId,
  intervalMs = 30000, // 30 seconds
  enabled = true,
  onSnapshot,
  onError,
}: UseVersionSnapshotOptions): UseVersionSnapshotReturn {
  const { content, isDirty } = useEditorStore();
  
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSnapshotAtRef = useRef<Date | null>(null);
  const lastContentHashRef = useRef<string | null>(null);
  const versionCountRef = useRef(0);

  /**
   * Create a content hash to detect changes.
   */
  const hashContent = useCallback((content: JSONContent | null): string => {
    if (!content) return '';
    return JSON.stringify(content);
  }, []);

  /**
   * Create a manual version snapshot.
   */
  const createSnapshot = useCallback(async (description?: string) => {
    try {
      const version = await createVersion(documentId, {
        changeDescription: description,
        isAutoSave: !description, // Manual if description provided
        createdBy: userId,
      });

      if (version) {
        lastSnapshotAtRef.current = new Date();
        lastContentHashRef.current = hashContent(content);
        versionCountRef.current++;
        
        onSnapshot?.(version.versionNumber);
      }
    } catch (error) {
      console.error('[VersionSnapshot] Failed to create snapshot:', error);
      onError?.(error instanceof Error ? error : new Error(String(error)));
    }
  }, [content, documentId, hashContent, onError, onSnapshot, userId]);

  /**
   * Auto-snapshot logic - only creates if content changed.
   */
  const autoSnapshot = useCallback(async () => {
    if (!enabled || !isDirty) return;

    const currentHash = hashContent(content);
    
    // Skip if content hasn't changed since last snapshot
    if (currentHash === lastContentHashRef.current) {
      return;
    }

    await createSnapshot();
  }, [content, createSnapshot, enabled, hashContent, isDirty]);

  // Set up interval for auto-snapshots
  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setInterval(autoSnapshot, intervalMs);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [autoSnapshot, enabled, intervalMs]);

  // Create snapshot before unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (isDirty) {
        // Attempt to create a snapshot (may not complete)
        createSnapshot('Before page unload');
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [createSnapshot, isDirty]);

  // Create initial snapshot when document first loads
  useEffect(() => {
    const currentHash = hashContent(content);
    if (content && !lastContentHashRef.current) {
      lastContentHashRef.current = currentHash;
    }
  }, [content, hashContent]);

  return {
    createSnapshot,
    lastSnapshotAt: lastSnapshotAtRef.current,
    versionCount: versionCountRef.current,
  };
}
