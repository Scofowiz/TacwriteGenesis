/**
 * WebSocket Sync Client - handles real-time synchronization with server.
 * 
 * Implements reconnection, heartbeat, and message batching.
 */

import { useSyncStore } from '../../stores/sync';

export interface WebSocketMessage {
  type: 'sync' | 'update' | 'awareness' | 'ping' | 'pong' | 'error' | 'ack';
  documentId?: string;
  data?: any;
  timestamp?: number;
  messageId?: string;
}

export interface WebSocketClientOptions {
  url: string;
  documentId: string;
  authToken: string;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
  heartbeatInterval?: number;
  onMessage?: (message: WebSocketMessage) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Error) => void;
}

type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'reconnecting';

export class WebSocketClient {
  private ws: WebSocket | null = null;
  private options: WebSocketClientOptions;
  private state: ConnectionState = 'disconnected';
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private messageQueue: WebSocketMessage[] = [];
  private isDestroyed = false;
  private lastPongTime = 0;

  constructor(options: WebSocketClientOptions) {
    this.options = {
      reconnectInterval: 1000,
      maxReconnectAttempts: 10,
      heartbeatInterval: 30000,
      ...options,
    };
  }

  /**
   * Connect to the WebSocket server.
   */
  connect() {
    if (this.isDestroyed || this.state === 'connecting' || this.state === 'connected') {
      return;
    }

    this.state = 'connecting';
    this.updateStoreState();

    try {
      const url = new URL(this.options.url);
      url.searchParams.set('documentId', this.options.documentId);
      url.searchParams.set('token', this.options.authToken);

      this.ws = new WebSocket(url.toString());
      this.ws.binaryType = 'arraybuffer';

      this.ws.onopen = this.handleOpen.bind(this);
      this.ws.onclose = this.handleClose.bind(this);
      this.ws.onerror = this.handleError.bind(this);
      this.ws.onmessage = this.handleMessage.bind(this);
    } catch (error) {
      console.error('[WebSocketClient] Connection error:', error);
      this.scheduleReconnect();
    }
  }

  /**
   * Handle WebSocket open event.
   */
  private handleOpen() {
    console.log('[WebSocketClient] Connected');
    this.state = 'connected';
    this.reconnectAttempts = 0;
    this.updateStoreState();
    
    // Start heartbeat
    this.startHeartbeat();
    
    // Flush queued messages
    this.flushMessageQueue();
    
    this.options.onConnect?.();
  }

  /**
   * Handle WebSocket close event.
   */
  private handleClose(event: CloseEvent) {
    console.log('[WebSocketClient] Disconnected:', event.code, event.reason);
    this.state = 'disconnected';
    this.updateStoreState();
    
    this.stopHeartbeat();
    this.options.onDisconnect?.();
    
    // Schedule reconnection
    if (!this.isDestroyed) {
      this.scheduleReconnect();
    }
  }

  /**
   * Handle WebSocket error event.
   */
  private handleError(event: Event) {
    console.error('[WebSocketClient] Error:', event);
    this.options.onError?.(new Error('WebSocket error'));
  }

  /**
   * Handle incoming WebSocket message.
   */
  private handleMessage(event: MessageEvent) {
    try {
      let message: WebSocketMessage;
      
      if (event.data instanceof ArrayBuffer) {
        // Binary message (Yjs update)
        message = {
          type: 'update',
          data: new Uint8Array(event.data),
        };
      } else {
        // JSON message
        message = JSON.parse(event.data);
      }

      if (message.type === 'pong') {
        this.lastPongTime = Date.now();
        return;
      }

      this.options.onMessage?.(message);
    } catch (error) {
      console.error('[WebSocketClient] Failed to parse message:', error);
    }
  }

  /**
   * Send a message through the WebSocket.
   */
  send(message: WebSocketMessage) {
    if (this.state !== 'connected' || !this.ws) {
      // Queue message for later
      this.messageQueue.push(message);
      return;
    }

    try {
      if (message.type === 'update' && message.data instanceof Uint8Array) {
        // Send binary data directly
        this.ws.send(message.data);
      } else {
        // Send JSON
        this.ws.send(JSON.stringify({
          ...message,
          timestamp: Date.now(),
          messageId: crypto.randomUUID(),
        }));
      }
    } catch (error) {
      console.error('[WebSocketClient] Failed to send message:', error);
      this.messageQueue.push(message);
    }
  }

  /**
   * Send a binary update (Yjs).
   */
  sendUpdate(update: Uint8Array) {
    this.send({
      type: 'update',
      documentId: this.options.documentId,
      data: update,
    });
  }

  /**
   * Send awareness update.
   */
  sendAwareness(awarenessUpdate: Uint8Array) {
    this.send({
      type: 'awareness',
      documentId: this.options.documentId,
      data: Array.from(awarenessUpdate),
    });
  }

  /**
   * Flush queued messages.
   */
  private flushMessageQueue() {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      if (message) {
        this.send(message);
      }
    }
  }

  /**
   * Schedule a reconnection attempt.
   */
  private scheduleReconnect() {
    if (this.isDestroyed || this.reconnectTimer) {
      return;
    }

    if (this.reconnectAttempts >= (this.options.maxReconnectAttempts ?? 10)) {
      console.error('[WebSocketClient] Max reconnection attempts reached');
      return;
    }

    this.state = 'reconnecting';
    this.updateStoreState();

    // Exponential backoff with jitter
    const baseDelay = this.options.reconnectInterval ?? 1000;
    const delay = Math.min(
      baseDelay * Math.pow(2, this.reconnectAttempts) + Math.random() * 1000,
      30000
    );

    console.log(`[WebSocketClient] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts + 1})`);

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.reconnectAttempts++;
      this.connect();
    }, delay);
  }

  /**
   * Start heartbeat to keep connection alive.
   */
  private startHeartbeat() {
    this.stopHeartbeat();
    
    this.lastPongTime = Date.now();
    this.heartbeatTimer = setInterval(() => {
      if (this.state !== 'connected') {
        this.stopHeartbeat();
        return;
      }

      // Check if we missed a pong
      const timeSinceLastPong = Date.now() - this.lastPongTime;
      if (timeSinceLastPong > (this.options.heartbeatInterval ?? 30000) * 2) {
        console.warn('[WebSocketClient] Heartbeat timeout, reconnecting...');
        this.ws?.close();
        return;
      }

      // Send ping
      this.send({ type: 'ping' });
    }, this.options.heartbeatInterval);
  }

  /**
   * Stop heartbeat timer.
   */
  private stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  /**
   * Update the sync store state.
   */
  private updateStoreState() {
    const store = useSyncStore.getState();
    store.setOnline(this.state === 'connected');
    
    if (this.state === 'connected') {
      store.setSyncing(true);
    }
  }

  /**
   * Get current connection state.
   */
  getState(): ConnectionState {
    return this.state;
  }

  /**
   * Check if connected.
   */
  isConnected(): boolean {
    return this.state === 'connected';
  }

  /**
   * Disconnect and destroy the client.
   */
  destroy() {
    this.isDestroyed = true;
    
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    
    this.stopHeartbeat();
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    this.messageQueue = [];
  }
}

/**
 * Create a new WebSocket client instance.
 */
export function createWebSocketClient(options: WebSocketClientOptions): WebSocketClient {
  return new WebSocketClient(options);
}
