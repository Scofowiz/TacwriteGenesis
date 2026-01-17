/**
 * Tag input component for document tagging.
 * T086: Create tag input component
 */

import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { X, Plus, Tag as TagIcon } from 'lucide-react';

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  maxTags?: number;
  className?: string;
  disabled?: boolean;
  allowCreate?: boolean;
}

// Color palette for tags
const TAG_COLORS = [
  { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200' },
  { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200' },
  { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
  { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-200' },
  { bg: 'bg-pink-100', text: 'text-pink-700', border: 'border-pink-200' },
  { bg: 'bg-cyan-100', text: 'text-cyan-700', border: 'border-cyan-200' },
  { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200' },
  { bg: 'bg-indigo-100', text: 'text-indigo-700', border: 'border-indigo-200' },
];

function getTagColor(tag: string): typeof TAG_COLORS[0] {
  // Consistent color based on tag string hash
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = ((hash << 5) - hash) + tag.charCodeAt(i);
    hash = hash & hash;
  }
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

export const TagInput: React.FC<TagInputProps> = ({
  tags,
  onChange,
  suggestions = [],
  placeholder = 'Add tags...',
  maxTags = 10,
  className = '',
  disabled = false,
  allowCreate = true,
}) => {
  const [inputValue, setInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Filter suggestions based on input
  const filteredSuggestions = useMemo(() => {
    if (!inputValue.trim()) {
      // Show all unused suggestions
      return suggestions.filter((s) => !tags.includes(s)).slice(0, 8);
    }
    
    const query = inputValue.toLowerCase();
    return suggestions
      .filter((s) => 
        !tags.includes(s) && s.toLowerCase().includes(query)
      )
      .slice(0, 8);
  }, [inputValue, suggestions, tags]);

  // Add a tag
  const addTag = useCallback(
    (tag: string) => {
      const normalized = tag.trim().toLowerCase();
      
      if (!normalized) return;
      if (tags.includes(normalized)) return;
      if (tags.length >= maxTags) return;
      
      onChange([...tags, normalized]);
      setInputValue('');
      setSelectedSuggestionIndex(0);
    },
    [tags, onChange, maxTags]
  );

  // Remove a tag
  const removeTag = useCallback(
    (tagToRemove: string) => {
      onChange(tags.filter((t) => t !== tagToRemove));
    },
    [tags, onChange]
  );

  // Handle input keydown
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case 'Enter':
        case ',':
          e.preventDefault();
          if (filteredSuggestions[selectedSuggestionIndex]) {
            addTag(filteredSuggestions[selectedSuggestionIndex]);
          } else if (allowCreate && inputValue.trim()) {
            addTag(inputValue);
          }
          break;
        case 'Tab':
          if (filteredSuggestions[selectedSuggestionIndex]) {
            e.preventDefault();
            addTag(filteredSuggestions[selectedSuggestionIndex]);
          }
          break;
        case 'Backspace':
          if (!inputValue && tags.length > 0) {
            removeTag(tags[tags.length - 1]);
          }
          break;
        case 'ArrowDown':
          e.preventDefault();
          setSelectedSuggestionIndex((prev) =>
            prev < filteredSuggestions.length - 1 ? prev + 1 : prev
          );
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedSuggestionIndex((prev) => (prev > 0 ? prev - 1 : 0));
          break;
        case 'Escape':
          setShowSuggestions(false);
          break;
      }
    },
    [
      inputValue,
      tags,
      filteredSuggestions,
      selectedSuggestionIndex,
      addTag,
      removeTag,
      allowCreate,
    ]
  );

  // Handle input change
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Check for comma separator
    if (value.includes(',')) {
      const parts = value.split(',');
      parts.slice(0, -1).forEach((part) => addTag(part));
      setInputValue(parts[parts.length - 1]);
    } else {
      setInputValue(value);
    }
    
    setSelectedSuggestionIndex(0);
  }, [addTag]);

  // Click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Tags and input container */}
      <div
        className={`flex flex-wrap items-center gap-1.5 p-2 min-h-[42px] border rounded-lg bg-white transition-colors ${
          disabled ? 'bg-gray-50 cursor-not-allowed' : 'focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500'
        }`}
        onClick={() => !disabled && inputRef.current?.focus()}
      >
        {/* Tag pills */}
        {tags.map((tag) => {
          const color = getTagColor(tag);
          return (
            <span
              key={tag}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${color.bg} ${color.text} ${color.border}`}
            >
              <TagIcon className="w-3 h-3" />
              {tag}
              {!disabled && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeTag(tag);
                  }}
                  className="p-0.5 rounded-full hover:bg-white/50 transition-colors"
                  aria-label={`Remove ${tag}`}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          );
        })}

        {/* Input field */}
        {tags.length < maxTags && !disabled && (
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => setShowSuggestions(true)}
            placeholder={tags.length === 0 ? placeholder : ''}
            className="flex-1 min-w-[100px] text-sm outline-none bg-transparent"
            disabled={disabled}
          />
        )}

        {/* Add button */}
        {tags.length < maxTags && !disabled && (
          <button
            type="button"
            onClick={() => inputRef.current?.focus()}
            className="p-1 text-gray-400 hover:text-gray-600 rounded"
            title="Add tag"
          >
            <Plus className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Tag limit warning */}
      {tags.length >= maxTags && (
        <p className="mt-1 text-xs text-amber-600">
          Maximum {maxTags} tags allowed
        </p>
      )}

      {/* Suggestions dropdown */}
      {showSuggestions && filteredSuggestions.length > 0 && !disabled && (
        <div className="absolute z-10 left-0 right-0 mt-1 py-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {filteredSuggestions.map((suggestion, index) => {
            const color = getTagColor(suggestion);
            return (
              <button
                key={suggestion}
                type="button"
                onClick={() => addTag(suggestion)}
                className={`w-full flex items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors ${
                  index === selectedSuggestionIndex
                    ? 'bg-blue-50'
                    : 'hover:bg-gray-50'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${color.bg}`} />
                {suggestion}
              </button>
            );
          })}
        </div>
      )}

      {/* Create new tag hint */}
      {showSuggestions &&
        inputValue.trim() &&
        !filteredSuggestions.includes(inputValue.trim().toLowerCase()) &&
        allowCreate &&
        !disabled && (
          <div className="absolute z-10 left-0 right-0 mt-1 py-2 px-3 bg-white border rounded-lg shadow-lg">
            <button
              type="button"
              onClick={() => addTag(inputValue)}
              className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700"
            >
              <Plus className="w-4 h-4" />
              Create "{inputValue.trim()}"
            </button>
          </div>
        )}
    </div>
  );
};

/**
 * Display-only tag list.
 */
interface TagListProps {
  tags: string[];
  onRemove?: (tag: string) => void;
  className?: string;
  size?: 'sm' | 'md';
}

export const TagList: React.FC<TagListProps> = ({
  tags,
  onRemove,
  className = '',
  size = 'md',
}) => {
  const sizeClasses = size === 'sm' ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-1 text-sm';

  return (
    <div className={`flex flex-wrap gap-1 ${className}`}>
      {tags.map((tag) => {
        const color = getTagColor(tag);
        return (
          <span
            key={tag}
            className={`inline-flex items-center gap-1 rounded-full font-medium border ${sizeClasses} ${color.bg} ${color.text} ${color.border}`}
          >
            {tag}
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(tag)}
                className="p-0.5 rounded-full hover:bg-white/50 transition-colors"
                aria-label={`Remove ${tag}`}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </span>
        );
      })}
    </div>
  );
};

export default TagInput;
