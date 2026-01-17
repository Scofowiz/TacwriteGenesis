/**
 * Client-side document search hook.
 * T085: Implement client-side search
 */

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';

export interface SearchResult {
  id: string;
  title: string;
  preview: string;
  wordCount: number;
  tags: string[];
  relevance: number;
  matchedFields: string[];
  updatedAt: string;
}

interface UseDocumentSearchOptions {
  /** Debounce delay in ms */
  debounceMs?: number;
  /** Maximum results to return */
  maxResults?: number;
  /** Include deleted documents */
  includeDeleted?: boolean;
  /** Minimum query length to search */
  minQueryLength?: number;
}

const DEFAULT_OPTIONS: UseDocumentSearchOptions = {
  debounceMs: 150,
  maxResults: 20,
  includeDeleted: false,
  minQueryLength: 2,
};

const RECENT_SEARCHES_KEY = 'tacwrite_recent_searches';
const MAX_RECENT_SEARCHES = 5;

/**
 * Hook for searching documents locally with IndexedDB.
 */
export function useDocumentSearch(options: UseDocumentSearchOptions = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) {
        setRecentSearches(JSON.parse(stored));
      }
    } catch {
      // Ignore errors
    }
  }, []);

  // Debounce query
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedQuery(query);
      setIsSearching(false);
    }, opts.debounceMs);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [query, opts.debounceMs]);

  // Get all documents for searching
  const documents = useLiveQuery(
    () =>
      db.documents
        .filter((doc) => opts.includeDeleted || !doc.deletedAt)
        .toArray(),
    [opts.includeDeleted]
  );

  // Search documents
  const results = useMemo<SearchResult[]>(() => {
    if (!debouncedQuery.trim() || debouncedQuery.length < opts.minQueryLength!) {
      return [];
    }

    if (!documents) {
      return [];
    }

    const queryLower = debouncedQuery.toLowerCase();
    const queryWords = queryLower.split(/\s+/).filter(Boolean);

    const scored = documents
      .map((doc) => {
        const titleLower = doc.title.toLowerCase();
        const contentLower = (doc.content || '').toLowerCase();
        const tagsLower = (doc.tags || []).map((t) => t.toLowerCase());

        let relevance = 0;
        const matchedFields: string[] = [];

        // Title matching (highest weight)
        if (titleLower.includes(queryLower)) {
          matchedFields.push('title');
          if (titleLower === queryLower) {
            relevance += 1.0; // Exact match
          } else if (titleLower.startsWith(queryLower)) {
            relevance += 0.9; // Prefix match
          } else {
            relevance += 0.7; // Contains match
          }
        } else {
          // Check individual words
          const wordMatches = queryWords.filter((w) => titleLower.includes(w));
          if (wordMatches.length > 0) {
            matchedFields.push('title');
            relevance += 0.5 * (wordMatches.length / queryWords.length);
          }
        }

        // Content matching (medium weight)
        if (contentLower.includes(queryLower)) {
          matchedFields.push('content');
          const occurrences = contentLower.split(queryLower).length - 1;
          relevance += Math.min(0.3 + occurrences * 0.05, 0.5);
        } else {
          // Word matches in content
          const wordMatches = queryWords.filter((w) => contentLower.includes(w));
          if (wordMatches.length > 0) {
            matchedFields.push('content');
            relevance += 0.2 * (wordMatches.length / queryWords.length);
          }
        }

        // Tag matching (medium weight)
        const matchingTags = tagsLower.filter(
          (tag) =>
            tag.includes(queryLower) ||
            queryWords.some((w) => tag.includes(w))
        );
        if (matchingTags.length > 0) {
          matchedFields.push('tags');
          relevance += 0.3 * (matchingTags.length / Math.max(tagsLower.length, 1));
        }

        // Recency boost
        const daysSinceUpdate =
          (Date.now() - new Date(doc.updatedAt).getTime()) / (1000 * 60 * 60 * 24);
        const recencyBoost = Math.max(0, 0.1 * (1 - daysSinceUpdate / 30));
        relevance += recencyBoost;

        // Generate preview
        let preview = '';
        if (doc.content) {
          const matchIndex = contentLower.indexOf(queryLower);
          if (matchIndex >= 0) {
            const start = Math.max(0, matchIndex - 30);
            const end = Math.min(doc.content.length, matchIndex + queryLower.length + 50);
            preview = doc.content.slice(start, end);
            if (start > 0) preview = '...' + preview;
            if (end < doc.content.length) preview += '...';
          } else {
            preview = doc.content.slice(0, 80) + (doc.content.length > 80 ? '...' : '');
          }
        }

        return {
          id: doc.id,
          title: doc.title,
          preview,
          wordCount: doc.wordCount,
          tags: doc.tags || [],
          relevance,
          matchedFields,
          updatedAt: doc.updatedAt,
        };
      })
      .filter((r) => r.relevance > 0)
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, opts.maxResults);

    return scored;
  }, [documents, debouncedQuery, opts.minQueryLength, opts.maxResults]);

  // Add to recent searches
  const addToRecent = useCallback((term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;

    setRecentSearches((prev) => {
      const filtered = prev.filter((s) => s !== trimmed);
      const updated = [trimmed, ...filtered].slice(0, MAX_RECENT_SEARCHES);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch {
        // Ignore errors
      }
      return updated;
    });
  }, []);

  // Clear recent searches
  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // Ignore errors
    }
  }, []);

  // Clear search
  const clearSearch = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
  }, []);

  return {
    query,
    setQuery,
    results,
    isSearching,
    recentSearches,
    addToRecent,
    clearRecentSearches,
    clearSearch,
    totalDocuments: documents?.length ?? 0,
  };
}

/**
 * Hook for searching with specific filters.
 */
export function useFilteredSearch(
  filter: {
    tags?: string[];
    projectId?: string;
    folderId?: string;
    isFavorite?: boolean;
  },
  options: UseDocumentSearchOptions = {}
) {
  const { results: allResults, ...rest } = useDocumentSearch(options);

  const filteredResults = useMemo(() => {
    return allResults.filter((result) => {
      if (filter.tags?.length) {
        const hasTag = filter.tags.some((tag) => result.tags.includes(tag));
        if (!hasTag) return false;
      }
      if (filter.isFavorite !== undefined) {
        // Would need to check favorite status from DB
        // For now, include all
      }
      return true;
    });
  }, [allResults, filter.tags, filter.isFavorite]);

  return { results: filteredResults, ...rest };
}

export default useDocumentSearch;
