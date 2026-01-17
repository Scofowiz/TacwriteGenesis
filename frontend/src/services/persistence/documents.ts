/**
 * Document storage operations using Dexie/IndexedDB.
 * 
 * Provides CRUD operations for local document storage with automatic
 * dirty tracking for sync.
 */

import { db, type LocalDocument, type LocalDocumentContent } from './db';

/**
 * Get all documents for the current user.
 */
export async function getAllDocuments(userId: string): Promise<LocalDocument[]> {
  return db.documents
    .where('userId')
    .equals(userId)
    .and(doc => doc.status !== 'deleted')
    .sortBy('updatedAt')
    .then(docs => docs.reverse()); // Most recent first
}

/**
 * Get documents by status.
 */
export async function getDocumentsByStatus(
  userId: string,
  status: string
): Promise<LocalDocument[]> {
  return db.documents
    .where('[userId+status]')
    .equals([userId, status])
    .sortBy('updatedAt')
    .then(docs => docs.reverse());
}

/**
 * Get a single document by ID.
 */
export async function getDocument(id: string): Promise<LocalDocument | undefined> {
  return db.documents.get(id);
}

/**
 * Get document content.
 */
export async function getDocumentContent(
  documentId: string
): Promise<LocalDocumentContent | undefined> {
  return db.documentContents.get(documentId);
}

/**
 * Get document with content.
 */
export async function getDocumentWithContent(id: string): Promise<{
  document: LocalDocument;
  content: LocalDocumentContent;
} | null> {
  const [document, content] = await Promise.all([
    db.documents.get(id),
    db.documentContents.get(id),
  ]);

  if (!document || !content) {
    return null;
  }

  return { document, content };
}

/**
 * Create a new document.
 */
export async function createDocument(
  document: Omit<LocalDocument, 'isLocal' | 'isDirty'>,
  content?: Partial<LocalDocumentContent>
): Promise<LocalDocument> {
  const now = new Date().toISOString();
  
  const localDoc: LocalDocument = {
    ...document,
    isLocal: true,
    isDirty: true,
    createdAt: document.createdAt || now,
    updatedAt: now,
  };

  const localContent: LocalDocumentContent = {
    documentId: document.id,
    contentJson: content?.contentJson || { type: 'doc', content: [] },
    contentHtml: content?.contentHtml || '',
    crdtState: content?.crdtState || null,
    lastEditedAt: now,
  };

  await db.transaction('rw', [db.documents, db.documentContents], async () => {
    await db.documents.add(localDoc);
    await db.documentContents.add(localContent);
  });

  return localDoc;
}

/**
 * Update document metadata.
 */
export async function updateDocument(
  id: string,
  updates: Partial<Omit<LocalDocument, 'id' | 'userId' | 'createdAt'>>
): Promise<void> {
  const now = new Date().toISOString();
  
  await db.documents.update(id, {
    ...updates,
    updatedAt: now,
    isDirty: true,
  });
}

/**
 * Update document content with auto-save tracking.
 */
export async function updateDocumentContent(
  documentId: string,
  content: Partial<Omit<LocalDocumentContent, 'documentId'>>,
  stats?: { wordCount?: number; characterCount?: number }
): Promise<void> {
  const now = new Date().toISOString();

  await db.transaction('rw', [db.documents, db.documentContents], async () => {
    // Update content
    await db.documentContents.update(documentId, {
      ...content,
      lastEditedAt: now,
    });

    // Update document metadata
    const docUpdates: Partial<LocalDocument> = {
      updatedAt: now,
      isDirty: true,
    };

    if (stats?.wordCount !== undefined) {
      docUpdates.wordCount = stats.wordCount;
    }
    if (stats?.characterCount !== undefined) {
      docUpdates.characterCount = stats.characterCount;
    }

    await db.documents.update(documentId, docUpdates);
  });
}

/**
 * Save document from server (upsert).
 */
export async function saveDocumentFromServer(
  document: LocalDocument,
  content?: LocalDocumentContent
): Promise<void> {
  await db.transaction('rw', [db.documents, db.documentContents], async () => {
    // Check if document exists
    const existing = await db.documents.get(document.id);
    
    if (existing) {
      // Only update if server version is newer
      if (new Date(document.updatedAt) > new Date(existing.updatedAt) || !existing.isDirty) {
        await db.documents.put({
          ...document,
          isLocal: false,
          isDirty: false,
        });
      }
    } else {
      await db.documents.add({
        ...document,
        isLocal: false,
        isDirty: false,
      });
    }

    if (content) {
      await db.documentContents.put(content);
    }
  });
}

/**
 * Mark document as synced.
 */
export async function markDocumentSynced(
  id: string,
  lastSyncedAt: string
): Promise<void> {
  await db.documents.update(id, {
    isLocal: false,
    isDirty: false,
    lastSyncedAt,
  });
}

/**
 * Soft delete a document.
 */
export async function softDeleteDocument(id: string): Promise<void> {
  const now = new Date().toISOString();
  
  await db.documents.update(id, {
    status: 'deleted',
    deletedAt: now,
    updatedAt: now,
    isDirty: true,
  });
}

/**
 * Restore a soft-deleted document.
 */
export async function restoreDocument(id: string): Promise<void> {
  const now = new Date().toISOString();
  
  await db.documents.update(id, {
    status: 'active',
    deletedAt: null,
    updatedAt: now,
    isDirty: true,
  });
}

/**
 * Permanently delete a document and its content.
 */
export async function permanentlyDeleteDocument(id: string): Promise<void> {
  await db.transaction('rw', [
    db.documents,
    db.documentContents,
    db.documentVersions,
  ], async () => {
    await db.documents.delete(id);
    await db.documentContents.delete(id);
    await db.documentVersions.where('documentId').equals(id).delete();
  });
}

/**
 * Get all dirty (unsynced) documents.
 */
export async function getDirtyDocuments(): Promise<LocalDocument[]> {
  return db.documents.where('isDirty').equals(1).toArray();
}

/**
 * Get all local-only documents (never synced).
 */
export async function getLocalOnlyDocuments(): Promise<LocalDocument[]> {
  return db.documents.where('isLocal').equals(1).toArray();
}

/**
 * Get deleted documents for trash bin (within 30 days).
 */
export async function getDeletedDocuments(userId: string): Promise<LocalDocument[]> {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  return db.documents
    .where('[userId+status]')
    .equals([userId, 'deleted'])
    .filter(doc => {
      if (!doc.deletedAt) return false;
      return new Date(doc.deletedAt) > thirtyDaysAgo;
    })
    .toArray();
}

/**
 * Search documents by title.
 */
export async function searchDocuments(
  userId: string,
  query: string
): Promise<LocalDocument[]> {
  const lowerQuery = query.toLowerCase();
  
  return db.documents
    .where('userId')
    .equals(userId)
    .filter(doc => 
      doc.status !== 'deleted' &&
      doc.title.toLowerCase().includes(lowerQuery)
    )
    .toArray();
}

/**
 * Get document count by status.
 */
export async function getDocumentCounts(userId: string): Promise<{
  total: number;
  active: number;
  draft: number;
  archived: number;
  deleted: number;
  unsynced: number;
}> {
  const documents = await db.documents.where('userId').equals(userId).toArray();
  
  return {
    total: documents.filter(d => d.status !== 'deleted').length,
    active: documents.filter(d => d.status === 'active').length,
    draft: documents.filter(d => d.status === 'draft').length,
    archived: documents.filter(d => d.status === 'archived').length,
    deleted: documents.filter(d => d.status === 'deleted').length,
    unsynced: documents.filter(d => d.isDirty || d.isLocal).length,
  };
}
