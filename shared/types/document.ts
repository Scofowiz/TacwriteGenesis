/**
 * Document-related TypeScript types for TacWrite.
 * 
 * These types are shared between frontend and backend (via codegen for Python).
 */

/** Unique identifier for documents */
export type DocumentId = string;

/** Unique identifier for document versions */
export type VersionId = string;

/** Unique identifier for users */
export type UserId = string;

/** Document status enum */
export enum DocumentStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  ARCHIVED = 'archived',
  DELETED = 'deleted',
}

/** Document visibility/sharing level */
export enum DocumentVisibility {
  PRIVATE = 'private',
  SHARED = 'shared',
  PUBLIC = 'public',
}

/** Document type/category */
export enum DocumentType {
  DOCUMENT = 'document',
  TEMPLATE = 'template',
  NOTE = 'note',
}

/**
 * Core document metadata.
 * Does NOT include content - that's in DocumentContent.
 */
export interface DocumentMetadata {
  id: DocumentId;
  userId: UserId;
  title: string;
  status: DocumentStatus;
  visibility: DocumentVisibility;
  type: DocumentType;
  projectId: string | null;
  tags: string[];
  wordCount: number;
  characterCount: number;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
  lastSyncedAt: string | null; // ISO 8601
}

/**
 * Document content stored separately for performance.
 * Content is stored as both JSON (for TipTap) and HTML (for export).
 */
export interface DocumentContent {
  documentId: DocumentId;
  contentJson: Record<string, unknown>; // TipTap JSON format
  contentHtml: string;
  crdtState: Uint8Array | null; // Yjs encoded state
  lastEditedAt: string; // ISO 8601
}

/**
 * Full document including metadata and content.
 */
export interface Document extends DocumentMetadata {
  content: DocumentContent;
}

/**
 * Document version for history tracking.
 */
export interface DocumentVersion {
  id: VersionId;
  documentId: DocumentId;
  versionNumber: number;
  contentJson: Record<string, unknown>;
  contentHtml: string;
  crdtState: Uint8Array | null;
  wordCount: number;
  characterCount: number;
  changeDescription: string | null;
  createdAt: string; // ISO 8601
  createdBy: UserId;
  isAutoSave: boolean;
}

/**
 * Document creation input.
 */
export interface CreateDocumentInput {
  title: string;
  type?: DocumentType;
  projectId?: string | null;
  templateId?: DocumentId | null;
  initialContent?: Record<string, unknown>;
}

/**
 * Document update input.
 */
export interface UpdateDocumentInput {
  title?: string;
  status?: DocumentStatus;
  visibility?: DocumentVisibility;
  projectId?: string | null;
  tags?: string[];
}

/**
 * Document content update input.
 */
export interface UpdateDocumentContentInput {
  contentJson: Record<string, unknown>;
  contentHtml?: string;
  crdtState?: Uint8Array;
  createVersion?: boolean;
  versionDescription?: string;
}

/**
 * Document list query parameters.
 */
export interface DocumentListParams {
  status?: DocumentStatus;
  type?: DocumentType;
  projectId?: string | null;
  tags?: string[];
  search?: string;
  sortBy?: 'title' | 'createdAt' | 'updatedAt' | 'wordCount';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

/**
 * Paginated document list response.
 */
export interface DocumentListResponse {
  documents: DocumentMetadata[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

/**
 * Document sync state for offline support.
 */
export interface DocumentSyncState {
  documentId: DocumentId;
  localVersion: number;
  remoteVersion: number;
  pendingChanges: number;
  lastSyncAttempt: string | null;
  syncError: string | null;
  isSyncing: boolean;
}

/**
 * Document statistics.
 */
export interface DocumentStats {
  wordCount: number;
  characterCount: number;
  paragraphCount: number;
  sentenceCount: number;
  readingTimeMinutes: number;
  speakingTimeMinutes: number;
}
