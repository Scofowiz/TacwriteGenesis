/**
 * Search input component for documents.
 * T084: Create search input component
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Search, X, Loader2, Command } from 'lucide-react';
import { useDocumentSearch, type SearchResult } from '../../hooks/useDocumentSearch';

interface SearchInputProps {
  onSelect?: (documentId: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  showShortcut?: boolean;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  onSelect,
  placeholder = 'Search documents...',
  className = '',
  autoFocus = false,
  showShortcut = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    query,
    setQuery,
    results,
    isSearching,
    recentSearches,
    clearRecentSearches,
    addToRecent,
  } = useDocumentSearch();

  // Open/close handlers
  const openSearch = useCallback(() => {
    setIsOpen(true);
    setSelectedIndex(0);
    setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  const closeSearch = useCallback(() => {
    setIsOpen(false);
    setQuery('');
    setSelectedIndex(0);
  }, [setQuery]);

  // Handle selection
  const handleSelect = useCallback(
    (result: SearchResult) => {
      addToRecent(query);
      onSelect?.(result.id);
      closeSearch();
    },
    [query, addToRecent, onSelect, closeSearch]
  );

  // Handle recent search click
  const handleRecentClick = useCallback(
    (term: string) => {
      setQuery(term);
      inputRef.current?.focus();
    },
    [setQuery]
  );

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < results.length - 1 ? prev + 1 : prev
          );
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (results[selectedIndex]) {
            handleSelect(results[selectedIndex]);
          }
          break;
        case 'Escape':
          e.preventDefault();
          closeSearch();
          break;
      }
    },
    [results, selectedIndex, handleSelect, closeSearch]
  );

  // Global keyboard shortcut (Cmd+K)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) {
          closeSearch();
        } else {
          openSearch();
        }
      }
    };

    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => document.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isOpen, openSearch, closeSearch]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        closeSearch();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () =>
        document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen, closeSearch]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Search trigger button */}
      <button
        onClick={openSearch}
        className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-500 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
      >
        <Search className="w-4 h-4" />
        <span className="flex-1 text-left">{placeholder}</span>
        {showShortcut && (
          <kbd className="hidden sm:flex items-center gap-1 px-1.5 py-0.5 text-xs bg-white border rounded">
            <Command className="w-3 h-3" />K
          </kbd>
        )}
      </button>

      {/* Search modal */}
      {isOpen && (
        <div className="absolute top-0 left-0 right-0 z-50">
          <div className="bg-white rounded-lg shadow-2xl border overflow-hidden">
            {/* Search input */}
            <div className="flex items-center gap-2 px-4 py-3 border-b">
              <Search className="w-5 h-5 text-gray-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                autoFocus={autoFocus}
                className="flex-1 text-base outline-none"
              />
              {isSearching && (
                <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
              )}
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Results */}
            <div className="max-h-80 overflow-y-auto">
              {results.length > 0 ? (
                <div className="py-2">
                  {results.map((result, index) => (
                    <button
                      key={result.id}
                      onClick={() => handleSelect(result)}
                      className={`w-full flex items-start gap-3 px-4 py-2 text-left transition-colors ${
                        index === selectedIndex
                          ? 'bg-blue-50'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-800 truncate">
                          <HighlightMatch text={result.title} query={query} />
                        </div>
                        {result.preview && (
                          <div className="text-sm text-gray-500 truncate mt-0.5">
                            <HighlightMatch
                              text={result.preview}
                              query={query}
                            />
                          </div>
                        )}
                        <div className="flex items-center gap-2 mt-1 text-xs text-gray-400">
                          <span>{result.wordCount} words</span>
                          {result.tags.length > 0 && (
                            <>
                              <span>•</span>
                              <span>{result.tags.slice(0, 2).join(', ')}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <span className="text-xs text-gray-400">
                        {Math.round(result.relevance * 100)}%
                      </span>
                    </button>
                  ))}
                </div>
              ) : query ? (
                <div className="py-8 text-center text-gray-500">
                  {isSearching ? 'Searching...' : 'No documents found'}
                </div>
              ) : recentSearches.length > 0 ? (
                <div className="py-2">
                  <div className="flex items-center justify-between px-4 py-2">
                    <span className="text-xs font-medium text-gray-500 uppercase">
                      Recent Searches
                    </span>
                    <button
                      onClick={clearRecentSearches}
                      className="text-xs text-gray-400 hover:text-gray-600"
                    >
                      Clear
                    </button>
                  </div>
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      onClick={() => handleRecentClick(term)}
                      className="w-full flex items-center gap-2 px-4 py-2 text-left text-gray-700 hover:bg-gray-50"
                    >
                      <Search className="w-4 h-4 text-gray-400" />
                      {term}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-gray-500">
                  Start typing to search
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-4 py-2 border-t bg-gray-50 text-xs text-gray-500">
              <div className="flex items-center gap-3">
                <span>
                  <kbd className="px-1 py-0.5 bg-white border rounded">↑↓</kbd>{' '}
                  to navigate
                </span>
                <span>
                  <kbd className="px-1 py-0.5 bg-white border rounded">↵</kbd>{' '}
                  to select
                </span>
              </div>
              <span>
                <kbd className="px-1 py-0.5 bg-white border rounded">esc</kbd>{' '}
                to close
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper component for highlighting matches
interface HighlightMatchProps {
  text: string;
  query: string;
}

const HighlightMatch: React.FC<HighlightMatchProps> = ({ text, query }) => {
  if (!query.trim()) return <>{text}</>;

  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="bg-yellow-200 text-inherit">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
};

export default SearchInput;
