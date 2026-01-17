/**
 * Version storage operations using Dexie/IndexedDB.
 * 
 * Provides version history management for documents.
 */

import { db, type LocalDocumentVersion, type LocalDocumentContent } from './db';
import { getDocument, getDocumentContent } from './documents';

/**
 * Get all versions for a document.
 */
export async function getDocumentVersions(
  documentId: string
): Promise<LocalDocumentVersion[]> {
  return db.documentVersions
    .where('documentId')
    .equals(documentId)
    .reverse()
    .sortBy('versionNumber');
}

/**
 * Get a specific version.
 */
export async function getVersion(id: string): Promise<LocalDocumentVersion | undefined> {
  return db.documentVersions.get(id);
}

/**
 * Get the latest version for a document.
 */
export async function getLatestVersion(
  documentId: string
): Promise<LocalDocumentVersion | undefined> {
  const versions = await db.documentVersions
    .where('documentId')
    .equals(documentId)
    .reverse()
    .sortBy('versionNumber');
  
  return versions[0];
}

/**
 * Get version by number.
 */
export async function getVersionByNumber(
  documentId: string,
  versionNumber: number
): Promise<LocalDocumentVersion | undefined> {
  return db.documentVersions
    .where('[documentId+versionNumber]')
    .equals([documentId, versionNumber])
    .first();
}

/**
 * Create a new version snapshot.
 */
export async function createVersion(
  documentId: string,
  options: {
    changeDescription?: string;
    isAutoSave?: boolean;
    createdBy: string;
  }
): Promise<LocalDocumentVersion | null> {
  const [document, content] = await Promise.all([
    getDocument(documentId),
    getDocumentContent(documentId),
  ]);

  if (!document || !content) {
    console.error('[Versions] Document or content not found:', documentId);
    return null;
  }

  const now = new Date().toISOString();
  const versionId = `${documentId}-v${document.currentVersion}-${Date.now()}`;

  const version: LocalDocumentVersion = {
    id: versionId,
    documentId,
    versionNumber: document.currentVersion,
    contentJson: content.contentJson,
    contentHtml: content.contentHtml,
    crdtState: content.crdtState,
    wordCount: document.wordCount,
    characterCount: document.characterCount,
    changeDescription: options.changeDescription || null,
    createdBy: options.createdBy,
    isAutoSave: options.isAutoSave ?? true,
    createdAt: now,
    isSynced: false,
  };

  await db.transaction('rw', [db.documents, db.documentVersions], async () => {
    // Add the version
    await db.documentVersions.add(version);

    // Increment the document's current version
    await db.documents.update(documentId, {
      currentVersion: document.currentVersion + 1,
      isDirty: true,
    });
  });

  return version;
}

/**
 * Create version from provided content (used during sync).
 */
export async function createVersionFromContent(
  version: LocalDocumentVersion
): Promise<void> {
  await db.documentVersions.put(version);
}

/**
 * Mark version as synced.
 */
export async function markVersionSynced(id: string): Promise<void> {
  await db.documentVersions.update(id, { isSynced: true });
}

/**
 * Get unsynced versions.
 */
export async function getUnsyncedVersions(): Promise<LocalDocumentVersion[]> {
  return db.documentVersions.where('isSynced').equals(0).toArray();
}

/**
 * Get versions created after a timestamp.
 */
export async function getVersionsAfter(
  documentId: string,
  after: string
): Promise<LocalDocumentVersion[]> {
  return db.documentVersions
    .where('documentId')
    .equals(documentId)
    .filter(v => new Date(v.createdAt) > new Date(after))
    .sortBy('versionNumber');
}

/**
 * Delete old versions (keep latest N versions).
 */
export async function pruneVersions(
  documentId: string,
  keepCount: number = 100
): Promise<number> {
  const versions = await db.documentVersions
    .where('documentId')
    .equals(documentId)
    .reverse()
    .sortBy('versionNumber');

  if (versions.length <= keepCount) {
    return 0;
  }

  const toDelete = versions.slice(keepCount);
  const idsToDelete = toDelete.map(v => v.id);

  await db.documentVersions.bulkDelete(idsToDelete);

  return idsToDelete.length;
}

/**
 * Delete all versions for a document.
 */
export async function deleteAllVersions(documentId: string): Promise<number> {
  return db.documentVersions.where('documentId').equals(documentId).delete();
}

/**
 * Get version count for a document.
 */
export async function getVersionCount(documentId: string): Promise<number> {
  return db.documentVersions.where('documentId').equals(documentId).count();
}

/**
 * Restore document to a specific version.
 */
export async function restoreToVersion(
  documentId: string,
  versionId: string,
  restoredBy: string
): Promise<boolean> {
  const version = await getVersion(versionId);
  
  if (!version || version.documentId !== documentId) {
    console.error('[Versions] Version not found or mismatched:', versionId);
    return false;
  }

  const document = await getDocument(documentId);
  if (!document) {
    console.error('[Versions] Document not found:', documentId);
    return false;
  }

  const now = new Date().toISOString();

  await db.transaction('rw', [
    db.documents,
    db.documentContents,
    db.documentVersions,
  ], async () => {
    // Create a new version capturing current state before restore
    const currentContent = await db.documentContents.get(documentId);
    if (currentContent) {
      const preRestoreVersion: LocalDocumentVersion = {
        id: `${documentId}-v${document.currentVersion}-${Date.now()}`,
        documentId,
        versionNumber: document.currentVersion,
        contentJson: currentContent.contentJson,
        contentHtml: currentContent.contentHtml,
        crdtState: currentContent.crdtState,
        wordCount: document.wordCount,
        characterCount: document.characterCount,
        changeDescription: `Before restore to v${version.versionNumber}`,
        createdBy: restoredBy,
        isAutoSave: false,
        createdAt: now,
        isSynced: false,
      };
      await db.documentVersions.add(preRestoreVersion);
    }

    // Update document content to the restored version
    await db.documentContents.update(documentId, {
      contentJson: version.contentJson,
      contentHtml: version.contentHtml,
      crdtState: version.crdtState,
      lastEditedAt: now,
    });

    // Update document metadata
    await db.documents.update(documentId, {
      wordCount: version.wordCount,
      characterCount: version.characterCount,
      currentVersion: document.currentVersion + 1,
      updatedAt: now,
      isDirty: true,
    });

    // Create a restore version
    const restoreVersion: LocalDocumentVersion = {
      id: `${documentId}-v${document.currentVersion + 1}-${Date.now()}`,
      documentId,
      versionNumber: document.currentVersion + 1,
      contentJson: version.contentJson,
      contentHtml: version.contentHtml,
      crdtState: version.crdtState,
      wordCount: version.wordCount,
      characterCount: version.characterCount,
      changeDescription: `Restored from v${version.versionNumber}`,
      createdBy: restoredBy,
      isAutoSave: false,
      createdAt: now,
      isSynced: false,
    };
    await db.documentVersions.add(restoreVersion);
  });

  return true;
}

/**
 * Get version diff (for UI display).
 */
export async function getVersionDiff(
  documentId: string,
  fromVersion: number,
  toVersion: number
): Promise<{
  from: LocalDocumentVersion | null;
  to: LocalDocumentVersion | null;
}> {
  const [from, to] = await Promise.all([
    getVersionByNumber(documentId, fromVersion),
    getVersionByNumber(documentId, toVersion),
  ]);

  return {
    from: from || null,
    to: to || null,
  };
}
