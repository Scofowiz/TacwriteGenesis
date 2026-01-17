/**
 * Pending sync queue for offline changes.
 * 
 * Manages a queue of changes that need to be synced to the server
 * when connectivity is restored.
 */

import { db, type PendingSyncItem } from './db';

// Priority levels (lower = higher priority)
export const SYNC_PRIORITY = {
  DELETE: 1,      // Deletes should sync first
  CREATE: 2,      // New documents
  UPDATE: 3,      // Metadata updates
  CONTENT: 4,     // Content updates
  VERSION: 5,     // Version snapshots
} as const;

/**
 * Add an item to the sync queue.
 */
export async function queueForSync(
  item: Omit<PendingSyncItem, 'id' | 'timestamp' | 'retryCount' | 'lastError'>
): Promise<string> {
  const id = `sync-${item.documentId}-${item.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  const syncItem: PendingSyncItem = {
    ...item,
    id,
    timestamp: Date.now(),
    retryCount: 0,
    lastError: null,
  };

  await db.pendingSyncQueue.add(syncItem);
  
  return id;
}

/**
 * Queue a document create operation.
 */
export async function queueDocumentCreate(
  documentId: string,
  data: object
): Promise<string> {
  return queueForSync({
    documentId,
    type: 'create',
    data,
    priority: SYNC_PRIORITY.CREATE,
  });
}

/**
 * Queue a document update operation.
 */
export async function queueDocumentUpdate(
  documentId: string,
  data: object
): Promise<string> {
  // Remove any existing update for this document
  await deduplicateQueue(documentId, 'update');
  
  return queueForSync({
    documentId,
    type: 'update',
    data,
    priority: SYNC_PRIORITY.UPDATE,
  });
}

/**
 * Queue a document content update operation.
 */
export async function queueContentUpdate(
  documentId: string,
  data: object
): Promise<string> {
  // Remove any existing content update for this document
  await deduplicateQueue(documentId, 'updateContent');
  
  return queueForSync({
    documentId,
    type: 'updateContent',
    data,
    priority: SYNC_PRIORITY.CONTENT,
  });
}

/**
 * Queue a document delete operation.
 */
export async function queueDocumentDelete(documentId: string): Promise<string> {
  // Remove all pending operations for this document
  await clearDocumentQueue(documentId);
  
  return queueForSync({
    documentId,
    type: 'delete',
    data: { deletedAt: new Date().toISOString() },
    priority: SYNC_PRIORITY.DELETE,
  });
}

/**
 * Queue a version create operation.
 */
export async function queueVersionCreate(
  documentId: string,
  versionData: object
): Promise<string> {
  return queueForSync({
    documentId,
    type: 'version',
    data: versionData,
    priority: SYNC_PRIORITY.VERSION,
  });
}

/**
 * Get all pending sync items in priority order.
 */
export async function getPendingItems(): Promise<PendingSyncItem[]> {
  return db.pendingSyncQueue
    .orderBy('[priority+timestamp]')
    .toArray();
}

/**
 * Get pending items for a specific document.
 */
export async function getDocumentPendingItems(
  documentId: string
): Promise<PendingSyncItem[]> {
  return db.pendingSyncQueue
    .where('documentId')
    .equals(documentId)
    .sortBy('timestamp');
}

/**
 * Get the next item to sync.
 */
export async function getNextSyncItem(): Promise<PendingSyncItem | undefined> {
  return db.pendingSyncQueue
    .orderBy('[priority+timestamp]')
    .first();
}

/**
 * Get items ready for sync (not exceeded max retries).
 */
export async function getReadySyncItems(
  maxRetries: number = 5
): Promise<PendingSyncItem[]> {
  return db.pendingSyncQueue
    .orderBy('[priority+timestamp]')
    .filter(item => item.retryCount < maxRetries)
    .toArray();
}

/**
 * Mark sync item as completed and remove from queue.
 */
export async function completeSyncItem(id: string): Promise<void> {
  await db.pendingSyncQueue.delete(id);
}

/**
 * Mark sync item as failed and increment retry count.
 */
export async function failSyncItem(id: string, error: string): Promise<void> {
  await db.pendingSyncQueue.update(id, {
    retryCount: (await db.pendingSyncQueue.get(id))?.retryCount ?? 0 + 1,
    lastError: error,
  });
}

/**
 * Remove all items for a document.
 */
export async function clearDocumentQueue(documentId: string): Promise<number> {
  return db.pendingSyncQueue.where('documentId').equals(documentId).delete();
}

/**
 * Clear all pending sync items.
 */
export async function clearAllPending(): Promise<void> {
  await db.pendingSyncQueue.clear();
}

/**
 * Get queue statistics.
 */
export async function getQueueStats(): Promise<{
  total: number;
  byType: Record<string, number>;
  failed: number;
  oldest: number | null;
}> {
  const items = await db.pendingSyncQueue.toArray();
  
  const byType: Record<string, number> = {};
  let failed = 0;
  let oldest: number | null = null;

  for (const item of items) {
    byType[item.type] = (byType[item.type] || 0) + 1;
    if (item.retryCount > 0) failed++;
    if (oldest === null || item.timestamp < oldest) {
      oldest = item.timestamp;
    }
  }

  return {
    total: items.length,
    byType,
    failed,
    oldest,
  };
}

/**
 * Remove duplicate pending items for a document and type.
 * Keeps only the most recent one.
 */
async function deduplicateQueue(
  documentId: string,
  type: string
): Promise<void> {
  const items = await db.pendingSyncQueue
    .where('documentId')
    .equals(documentId)
    .filter(item => item.type === type)
    .sortBy('timestamp');

  // Remove all but the last one
  if (items.length > 1) {
    const toRemove = items.slice(0, -1);
    await db.pendingSyncQueue.bulkDelete(toRemove.map(i => i.id));
  }
}

/**
 * Check if there are pending changes.
 */
export async function hasPendingChanges(): Promise<boolean> {
  const count = await db.pendingSyncQueue.count();
  return count > 0;
}

/**
 * Get pending count.
 */
export async function getPendingCount(): Promise<number> {
  return db.pendingSyncQueue.count();
}

/**
 * Subscribe to queue changes (for UI updates).
 */
export function subscribeToQueue(
  callback: (count: number) => void
): () => void {
  // Use Dexie's liveQuery or polling
  const interval = setInterval(async () => {
    const count = await getPendingCount();
    callback(count);
  }, 1000);

  return () => clearInterval(interval);
}
