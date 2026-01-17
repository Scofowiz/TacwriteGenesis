/**
 * Document sidebar list component.
 * T070: Create document sidebar component
 */

import React, { useMemo, useState } from 'react';
import { FileText, Plus, Search, FolderOpen, Clock, Star, MoreHorizontal } from 'lucide-react';
import { DocumentCard, type DocumentCardData } from './DocumentCard';

interface DocumentListProps {
  documents: DocumentCardData[];
  activeDocumentId?: string;
  onSelect: (documentId: string) => void;
  onCreate: () => void;
  onDuplicate: (documentId: string) => void;
  onDelete: (documentId: string) => void;
  onRename: (documentId: string, newTitle: string) => void;
  onFavorite?: (documentId: string) => void;
  className?: string;
  isLoading?: boolean;
}

type SortOption = 'updated' | 'created' | 'title' | 'wordCount';
type FilterOption = 'all' | 'favorites' | 'recent';

export const DocumentList: React.FC<DocumentListProps> = ({
  documents,
  activeDocumentId,
  onSelect,
  onCreate,
  onDuplicate,
  onDelete,
  onRename,
  onFavorite,
  className = '',
  isLoading = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('updated');
  const [filterBy, setFilterBy] = useState<FilterOption>('all');
  const [showSortMenu, setShowSortMenu] = useState(false);

  // Filter documents
  const filteredDocuments = useMemo(() => {
    let filtered = [...documents];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (doc) =>
          doc.title.toLowerCase().includes(query) ||
          doc.tags?.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    // Apply category filter
    switch (filterBy) {
      case 'favorites':
        filtered = filtered.filter((doc) => doc.isFavorite);
        break;
      case 'recent':
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        filtered = filtered.filter((doc) => new Date(doc.updatedAt) > weekAgo);
        break;
    }

    // Apply sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'updated':
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        case 'created':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'title':
          return a.title.localeCompare(b.title);
        case 'wordCount':
          return (b.wordCount ?? 0) - (a.wordCount ?? 0);
        default:
          return 0;
      }
    });

    return filtered;
  }, [documents, searchQuery, sortBy, filterBy]);

  return (
    <div className={`flex flex-col h-full bg-gray-50 ${className}`}>
      {/* Header */}
      <div className="p-4 border-b bg-white">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-800">Documents</h2>
          <button
            onClick={onCreate}
            className="p-2 text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors"
            title="New document"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents..."
            className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-1 mt-3">
          <FilterButton
            active={filterBy === 'all'}
            onClick={() => setFilterBy('all')}
            icon={<FolderOpen className="w-3.5 h-3.5" />}
            label="All"
          />
          <FilterButton
            active={filterBy === 'recent'}
            onClick={() => setFilterBy('recent')}
            icon={<Clock className="w-3.5 h-3.5" />}
            label="Recent"
          />
          <FilterButton
            active={filterBy === 'favorites'}
            onClick={() => setFilterBy('favorites')}
            icon={<Star className="w-3.5 h-3.5" />}
            label="Favorites"
          />

          {/* Sort menu */}
          <div className="relative ml-auto">
            <button
              onClick={() => setShowSortMenu(!showSortMenu)}
              className="p-1.5 rounded hover:bg-gray-200 transition-colors"
              title="Sort options"
            >
              <MoreHorizontal className="w-4 h-4 text-gray-500" />
            </button>

            {showSortMenu && (
              <div className="absolute right-0 top-full mt-1 w-40 bg-white border rounded-lg shadow-lg z-10">
                <SortMenuItem
                  active={sortBy === 'updated'}
                  onClick={() => { setSortBy('updated'); setShowSortMenu(false); }}
                  label="Last updated"
                />
                <SortMenuItem
                  active={sortBy === 'created'}
                  onClick={() => { setSortBy('created'); setShowSortMenu(false); }}
                  label="Date created"
                />
                <SortMenuItem
                  active={sortBy === 'title'}
                  onClick={() => { setSortBy('title'); setShowSortMenu(false); }}
                  label="Title A-Z"
                />
                <SortMenuItem
                  active={sortBy === 'wordCount'}
                  onClick={() => { setSortBy('wordCount'); setShowSortMenu(false); }}
                  label="Word count"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Document list */}
      <div className="flex-1 overflow-y-auto p-2">
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent" />
          </div>
        ) : filteredDocuments.length === 0 ? (
          <EmptyState
            hasDocuments={documents.length > 0}
            searchQuery={searchQuery}
            onCreate={onCreate}
          />
        ) : (
          <div className="space-y-1">
            {filteredDocuments.map((doc) => (
              <DocumentCard
                key={doc.id}
                document={doc}
                isActive={doc.id === activeDocumentId}
                onClick={() => onSelect(doc.id)}
                onDuplicate={() => onDuplicate(doc.id)}
                onDelete={() => onDelete(doc.id)}
                onRename={(newTitle) => onRename(doc.id, newTitle)}
                onFavorite={onFavorite ? () => onFavorite(doc.id) : undefined}
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer stats */}
      <div className="p-3 border-t bg-white text-xs text-gray-500">
        {filteredDocuments.length} of {documents.length} documents
      </div>
    </div>
  );
};

// Helper components

interface FilterButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}

const FilterButton: React.FC<FilterButtonProps> = ({ active, onClick, icon, label }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg transition-colors ${
      active
        ? 'bg-blue-100 text-blue-700'
        : 'text-gray-600 hover:bg-gray-200'
    }`}
  >
    {icon}
    {label}
  </button>
);

interface SortMenuItemProps {
  active: boolean;
  onClick: () => void;
  label: string;
}

const SortMenuItem: React.FC<SortMenuItemProps> = ({ active, onClick, label }) => (
  <button
    onClick={onClick}
    className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-100 transition-colors ${
      active ? 'text-blue-600 font-medium' : 'text-gray-700'
    }`}
  >
    {label}
  </button>
);

interface EmptyStateProps {
  hasDocuments: boolean;
  searchQuery: string;
  onCreate: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ hasDocuments, searchQuery, onCreate }) => (
  <div className="flex flex-col items-center justify-center h-48 text-center p-4">
    <FileText className="w-10 h-10 text-gray-300 mb-3" />
    {searchQuery ? (
      <>
        <p className="text-sm text-gray-500">No documents match "{searchQuery}"</p>
        <p className="text-xs text-gray-400 mt-1">Try a different search term</p>
      </>
    ) : hasDocuments ? (
      <p className="text-sm text-gray-500">No documents in this filter</p>
    ) : (
      <>
        <p className="text-sm text-gray-500 mb-2">No documents yet</p>
        <button
          onClick={onCreate}
          className="text-sm text-blue-500 hover:text-blue-600 transition-colors"
        >
          Create your first document
        </button>
      </>
    )}
  </div>
);

export default DocumentList;
