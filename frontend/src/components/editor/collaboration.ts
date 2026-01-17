/**
 * Yjs Collaboration integration for TipTap.
 */

import { useEffect, useState, useCallback } from 'react';
import { YjsProvider, createYjsProvider, ConnectedUser } from '../../services/sync/yjs-provider';
import { SyncManager, createSyncManager } from '../../services/sync/sync-manager';
import { useAuthStore } from '../../stores/auth';

interface UseCollaborationOptions {
  documentId: string;
  enabled?: boolean;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Error) => void;
}

interface UseCollaborationReturn {
  yjsProvider: YjsProvider | null;
  syncManager: SyncManager | null;
  connectedUsers: ConnectedUser[];
  isConnected: boolean;
  isSynced: boolean;
}

export function useCollaboration({
  documentId,
  enabled = true,
  onConnect,
  onDisconnect,
  onError,
}: UseCollaborationOptions): UseCollaborationReturn {
  const { user, token } = useAuthStore();
  const [yjsProvider, setYjsProvider] = useState<YjsProvider | null>(null);
  const [syncManager, setSyncManager] = useState<SyncManager | null>(null);
  const [connectedUsers, setConnectedUsers] = useState<ConnectedUser[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isSynced, setIsSynced] = useState(false);

  useEffect(() => {
    if (!enabled || !user || !token) {
      return;
    }

    // Create Yjs provider
    const provider = createYjsProvider({
      documentId,
      userId: user.id,
      userName: user.email?.split('@')[0] ?? 'Anonymous',
      onSynced: () => setIsSynced(true),
    });

    setYjsProvider(provider);

    // Create sync manager
    const manager = createSyncManager({
      documentId,
      userId: user.id,
      userName: user.email?.split('@')[0],
      authToken: token,
      onError,
      onSynced: () => {
        setIsConnected(true);
        onConnect?.();
      },
    });

    setSyncManager(manager);

    // Subscribe to state changes
    const unsubscribe = provider.onStateChange((state) => {
      setConnectedUsers(state.connectedUsers);
      setIsConnected(state.isConnected);
      setIsSynced(state.isSynced);
    });

    // Start sync
    manager.start();

    return () => {
      unsubscribe();
      manager.destroy();
      provider.destroy();
      setYjsProvider(null);
      setSyncManager(null);
      setConnectedUsers([]);
      setIsConnected(false);
      setIsSynced(false);
      onDisconnect?.();
    };
  }, [documentId, enabled, user, token, onConnect, onDisconnect, onError]);

  return {
    yjsProvider,
    syncManager,
    connectedUsers,
    isConnected,
    isSynced,
  };
}

/**
 * Collaborative cursors display component.
 */
interface CollaborativeCursorsProps {
  users: ConnectedUser[];
}

export function CollaborativeCursors({ users }: CollaborativeCursorsProps) {
  // Filter out current user
  const otherUsers = users.filter((u) => u.cursor);

  if (otherUsers.length === 0) {
    return null;
  }

  return (
    <div className="absolute top-2 right-2 flex flex-col gap-1">
      {otherUsers.map((user) => (
        <div
          key={user.clientId}
          className="flex items-center gap-1.5 px-2 py-1 rounded-full text-xs"
          style={{ backgroundColor: user.userColor + '20', color: user.userColor }}
        >
          <div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: user.userColor }}
          />
          <span>{user.userName}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Connection status indicator.
 */
interface ConnectionStatusProps {
  isConnected: boolean;
  isSynced: boolean;
  userCount: number;
}

export function ConnectionStatus({ isConnected, isSynced, userCount }: ConnectionStatusProps) {
  const getStatus = () => {
    if (!isConnected) {
      return { color: 'red', text: 'Disconnected' };
    }
    if (!isSynced) {
      return { color: 'yellow', text: 'Syncing...' };
    }
    if (userCount > 1) {
      return { color: 'green', text: `${userCount} connected` };
    }
    return { color: 'green', text: 'Connected' };
  };

  const { color, text } = getStatus();

  return (
    <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
      <div
        className={`w-2 h-2 rounded-full ${
          color === 'red' 
            ? 'bg-red-500' 
            : color === 'yellow' 
            ? 'bg-yellow-500 animate-pulse' 
            : 'bg-green-500'
        }`}
      />
      <span>{text}</span>
    </div>
  );
}
