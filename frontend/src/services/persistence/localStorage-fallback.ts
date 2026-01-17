/**
 * LocalStorage fallback for persistence.
 * T082d: Implement localStorage fallback (FR-099)
 * Used when IndexedDB is unavailable or quota exceeded.
 */

import { v4 as uuidv4 } from 'uuid';

const STORAGE_PREFIX = 'tacwrite_fallback_';
const DOCUMENT_KEY = `${STORAGE_PREFIX}documents`;
const VERSION_KEY = `${STORAGE_PREFIX}versions`;
const META_KEY = `${STORAGE_PREFIX}meta`;
const MAX_DOCUMENTS = 50; // Limit for localStorage
const MAX_VERSIONS_PER_DOC = 10;

export interface FallbackDocument {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  wordCount: number;
  tags?: string[];
}

export interface FallbackVersion {
  id: string;
  documentId: string;
  content: string;
  createdAt: string;
  version: number;
}

export interface FallbackMeta {
  lastSync: string | null;
  totalDocuments: number;
  totalVersions: number;
  storageUsed: number;
  isFallbackActive: boolean;
}

/**
 * Check if localStorage is available.
 */
export function isLocalStorageAvailable(): boolean {
  try {
    const testKey = `${STORAGE_PREFIX}test`;
    localStorage.setItem(testKey, 'test');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Check if IndexedDB is available.
 */
export async function isIndexedDBAvailable(): Promise<boolean> {
  try {
    const testDb = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('__test_db__', 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    testDb.close();
    indexedDB.deleteDatabase('__test_db__');
    return true;
  } catch {
    return false;
  }
}

/**
 * Get storage usage estimate.
 */
export function getStorageUsage(): number {
  let total = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(STORAGE_PREFIX)) {
      const value = localStorage.getItem(key);
      if (value) {
        total += key.length + value.length;
      }
    }
  }
  return total * 2; // UTF-16 = 2 bytes per char
}

/**
 * Get available storage space (estimate).
 */
export function getAvailableStorage(): number {
  // Most browsers allow ~5-10MB for localStorage
  const estimatedMax = 5 * 1024 * 1024; // 5MB
  return Math.max(0, estimatedMax - getStorageUsage());
}

// Document operations

/**
 * Get all documents from fallback storage.
 */
export function getDocuments(): FallbackDocument[] {
  try {
    const data = localStorage.getItem(DOCUMENT_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('[LocalStorageFallback] Error reading documents:', error);
    return [];
  }
}

/**
 * Get a single document by ID.
 */
export function getDocument(id: string): FallbackDocument | null {
  const documents = getDocuments();
  return documents.find((d) => d.id === id) || null;
}

/**
 * Save a document to fallback storage.
 */
export function saveDocument(doc: Omit<FallbackDocument, 'id'> & { id?: string }): FallbackDocument {
  const documents = getDocuments();
  const now = new Date().toISOString();
  
  const existingIndex = doc.id ? documents.findIndex((d) => d.id === doc.id) : -1;
  
  const document: FallbackDocument = {
    id: doc.id || uuidv4(),
    title: doc.title,
    content: doc.content,
    createdAt: existingIndex >= 0 ? documents[existingIndex].createdAt : now,
    updatedAt: now,
    wordCount: doc.wordCount,
    tags: doc.tags,
  };
  
  if (existingIndex >= 0) {
    documents[existingIndex] = document;
  } else {
    // Check limit
    if (documents.length >= MAX_DOCUMENTS) {
      // Remove oldest document
      documents.sort((a, b) => 
        new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()
      );
      const removed = documents.shift();
      if (removed) {
        // Also remove its versions
        deleteVersionsForDocument(removed.id);
      }
    }
    documents.push(document);
  }
  
  try {
    localStorage.setItem(DOCUMENT_KEY, JSON.stringify(documents));
    updateMeta();
    return document;
  } catch (error) {
    if (isQuotaExceeded(error)) {
      // Try to free space
      pruneOldVersions();
      try {
        localStorage.setItem(DOCUMENT_KEY, JSON.stringify(documents));
        updateMeta();
        return document;
      } catch {
        throw new Error('Storage quota exceeded');
      }
    }
    throw error;
  }
}

/**
 * Delete a document.
 */
export function deleteDocument(id: string): boolean {
  const documents = getDocuments();
  const index = documents.findIndex((d) => d.id === id);
  
  if (index >= 0) {
    documents.splice(index, 1);
    localStorage.setItem(DOCUMENT_KEY, JSON.stringify(documents));
    deleteVersionsForDocument(id);
    updateMeta();
    return true;
  }
  
  return false;
}

// Version operations

/**
 * Get versions for a document.
 */
export function getVersions(documentId: string): FallbackVersion[] {
  try {
    const data = localStorage.getItem(VERSION_KEY);
    const allVersions: FallbackVersion[] = data ? JSON.parse(data) : [];
    return allVersions
      .filter((v) => v.documentId === documentId)
      .sort((a, b) => b.version - a.version);
  } catch (error) {
    console.error('[LocalStorageFallback] Error reading versions:', error);
    return [];
  }
}

/**
 * Save a version.
 */
export function saveVersion(
  documentId: string,
  content: string,
  version: number
): FallbackVersion {
  const allVersions = getAllVersions();
  const docVersions = allVersions.filter((v) => v.documentId === documentId);
  
  // Limit versions per document
  while (docVersions.length >= MAX_VERSIONS_PER_DOC) {
    const oldest = docVersions.reduce((min, v) => 
      v.version < min.version ? v : min
    );
    const index = allVersions.findIndex((v) => v.id === oldest.id);
    if (index >= 0) {
      allVersions.splice(index, 1);
      docVersions.splice(docVersions.indexOf(oldest), 1);
    }
  }
  
  const newVersion: FallbackVersion = {
    id: uuidv4(),
    documentId,
    content,
    createdAt: new Date().toISOString(),
    version,
  };
  
  allVersions.push(newVersion);
  
  try {
    localStorage.setItem(VERSION_KEY, JSON.stringify(allVersions));
    updateMeta();
    return newVersion;
  } catch (error) {
    if (isQuotaExceeded(error)) {
      pruneOldVersions();
      try {
        localStorage.setItem(VERSION_KEY, JSON.stringify(allVersions));
        updateMeta();
        return newVersion;
      } catch {
        throw new Error('Storage quota exceeded');
      }
    }
    throw error;
  }
}

/**
 * Delete versions for a document.
 */
export function deleteVersionsForDocument(documentId: string): void {
  const allVersions = getAllVersions();
  const filtered = allVersions.filter((v) => v.documentId !== documentId);
  localStorage.setItem(VERSION_KEY, JSON.stringify(filtered));
}

function getAllVersions(): FallbackVersion[] {
  try {
    const data = localStorage.getItem(VERSION_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

// Utility functions

/**
 * Check if error is quota exceeded.
 */
function isQuotaExceeded(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' ||
      error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  );
}

/**
 * Prune old versions to free space.
 */
function pruneOldVersions(): void {
  const allVersions = getAllVersions();
  const docVersionCounts: Record<string, number> = {};
  
  // Count versions per document
  for (const v of allVersions) {
    docVersionCounts[v.documentId] = (docVersionCounts[v.documentId] || 0) + 1;
  }
  
  // Keep only last 3 versions per document
  const pruned = allVersions.filter((v) => {
    const docVersions = allVersions
      .filter((dv) => dv.documentId === v.documentId)
      .sort((a, b) => b.version - a.version);
    const index = docVersions.findIndex((dv) => dv.id === v.id);
    return index < 3;
  });
  
  localStorage.setItem(VERSION_KEY, JSON.stringify(pruned));
}

/**
 * Update metadata.
 */
function updateMeta(): void {
  const meta: FallbackMeta = {
    lastSync: null,
    totalDocuments: getDocuments().length,
    totalVersions: getAllVersions().length,
    storageUsed: getStorageUsage(),
    isFallbackActive: true,
  };
  localStorage.setItem(META_KEY, JSON.stringify(meta));
}

/**
 * Get metadata.
 */
export function getMeta(): FallbackMeta {
  try {
    const data = localStorage.getItem(META_KEY);
    return data ? JSON.parse(data) : {
      lastSync: null,
      totalDocuments: 0,
      totalVersions: 0,
      storageUsed: 0,
      isFallbackActive: false,
    };
  } catch {
    return {
      lastSync: null,
      totalDocuments: 0,
      totalVersions: 0,
      storageUsed: 0,
      isFallbackActive: false,
    };
  }
}

/**
 * Clear all fallback data.
 */
export function clearFallbackStorage(): void {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key?.startsWith(STORAGE_PREFIX)) {
      localStorage.removeItem(key);
    }
  }
}

/**
 * Export all data for migration.
 */
export function exportFallbackData(): {
  documents: FallbackDocument[];
  versions: FallbackVersion[];
  meta: FallbackMeta;
} {
  return {
    documents: getDocuments(),
    versions: getAllVersions(),
    meta: getMeta(),
  };
}

/**
 * Import data from export.
 */
export function importFallbackData(data: {
  documents: FallbackDocument[];
  versions: FallbackVersion[];
}): void {
  localStorage.setItem(DOCUMENT_KEY, JSON.stringify(data.documents));
  localStorage.setItem(VERSION_KEY, JSON.stringify(data.versions));
  updateMeta();
}

export default {
  isLocalStorageAvailable,
  isIndexedDBAvailable,
  getStorageUsage,
  getAvailableStorage,
  getDocuments,
  getDocument,
  saveDocument,
  deleteDocument,
  getVersions,
  saveVersion,
  getMeta,
  clearFallbackStorage,
  exportFallbackData,
  importFallbackData,
};
