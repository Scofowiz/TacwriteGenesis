/**
 * Document creation service.
 * T072: Implement new document creation
 */

import { v4 as uuidv4 } from 'uuid';
import { db, type Document } from '../../db';
import * as Y from 'yjs';

export interface CreateDocumentOptions {
  title?: string;
  content?: string;
  tags?: string[];
  projectId?: string;
  folderId?: string;
}

export interface CreateDocumentResult {
  document: Document;
  ydoc: Y.Doc;
}

/**
 * Create a new document with initial state.
 */
export async function createDocument(
  options: CreateDocumentOptions = {}
): Promise<CreateDocumentResult> {
  const id = uuidv4();
  const now = new Date().toISOString();

  // Create Yjs document for CRDT collaboration
  const ydoc = new Y.Doc();
  const ytext = ydoc.getText('content');
  
  // Set initial content if provided
  if (options.content) {
    ytext.insert(0, options.content);
  }

  // Encode Yjs state
  const yjsState = Y.encodeStateAsUpdate(ydoc);

  // Calculate initial word count
  const content = options.content || '';
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  // Create document record
  const document: Document = {
    id,
    title: options.title || 'Untitled Document',
    content,
    createdAt: now,
    updatedAt: now,
    syncedAt: null,
    deletedAt: null,
    version: 1,
    wordCount,
    yjsState,
    tags: options.tags || [],
    projectId: options.projectId || null,
    folderId: options.folderId || null,
    isFavorite: false,
    localOnly: true,
  };

  // Save to IndexedDB
  await db.documents.add(document);

  // Add to version history
  await db.versions.add({
    id: uuidv4(),
    documentId: id,
    content,
    createdAt: now,
    version: 1,
    wordCount,
    title: document.title,
    isAutoSave: false,
  });

  console.log('[DocumentCreate] Created new document:', id);

  return { document, ydoc };
}

/**
 * Create a document from a template.
 */
export async function createFromTemplate(
  templateId: string,
  options: Omit<CreateDocumentOptions, 'content'> = {}
): Promise<CreateDocumentResult> {
  // Templates can be extended later
  const templates: Record<string, { title: string; content: string }> = {
    blank: {
      title: 'Untitled Document',
      content: '',
    },
    'blog-post': {
      title: 'Blog Post',
      content: `# Blog Post Title

## Introduction

Start your post with a compelling hook...

## Main Content

### Section 1

Your first main point...

### Section 2

Your second main point...

## Conclusion

Wrap up your thoughts...

---

*Tags: blog, writing*
`,
    },
    'short-story': {
      title: 'Short Story',
      content: `# Story Title

## Chapter 1

The story begins...

---

*Word Goal: 5,000 words*
`,
    },
    essay: {
      title: 'Essay',
      content: `# Essay Title

## Thesis

Your main argument...

## Body

### Argument 1

Supporting evidence...

### Argument 2

More evidence...

### Counter-argument

Address opposing views...

## Conclusion

Restate and conclude...

---

*References:*
`,
    },
    meeting: {
      title: 'Meeting Notes',
      content: `# Meeting Notes

**Date:** ${new Date().toLocaleDateString()}
**Attendees:** 
**Topics:**

## Agenda

1. Item 1
2. Item 2
3. Item 3

## Discussion

### Topic 1

Notes...

### Topic 2

Notes...

## Action Items

- [ ] Action 1 - Owner
- [ ] Action 2 - Owner

## Next Steps

---
`,
    },
  };

  const template = templates[templateId] || templates.blank;

  return createDocument({
    ...options,
    title: options.title || template.title,
    content: template.content,
  });
}

/**
 * Quick create with just a title.
 */
export async function quickCreate(title: string): Promise<Document> {
  const { document } = await createDocument({ title });
  return document;
}

/**
 * Batch create multiple documents.
 */
export async function batchCreate(
  documents: CreateDocumentOptions[]
): Promise<Document[]> {
  const results = await Promise.all(
    documents.map((opts) => createDocument(opts))
  );
  return results.map((r) => r.document);
}

export default {
  createDocument,
  createFromTemplate,
  quickCreate,
  batchCreate,
};
