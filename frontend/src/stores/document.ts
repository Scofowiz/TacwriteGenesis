/**
 * Document store for managing documents and document list.
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { DocumentMetadata, DocumentStatus, DocumentType } from '@tacwrite/shared';

interface DocumentListParams {
  status?: DocumentStatus;
  type?: DocumentType;
  projectId?: string | null;
  tags?: string[];
  search?: string;
  sortBy?: 'title' | 'createdAt' | 'updatedAt' | 'wordCount';
  sortOrder?: 'asc' | 'desc';
}

interface DocumentState {
  // State
  documents: DocumentMetadata[];
  currentDocumentId: string | null;
  listParams: DocumentListParams;
  isLoading: boolean;
  error: string | null;
  totalCount: number;
  hasMore: boolean;

  // Actions
  setDocuments: (documents: DocumentMetadata[]) => void;
  addDocument: (document: DocumentMetadata) => void;
  updateDocument: (id: string, updates: Partial<DocumentMetadata>) => void;
  removeDocument: (id: string) => void;
  setCurrentDocumentId: (id: string | null) => void;
  setListParams: (params: Partial<DocumentListParams>) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  setPagination: (total: number, hasMore: boolean) => void;
  appendDocuments: (documents: DocumentMetadata[]) => void;
  clearDocuments: () => void;
}

const initialListParams: DocumentListParams = {
  status: undefined,
  type: undefined,
  projectId: undefined,
  tags: undefined,
  search: undefined,
  sortBy: 'updatedAt',
  sortOrder: 'desc',
};

export const useDocumentStore = create<DocumentState>()(
  devtools(
    (set, get) => ({
      // Initial state
      documents: [],
      currentDocumentId: null,
      listParams: initialListParams,
      isLoading: false,
      error: null,
      totalCount: 0,
      hasMore: false,

      // Actions
      setDocuments: documents =>
        set({ documents, isLoading: false }, false, 'documents/setDocuments'),

      addDocument: document =>
        set(
          state => ({
            documents: [document, ...state.documents],
            totalCount: state.totalCount + 1,
          }),
          false,
          'documents/addDocument'
        ),

      updateDocument: (id, updates) =>
        set(
          state => ({
            documents: state.documents.map(doc =>
              doc.id === id ? { ...doc, ...updates } : doc
            ),
          }),
          false,
          'documents/updateDocument'
        ),

      removeDocument: id =>
        set(
          state => ({
            documents: state.documents.filter(doc => doc.id !== id),
            totalCount: Math.max(0, state.totalCount - 1),
            currentDocumentId:
              state.currentDocumentId === id ? null : state.currentDocumentId,
          }),
          false,
          'documents/removeDocument'
        ),

      setCurrentDocumentId: id =>
        set({ currentDocumentId: id }, false, 'documents/setCurrentDocumentId'),

      setListParams: params =>
        set(
          state => ({
            listParams: { ...state.listParams, ...params },
          }),
          false,
          'documents/setListParams'
        ),

      setLoading: isLoading =>
        set({ isLoading }, false, 'documents/setLoading'),

      setError: error =>
        set({ error, isLoading: false }, false, 'documents/setError'),

      setPagination: (totalCount, hasMore) =>
        set({ totalCount, hasMore }, false, 'documents/setPagination'),

      appendDocuments: documents =>
        set(
          state => ({
            documents: [...state.documents, ...documents],
          }),
          false,
          'documents/appendDocuments'
        ),

      clearDocuments: () =>
        set(
          {
            documents: [],
            currentDocumentId: null,
            totalCount: 0,
            hasMore: false,
            error: null,
          },
          false,
          'documents/clearDocuments'
        ),
    }),
    { name: 'DocumentStore' }
  )
);

// Selectors
export const selectDocuments = (state: DocumentState) => state.documents;
export const selectCurrentDocumentId = (state: DocumentState) => state.currentDocumentId;
export const selectCurrentDocument = (state: DocumentState) =>
  state.documents.find(d => d.id === state.currentDocumentId) ?? null;
export const selectDocumentById = (id: string) => (state: DocumentState) =>
  state.documents.find(d => d.id === id) ?? null;
export const selectDocumentsByProject = (projectId: string) => (state: DocumentState) =>
  state.documents.filter(d => d.projectId === projectId);
export const selectDocumentsByStatus = (status: DocumentStatus) => (state: DocumentState) =>
  state.documents.filter(d => d.status === status);
export const selectIsLoading = (state: DocumentState) => state.isLoading;
export const selectError = (state: DocumentState) => state.error;
