/**
 * Auto-save hook with 50ms debounce.
 * 
 * Saves document content to IndexedDB on every keystroke with debouncing.
 * This is the first layer of the triple-layer persistence system.
 */

import { useCallback, useEffect, useRef } from 'react';
import { useEditorStore } from '../../stores/editor';
import { updateDocumentContent } from '../persistence/documents';
import { queueContentUpdate } from '../persistence/sync-queue';
import type { JSONContent } from '@tiptap/core';

interface UseAutoSaveOptions {
  documentId: string;
  userId: string;
  debounceMs?: number;
  onSave?: () => void;
  onError?: (error: Error) => void;
  enabled?: boolean;
}

interface UseAutoSaveReturn {
  save: (content: JSONContent, html: string) => void;
  saveNow: () => Promise<void>;
  isSaving: boolean;
  lastSavedAt: Date | null;
}

/**
 * Calculate word and character counts from text content.
 */
function calculateStats(content: JSONContent): { wordCount: number; characterCount: number } {
  let text = '';
  
  function extractText(node: JSONContent) {
    if (node.text) {
      text += node.text;
    }
    if (node.content) {
      for (const child of node.content) {
        extractText(child);
      }
    }
  }
  
  extractText(content);
  
  const trimmedText = text.trim();
  const wordCount = trimmedText ? trimmedText.split(/\s+/).length : 0;
  const characterCount = text.length;
  
  return { wordCount, characterCount };
}

export function useAutoSave({
  documentId,
  userId,
  debounceMs = 50,
  onSave,
  onError,
  enabled = true,
}: UseAutoSaveOptions): UseAutoSaveReturn {
  const { markSaved, updateStats } = useEditorStore();
  
  // Refs for debouncing
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingContentRef = useRef<{ content: JSONContent; html: string } | null>(null);
  const isSavingRef = useRef(false);
  const lastSavedAtRef = useRef<Date | null>(null);

  /**
   * Perform the actual save operation.
   */
  const performSave = useCallback(async () => {
    if (!pendingContentRef.current || isSavingRef.current) {
      return;
    }

    const { content, html } = pendingContentRef.current;
    pendingContentRef.current = null;
    isSavingRef.current = true;

    try {
      // Calculate stats
      const stats = calculateStats(content);
      
      // Update stats in editor store
      updateStats(stats);

      // Save to IndexedDB (first layer)
      await updateDocumentContent(documentId, {
        contentJson: content,
        contentHtml: html,
      }, stats);

      // Queue for server sync (third layer via sync queue)
      await queueContentUpdate(documentId, {
        contentJson: content,
        contentHtml: html,
        wordCount: stats.wordCount,
        characterCount: stats.characterCount,
      });

      // Mark as saved
      lastSavedAtRef.current = new Date();
      markSaved();
      
      onSave?.();
    } catch (error) {
      console.error('[AutoSave] Failed to save:', error);
      onError?.(error instanceof Error ? error : new Error(String(error)));
    } finally {
      isSavingRef.current = false;
      
      // If new content came in while saving, save again
      if (pendingContentRef.current) {
        performSave();
      }
    }
  }, [documentId, markSaved, onError, onSave, updateStats]);

  /**
   * Debounced save function called on every keystroke.
   */
  const save = useCallback((content: JSONContent, html: string) => {
    if (!enabled) return;

    // Store the pending content
    pendingContentRef.current = { content, html };

    // Clear existing debounce timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set new debounce timer
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      performSave();
    }, debounceMs);
  }, [debounceMs, enabled, performSave]);

  /**
   * Force immediate save (bypasses debounce).
   */
  const saveNow = useCallback(async () => {
    // Clear any pending debounce
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    // Wait for any in-progress save
    while (isSavingRef.current) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    // If there's pending content, save it
    if (pendingContentRef.current) {
      await performSave();
    }
  }, [performSave]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Force save before unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (pendingContentRef.current) {
        // Synchronous save attempt (may not complete)
        // The service worker and IndexedDB will handle recovery
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        performSave();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [performSave]);

  return {
    save,
    saveNow,
    isSaving: isSavingRef.current,
    lastSavedAt: lastSavedAtRef.current,
  };
}
