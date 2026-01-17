/**
 * Yjs CRDT Provider - manages Yjs document and synchronization.
 * 
 * Handles real-time collaborative editing with conflict-free merging.
 */

import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';
import { Awareness } from 'y-protocols/awareness';
import type { JSONContent } from '@tiptap/core';

export interface YjsProviderOptions {
  documentId: string;
  userId: string;
  userName?: string;
  userColor?: string;
  onSynced?: () => void;
  onUpdate?: (update: Uint8Array) => void;
  onAwarenessUpdate?: (changes: { added: number[]; updated: number[]; removed: number[] }) => void;
}

export interface YjsProviderState {
  isConnected: boolean;
  isSynced: boolean;
  connectedUsers: ConnectedUser[];
}

export interface ConnectedUser {
  clientId: number;
  userId: string;
  userName: string;
  userColor: string;
  cursor?: { anchor: number; head: number };
}

export class YjsProvider {
  private doc: Y.Doc;
  private awareness: Awareness;
  private indexeddbProvider: IndexeddbPersistence | null = null;
  private options: YjsProviderOptions;
  private updateHandlers: Set<(update: Uint8Array) => void> = new Set();
  private stateChangeHandlers: Set<(state: YjsProviderState) => void> = new Set();
  private isDestroyed = false;

  constructor(options: YjsProviderOptions) {
    this.options = options;
    
    // Create Yjs document
    this.doc = new Y.Doc({
      guid: options.documentId,
    });

    // Create awareness for collaborative cursors
    this.awareness = new Awareness(this.doc);
    
    // Set local user awareness
    this.awareness.setLocalState({
      userId: options.userId,
      userName: options.userName ?? 'Anonymous',
      userColor: options.userColor ?? this.generateUserColor(options.userId),
      cursor: null,
    });

    // Set up IndexedDB persistence
    this.setupIndexedDBPersistence();
    
    // Set up update handler
    this.doc.on('update', (update: Uint8Array, origin: any) => {
      if (origin !== 'remote') {
        this.options.onUpdate?.(update);
        this.updateHandlers.forEach(handler => handler(update));
      }
    });

    // Set up awareness handler
    this.awareness.on('change', (changes: { added: number[]; updated: number[]; removed: number[] }) => {
      this.options.onAwarenessUpdate?.(changes);
      this.notifyStateChange();
    });
  }

  /**
   * Set up IndexedDB persistence for offline support.
   */
  private setupIndexedDBPersistence() {
    const dbName = `tacwrite-yjs-${this.options.documentId}`;
    
    this.indexeddbProvider = new IndexeddbPersistence(dbName, this.doc);
    
    this.indexeddbProvider.on('synced', () => {
      console.log('[YjsProvider] IndexedDB synced');
      this.options.onSynced?.();
      this.notifyStateChange();
    });
  }

  /**
   * Generate a consistent color for a user based on their ID.
   */
  private generateUserColor(userId: string): string {
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      const char = userId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    
    const hue = Math.abs(hash % 360);
    return `hsl(${hue}, 70%, 50%)`;
  }

  /**
   * Notify all state change handlers.
   */
  private notifyStateChange() {
    const state = this.getState();
    this.stateChangeHandlers.forEach(handler => handler(state));
  }

  /**
   * Get the Yjs document.
   */
  getDoc(): Y.Doc {
    return this.doc;
  }

  /**
   * Get the awareness instance.
   */
  getAwareness(): Awareness {
    return this.awareness;
  }

  /**
   * Get the XML fragment for TipTap editor.
   */
  getFragment(name = 'content'): Y.XmlFragment {
    return this.doc.getXmlFragment(name);
  }

  /**
   * Get the current provider state.
   */
  getState(): YjsProviderState {
    const states = this.awareness.getStates();
    const connectedUsers: ConnectedUser[] = [];
    
    states.forEach((state, clientId) => {
      if (state.userId) {
        connectedUsers.push({
          clientId,
          userId: state.userId,
          userName: state.userName ?? 'Anonymous',
          userColor: state.userColor ?? '#666',
          cursor: state.cursor,
        });
      }
    });

    return {
      isConnected: true, // Will be updated by WebSocket provider
      isSynced: this.indexeddbProvider?.synced ?? false,
      connectedUsers,
    };
  }

  /**
   * Apply a remote update to the document.
   */
  applyUpdate(update: Uint8Array, origin = 'remote') {
    Y.applyUpdate(this.doc, update, origin);
  }

  /**
   * Get the current document state as an update.
   */
  getStateVector(): Uint8Array {
    return Y.encodeStateVector(this.doc);
  }

  /**
   * Get updates since a specific state.
   */
  getUpdatesFromState(stateVector: Uint8Array): Uint8Array {
    return Y.encodeStateAsUpdate(this.doc, stateVector);
  }

  /**
   * Update local cursor position.
   */
  updateCursor(anchor: number, head: number) {
    const state = this.awareness.getLocalState();
    this.awareness.setLocalState({
      ...state,
      cursor: { anchor, head },
    });
  }

  /**
   * Clear local cursor.
   */
  clearCursor() {
    const state = this.awareness.getLocalState();
    this.awareness.setLocalState({
      ...state,
      cursor: null,
    });
  }

  /**
   * Subscribe to document updates.
   */
  onUpdate(handler: (update: Uint8Array) => void): () => void {
    this.updateHandlers.add(handler);
    return () => this.updateHandlers.delete(handler);
  }

  /**
   * Subscribe to state changes.
   */
  onStateChange(handler: (state: YjsProviderState) => void): () => void {
    this.stateChangeHandlers.add(handler);
    return () => this.stateChangeHandlers.delete(handler);
  }

  /**
   * Clean up and destroy the provider.
   */
  destroy() {
    if (this.isDestroyed) return;
    
    this.isDestroyed = true;
    this.awareness.destroy();
    this.indexeddbProvider?.destroy();
    this.doc.destroy();
    this.updateHandlers.clear();
    this.stateChangeHandlers.clear();
  }
}

/**
 * Create a new Yjs provider instance.
 */
export function createYjsProvider(options: YjsProviderOptions): YjsProvider {
  return new YjsProvider(options);
}
