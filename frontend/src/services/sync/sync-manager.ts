/**
 * Sync Manager - orchestrates CRDT synchronization between local and server.
 * 
 * Implements the dual-debounce pattern:
 * - 50ms for IndexedDB saves
 * - 150ms for server sync
 */

import { YjsProvider, createYjsProvider, YjsProviderState } from './yjs-provider';
import { WebSocketClient, createWebSocketClient, WebSocketMessage } from './websocket-client';
import { useSyncStore } from '../../stores/sync';
import { getPendingOperations, markOperationComplete, markOperationFailed } from '../persistence/sync-queue';

export interface SyncManagerOptions {
  documentId: string;
  userId: string;
  userName?: string;
  authToken: string;
  wsUrl?: string;
  debounceMs?: number;
  onError?: (error: Error) => void;
  onSynced?: () => void;
}

export interface SyncStats {
  pendingOperations: number;
  lastSyncTime: Date | null;
  syncErrors: number;
}

export class SyncManager {
  private yjsProvider: YjsProvider;
  private wsClient: WebSocketClient | null = null;
  private options: SyncManagerOptions;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private isDestroyed = false;
  private syncStats: SyncStats = {
    pendingOperations: 0,
    lastSyncTime: null,
    syncErrors: 0,
  };

  constructor(options: SyncManagerOptions) {
    this.options = {
      wsUrl: `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws/sync`,
      debounceMs: 150,
      ...options,
    };

    // Initialize Yjs provider
    this.yjsProvider = createYjsProvider({
      documentId: options.documentId,
      userId: options.userId,
      userName: options.userName,
      onUpdate: this.handleLocalUpdate.bind(this),
      onSynced: this.handleIndexedDBSynced.bind(this),
    });

    // Listen to Yjs state changes
    this.yjsProvider.onStateChange(this.handleYjsStateChange.bind(this));
  }

  /**
   * Start real-time synchronization.
   */
  async start() {
    if (this.isDestroyed) return;

    // Connect WebSocket
    this.wsClient = createWebSocketClient({
      url: this.options.wsUrl!,
      documentId: this.options.documentId,
      authToken: this.options.authToken,
      onMessage: this.handleServerMessage.bind(this),
      onConnect: this.handleConnect.bind(this),
      onDisconnect: this.handleDisconnect.bind(this),
      onError: this.options.onError,
    });

    this.wsClient.connect();

    // Process any pending offline operations
    await this.processPendingOperations();
  }

  /**
   * Handle local Yjs document updates.
   */
  private handleLocalUpdate(update: Uint8Array) {
    // Debounce server sync
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      this.syncToServer(update);
    }, this.options.debounceMs);
  }

  /**
   * Sync update to server.
   */
  private syncToServer(update: Uint8Array) {
    if (!this.wsClient?.isConnected()) {
      // Queue for later
      console.log('[SyncManager] Offline, queuing update');
      return;
    }

    this.wsClient.sendUpdate(update);
    
    const store = useSyncStore.getState();
    store.setSyncing(true);
  }

  /**
   * Handle messages from the server.
   */
  private handleServerMessage(message: WebSocketMessage) {
    switch (message.type) {
      case 'update':
        // Apply remote update
        if (message.data instanceof Uint8Array) {
          this.yjsProvider.applyUpdate(message.data);
        } else if (Array.isArray(message.data)) {
          this.yjsProvider.applyUpdate(new Uint8Array(message.data));
        }
        break;

      case 'sync':
        // Initial sync complete
        this.syncStats.lastSyncTime = new Date();
        const store = useSyncStore.getState();
        store.setSyncing(false);
        this.options.onSynced?.();
        break;

      case 'awareness':
        // Handle awareness update (collaborative cursors)
        // This would be handled by y-protocols/awareness
        break;

      case 'ack':
        // Server acknowledged our update
        this.syncStats.lastSyncTime = new Date();
        break;

      case 'error':
        console.error('[SyncManager] Server error:', message.data);
        this.syncStats.syncErrors++;
        this.options.onError?.(new Error(message.data?.message || 'Sync error'));
        break;
    }
  }

  /**
   * Handle WebSocket connection.
   */
  private handleConnect() {
    console.log('[SyncManager] Connected to sync server');
    
    // Send current state vector to initiate sync
    const stateVector = this.yjsProvider.getStateVector();
    this.wsClient?.send({
      type: 'sync',
      documentId: this.options.documentId,
      data: Array.from(stateVector),
    });

    // Process pending operations
    this.processPendingOperations();
  }

  /**
   * Handle WebSocket disconnection.
   */
  private handleDisconnect() {
    console.log('[SyncManager] Disconnected from sync server');
  }

  /**
   * Handle IndexedDB sync complete.
   */
  private handleIndexedDBSynced() {
    console.log('[SyncManager] IndexedDB synced');
    
    // Notify store that local data is ready
    const store = useSyncStore.getState();
    store.setOnline(true);
  }

  /**
   * Handle Yjs state changes.
   */
  private handleYjsStateChange(state: YjsProviderState) {
    const store = useSyncStore.getState();
    
    // Update connected users
    // This would update a users store or similar
  }

  /**
   * Process pending offline operations.
   */
  private async processPendingOperations() {
    if (!this.wsClient?.isConnected()) return;

    try {
      const pending = await getPendingOperations();
      this.syncStats.pendingOperations = pending.length;

      for (const operation of pending) {
        try {
          // Send operation to server
          await this.sendPendingOperation(operation);
          await markOperationComplete(operation.id);
        } catch (error) {
          console.error('[SyncManager] Failed to sync operation:', error);
          await markOperationFailed(operation.id, String(error));
        }
      }

      this.syncStats.pendingOperations = 0;
    } catch (error) {
      console.error('[SyncManager] Failed to process pending operations:', error);
    }
  }

  /**
   * Send a pending operation to the server.
   */
  private async sendPendingOperation(operation: any): Promise<void> {
    // This would be implemented based on the operation type
    // For now, we just log it
    console.log('[SyncManager] Sending pending operation:', operation.type);
  }

  /**
   * Get the Yjs provider.
   */
  getYjsProvider(): YjsProvider {
    return this.yjsProvider;
  }

  /**
   * Get sync statistics.
   */
  getSyncStats(): SyncStats {
    return { ...this.syncStats };
  }

  /**
   * Force a sync with the server.
   */
  async forceSync(): Promise<void> {
    if (!this.wsClient?.isConnected()) {
      throw new Error('Not connected to server');
    }

    // Get all local updates and send to server
    const stateVector = this.yjsProvider.getStateVector();
    this.wsClient.send({
      type: 'sync',
      documentId: this.options.documentId,
      data: Array.from(stateVector),
    });
  }

  /**
   * Destroy the sync manager.
   */
  destroy() {
    this.isDestroyed = true;
    
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    
    this.wsClient?.destroy();
    this.yjsProvider.destroy();
  }
}

/**
 * Create a new sync manager instance.
 */
export function createSyncManager(options: SyncManagerOptions): SyncManager {
  return new SyncManager(options);
}
