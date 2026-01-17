/**
 * Document duplication service.
 * T073: Implement document duplication
 */

import { v4 as uuidv4 } from 'uuid';
import { db, type Document } from '../../db';
import * as Y from 'yjs';

export interface DuplicateOptions {
  /** New title for the duplicate */
  title?: string;
  /** Include version history */
  includeHistory?: boolean;
  /** Include tags */
  includeTags?: boolean;
  /** Target project */
  projectId?: string;
  /** Target folder */
  folderId?: string;
}

export interface DuplicateResult {
  document: Document;
  ydoc: Y.Doc;
}

/**
 * Duplicate an existing document.
 */
export async function duplicateDocument(
  sourceId: string,
  options: DuplicateOptions = {}
): Promise<DuplicateResult> {
  // Get source document
  const source = await db.documents.get(sourceId);
  if (!source) {
    throw new Error(`Document not found: ${sourceId}`);
  }

  const id = uuidv4();
  const now = new Date().toISOString();

  // Create new Yjs document
  const ydoc = new Y.Doc();
  const ytext = ydoc.getText('content');

  // If source has Yjs state, apply it to new doc
  if (source.yjsState) {
    // First apply source state to get content
    const sourceDoc = new Y.Doc();
    Y.applyUpdate(sourceDoc, source.yjsState);
    const content = sourceDoc.getText('content').toString();
    ytext.insert(0, content);
    sourceDoc.destroy();
  } else if (source.content) {
    ytext.insert(0, source.content);
  }

  // Encode new Yjs state
  const yjsState = Y.encodeStateAsUpdate(ydoc);

  // Generate duplicate title
  const generateDuplicateTitle = (originalTitle: string): string => {
    // Check for existing " (Copy)" or " (Copy N)" suffix
    const copyRegex = /\s*\(Copy(?:\s+(\d+))?\)$/;
    const match = originalTitle.match(copyRegex);
    
    if (match) {
      const copyNum = match[1] ? parseInt(match[1], 10) + 1 : 2;
      return originalTitle.replace(copyRegex, ` (Copy ${copyNum})`);
    }
    
    return `${originalTitle} (Copy)`;
  };

  // Create duplicate document
  const document: Document = {
    id,
    title: options.title || generateDuplicateTitle(source.title),
    content: source.content,
    createdAt: now,
    updatedAt: now,
    syncedAt: null,
    deletedAt: null,
    version: 1,
    wordCount: source.wordCount,
    yjsState,
    tags: options.includeTags !== false ? [...(source.tags || [])] : [],
    projectId: options.projectId ?? source.projectId,
    folderId: options.folderId ?? source.folderId,
    isFavorite: false,
    localOnly: true,
  };

  // Save to IndexedDB
  await db.documents.add(document);

  // Add initial version
  await db.versions.add({
    id: uuidv4(),
    documentId: id,
    content: source.content,
    createdAt: now,
    version: 1,
    wordCount: source.wordCount,
    title: document.title,
    isAutoSave: false,
  });

  // Optionally copy version history
  if (options.includeHistory) {
    const sourceVersions = await db.versions
      .where('documentId')
      .equals(sourceId)
      .toArray();

    // Copy versions (skip the one we just created)
    const versionCopies = sourceVersions
      .filter((v) => v.version > 1) // Skip initial version
      .map((v) => ({
        id: uuidv4(),
        documentId: id,
        content: v.content,
        createdAt: v.createdAt,
        version: v.version,
        wordCount: v.wordCount,
        title: v.title,
        isAutoSave: v.isAutoSave,
      }));

    if (versionCopies.length > 0) {
      await db.versions.bulkAdd(versionCopies);
    }
  }

  console.log('[DocumentDuplicate] Duplicated document:', sourceId, '->', id);

  return { document, ydoc };
}

/**
 * Duplicate multiple documents.
 */
export async function batchDuplicate(
  sourceIds: string[],
  options: Omit<DuplicateOptions, 'title'> = {}
): Promise<Document[]> {
  const results = await Promise.all(
    sourceIds.map((id) => duplicateDocument(id, options))
  );
  return results.map((r) => r.document);
}

/**
 * Create a template from an existing document.
 */
export async function createTemplate(
  sourceId: string,
  templateName: string
): Promise<Document> {
  const { document } = await duplicateDocument(sourceId, {
    title: `[Template] ${templateName}`,
    includeTags: true,
    includeHistory: false,
  });

  // Mark as template (could add a template flag to schema)
  await db.documents.update(document.id, {
    tags: [...(document.tags || []), '__template__'],
  });

  return document;
}

export default {
  duplicateDocument,
  batchDuplicate,
  createTemplate,
};
