/**
 * Tag filtering component for document sidebar.
 * T087: Implement tag filtering
 */

import React, { useState, useCallback, useMemo } from 'react';
import { Tag, ChevronDown, ChevronUp, X, Filter } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';

interface TagFilterProps {
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
  className?: string;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

// Color palette for tags
const TAG_COLORS = [
  { bg: 'bg-blue-100', text: 'text-blue-700', activeBg: 'bg-blue-500' },
  { bg: 'bg-green-100', text: 'text-green-700', activeBg: 'bg-green-500' },
  { bg: 'bg-purple-100', text: 'text-purple-700', activeBg: 'bg-purple-500' },
  { bg: 'bg-orange-100', text: 'text-orange-700', activeBg: 'bg-orange-500' },
  { bg: 'bg-pink-100', text: 'text-pink-700', activeBg: 'bg-pink-500' },
  { bg: 'bg-cyan-100', text: 'text-cyan-700', activeBg: 'bg-cyan-500' },
  { bg: 'bg-amber-100', text: 'text-amber-700', activeBg: 'bg-amber-500' },
  { bg: 'bg-indigo-100', text: 'text-indigo-700', activeBg: 'bg-indigo-500' },
];

function getTagColor(tag: string): typeof TAG_COLORS[0] {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = ((hash << 5) - hash) + tag.charCodeAt(i);
    hash = hash & hash;
  }
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

interface TagCount {
  tag: string;
  count: number;
}

export const TagFilter: React.FC<TagFilterProps> = ({
  selectedTags,
  onTagsChange,
  className = '',
  collapsed = false,
  onCollapsedChange,
}) => {
  const [showAll, setShowAll] = useState(false);

  // Get all tags with counts from documents
  const tagCounts = useLiveQuery(async () => {
    const documents = await db.documents
      .filter((doc) => !doc.deletedAt)
      .toArray();

    const counts: Record<string, number> = {};
    for (const doc of documents) {
      for (const tag of doc.tags || []) {
        counts[tag] = (counts[tag] || 0) + 1;
      }
    }

    return Object.entries(counts)
      .map(([tag, count]): TagCount => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  }, []);

  // Display tags (show top 8 or all)
  const displayTags = useMemo(() => {
    if (!tagCounts) return [];
    return showAll ? tagCounts : tagCounts.slice(0, 8);
  }, [tagCounts, showAll]);

  // Toggle tag selection
  const toggleTag = useCallback(
    (tag: string) => {
      if (selectedTags.includes(tag)) {
        onTagsChange(selectedTags.filter((t) => t !== tag));
      } else {
        onTagsChange([...selectedTags, tag]);
      }
    },
    [selectedTags, onTagsChange]
  );

  // Clear all selected tags
  const clearAll = useCallback(() => {
    onTagsChange([]);
  }, [onTagsChange]);

  // Check if we have more tags to show
  const hasMoreTags = (tagCounts?.length ?? 0) > 8;

  if (!tagCounts || tagCounts.length === 0) {
    return null;
  }

  return (
    <div className={`${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={() => onCollapsedChange?.(!collapsed)}
          className="flex items-center gap-2 text-xs font-medium text-gray-500 uppercase hover:text-gray-700"
        >
          <Filter className="w-3.5 h-3.5" />
          Tags
          {collapsed ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5" />
          )}
        </button>

        {selectedTags.length > 0 && !collapsed && (
          <button
            onClick={clearAll}
            className="text-xs text-gray-400 hover:text-gray-600"
          >
            Clear
          </button>
        )}
      </div>

      {/* Tag pills */}
      {!collapsed && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {displayTags.map(({ tag, count }) => {
              const isSelected = selectedTags.includes(tag);
              const color = getTagColor(tag);

              return (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium transition-all ${
                    isSelected
                      ? `${color.activeBg} text-white`
                      : `${color.bg} ${color.text} hover:opacity-80`
                  }`}
                  title={`${count} document${count !== 1 ? 's' : ''}`}
                >
                  <Tag className="w-3 h-3" />
                  {tag}
                  <span className={`${isSelected ? 'opacity-80' : 'opacity-60'}`}>
                    {count}
                  </span>
                  {isSelected && (
                    <span className="ml-0.5">
                      <X className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Show more/less button */}
          {hasMoreTags && (
            <button
              onClick={() => setShowAll(!showAll)}
              className="mt-2 text-xs text-blue-500 hover:text-blue-600"
            >
              {showAll
                ? 'Show less'
                : `Show ${(tagCounts?.length ?? 0) - 8} more`}
            </button>
          )}

          {/* Selected tags summary */}
          {selectedTags.length > 0 && (
            <div className="mt-2 pt-2 border-t">
              <p className="text-xs text-gray-500">
                Filtering by {selectedTags.length} tag
                {selectedTags.length !== 1 ? 's' : ''}
              </p>
            </div>
          )}
        </>
      )}

      {/* Collapsed state with count badge */}
      {collapsed && selectedTags.length > 0 && (
        <div className="flex items-center gap-1">
          <span className="px-1.5 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
            {selectedTags.length} active
          </span>
        </div>
      )}
    </div>
  );
};

/**
 * Hook for managing tag filter state.
 */
export function useTagFilter(initialTags: string[] = []) {
  const [selectedTags, setSelectedTags] = useState<string[]>(initialTags);
  const [collapsed, setCollapsed] = useState(false);

  const clearTags = useCallback(() => {
    setSelectedTags([]);
  }, []);

  const toggleTag = useCallback((tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }, []);

  const hasFilters = selectedTags.length > 0;

  return {
    selectedTags,
    setSelectedTags,
    collapsed,
    setCollapsed,
    clearTags,
    toggleTag,
    hasFilters,
  };
}

/**
 * Inline tag filter for quick filtering.
 */
interface InlineTagFilterProps {
  availableTags: string[];
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
  className?: string;
}

export const InlineTagFilter: React.FC<InlineTagFilterProps> = ({
  availableTags,
  selectedTags,
  onTagsChange,
  className = '',
}) => {
  if (availableTags.length === 0) return null;

  return (
    <div className={`flex items-center gap-1 overflow-x-auto ${className}`}>
      {availableTags.slice(0, 5).map((tag) => {
        const isSelected = selectedTags.includes(tag);
        const color = getTagColor(tag);

        return (
          <button
            key={tag}
            onClick={() =>
              onTagsChange(
                isSelected
                  ? selectedTags.filter((t) => t !== tag)
                  : [...selectedTags, tag]
              )
            }
            className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-medium transition-all ${
              isSelected
                ? `${color.activeBg} text-white`
                : `${color.bg} ${color.text} opacity-60 hover:opacity-100`
            }`}
          >
            {tag}
          </button>
        );
      })}
    </div>
  );
};

export default TagFilter;
