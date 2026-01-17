/**
 * Dexie database schema for TacWrite local persistence.
 * 
 * Uses IndexedDB via Dexie for offline-first document storage.
 * This is the first layer of the triple-layer persistence system.
 */

import Dexie, { type Table } from 'dexie';

/**
 * Local document record stored in IndexedDB.
 */
export interface LocalDocument {
  id: string;
  userId: string;
  title: string;
  status: string;
  visibility: string;
  type: string;
  projectId: string | null;
  tags: string[];
  wordCount: number;
  characterCount: number;
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
  lastSyncedAt: string | null;
  // Local-only fields
  isLocal: boolean; // true if never synced to server
  isDirty: boolean; // true if has unsynced changes
  deletedAt: string | null;
}

/**
 * Local document content stored separately for performance.
 */
export interface LocalDocumentContent {
  documentId: string;
  contentJson: object;
  contentHtml: string;
  crdtState: string | null; // Base64 encoded Yjs state
  lastEditedAt: string;
}

/**
 * Local document version for history.
 */
export interface LocalDocumentVersion {
  id: string;
  documentId: string;
  versionNumber: number;
  contentJson: object;
  contentHtml: string;
  crdtState: string | null;
  wordCount: number;
  characterCount: number;
  changeDescription: string | null;
  createdBy: string;
  isAutoSave: boolean;
  createdAt: string;
  // Local-only
  isSynced: boolean;
}

/**
 * Pending sync queue item for offline changes.
 */
export interface PendingSyncItem {
  id: string;
  documentId: string;
  type: 'create' | 'update' | 'updateContent' | 'delete' | 'version';
  data: object;
  timestamp: number;
  retryCount: number;
  lastError: string | null;
  priority: number; // Lower = higher priority
}

/**
 * User session data stored locally.
 */
export interface LocalUserSession {
  id: string;
  userId: string;
  email: string;
  displayName: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  preferences: object;
}

/**
 * App state for recovery.
 */
export interface LocalAppState {
  key: string;
  value: unknown;
  updatedAt: string;
}

/**
 * TacWrite Dexie database.
 */
export class TacWriteDB extends Dexie {
  // Tables
  documents!: Table<LocalDocument, string>;
  documentContents!: Table<LocalDocumentContent, string>;
  documentVersions!: Table<LocalDocumentVersion, string>;
  pendingSyncQueue!: Table<PendingSyncItem, string>;
  userSessions!: Table<LocalUserSession, string>;
  appState!: Table<LocalAppState, string>;

  constructor() {
    super('tacwrite');

    // Define schema
    this.version(1).stores({
      // Documents table with indexes
      documents: [
        'id',
        'userId',
        'status',
        'projectId',
        '*tags',
        'updatedAt',
        'isLocal',
        'isDirty',
        '[userId+status]',
        '[userId+updatedAt]',
      ].join(', '),

      // Content table (keyed by documentId)
      documentContents: 'documentId',

      // Versions table with indexes
      documentVersions: [
        'id',
        'documentId',
        '[documentId+versionNumber]',
        '[documentId+createdAt]',
        'isSynced',
      ].join(', '),

      // Pending sync queue with priority ordering
      pendingSyncQueue: [
        'id',
        'documentId',
        'type',
        'timestamp',
        'priority',
        '[priority+timestamp]',
      ].join(', '),

      // User sessions
      userSessions: 'id, userId',

      // App state (key-value store)
      appState: 'key',
    });
  }
}

// Singleton database instance
export const db = new TacWriteDB();

// Database initialization
export async function initializeDatabase(): Promise<void> {
  try {
    await db.open();
    console.log('[TacWriteDB] Database initialized successfully');
  } catch (error) {
    console.error('[TacWriteDB] Failed to initialize database:', error);
    throw error;
  }
}

// Database cleanup (for logout)
export async function clearDatabase(): Promise<void> {
  await db.transaction('rw', [
    db.documents,
    db.documentContents,
    db.documentVersions,
    db.pendingSyncQueue,
    db.userSessions,
    db.appState,
  ], async () => {
    await db.documents.clear();
    await db.documentContents.clear();
    await db.documentVersions.clear();
    await db.pendingSyncQueue.clear();
    await db.userSessions.clear();
    await db.appState.clear();
  });
  console.log('[TacWriteDB] Database cleared');
}

// Clear only user-specific data (keep app state)
export async function clearUserData(): Promise<void> {
  await db.transaction('rw', [
    db.documents,
    db.documentContents,
    db.documentVersions,
    db.pendingSyncQueue,
    db.userSessions,
  ], async () => {
    await db.documents.clear();
    await db.documentContents.clear();
    await db.documentVersions.clear();
    await db.pendingSyncQueue.clear();
    await db.userSessions.clear();
  });
  console.log('[TacWriteDB] User data cleared');
}
