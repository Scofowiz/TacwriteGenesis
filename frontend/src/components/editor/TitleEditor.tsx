/**
 * Inline title editor component.
 * T074: Implement inline title editing
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Edit2, Check, X } from 'lucide-react';

interface TitleEditorProps {
  title: string;
  onChange: (newTitle: string) => void;
  onSave?: (newTitle: string) => Promise<void>;
  placeholder?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  editable?: boolean;
  autoFocus?: boolean;
}

export const TitleEditor: React.FC<TitleEditorProps> = ({
  title,
  onChange,
  onSave,
  placeholder = 'Untitled Document',
  className = '',
  size = 'lg',
  editable = true,
  autoFocus = false,
}) => {
  const [isEditing, setIsEditing] = useState(autoFocus);
  const [editValue, setEditValue] = useState(title);
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const originalValueRef = useRef(title);

  // Size classes
  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-xl',
    xl: 'text-2xl',
  };

  // Sync with external title changes
  useEffect(() => {
    if (!isEditing) {
      setEditValue(title);
      originalValueRef.current = title;
    }
  }, [title, isEditing]);

  // Focus input when editing starts
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // Handle save
  const handleSave = useCallback(async () => {
    const trimmedValue = editValue.trim();
    
    // Don't save if empty or unchanged
    if (!trimmedValue) {
      setEditValue(originalValueRef.current);
      setIsEditing(false);
      return;
    }

    if (trimmedValue === originalValueRef.current) {
      setIsEditing(false);
      return;
    }

    // Update local state immediately
    onChange(trimmedValue);

    // If async save provided, call it
    if (onSave) {
      setIsSaving(true);
      try {
        await onSave(trimmedValue);
        originalValueRef.current = trimmedValue;
      } catch (error) {
        console.error('[TitleEditor] Save failed:', error);
        // Revert on error
        setEditValue(originalValueRef.current);
        onChange(originalValueRef.current);
      } finally {
        setIsSaving(false);
      }
    } else {
      originalValueRef.current = trimmedValue;
    }

    setIsEditing(false);
  }, [editValue, onChange, onSave]);

  // Handle cancel
  const handleCancel = useCallback(() => {
    setEditValue(originalValueRef.current);
    setIsEditing(false);
  }, []);

  // Handle key events
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSave();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleCancel();
      }
    },
    [handleSave, handleCancel]
  );

  // Handle blur (auto-save)
  const handleBlur = useCallback(() => {
    // Small delay to allow button clicks to register
    setTimeout(() => {
      if (isEditing) {
        handleSave();
      }
    }, 150);
  }, [isEditing, handleSave]);

  // Handle double-click to edit
  const handleDoubleClick = useCallback(() => {
    if (editable && !isEditing) {
      setIsEditing(true);
    }
  }, [editable, isEditing]);

  // Render editing state
  if (isEditing) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <input
          ref={inputRef}
          type="text"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={isSaving}
          className={`flex-1 px-2 py-1 font-semibold border border-blue-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${sizeClasses[size]}`}
          aria-label="Document title"
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="p-1.5 text-green-600 hover:bg-green-100 rounded transition-colors"
          title="Save"
          aria-label="Save title"
        >
          {isSaving ? (
            <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
          ) : (
            <Check className="w-4 h-4" />
          )}
        </button>
        <button
          type="button"
          onClick={handleCancel}
          disabled={isSaving}
          className="p-1.5 text-gray-500 hover:bg-gray-100 rounded transition-colors"
          title="Cancel"
          aria-label="Cancel editing"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Render display state
  return (
    <div
      className={`group flex items-center gap-2 ${className}`}
      onDoubleClick={handleDoubleClick}
    >
      <h1
        className={`font-semibold text-gray-800 ${sizeClasses[size]} ${
          editable ? 'cursor-pointer' : ''
        }`}
        title={editable ? 'Double-click to edit' : undefined}
      >
        {title || <span className="text-gray-400">{placeholder}</span>}
      </h1>
      {editable && (
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="p-1 text-gray-400 opacity-0 group-hover:opacity-100 hover:text-gray-600 hover:bg-gray-100 rounded transition-all"
          title="Edit title"
          aria-label="Edit title"
        >
          <Edit2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

/**
 * Hook for managing title editing state.
 */
export function useTitleEditor(initialTitle: string) {
  const [title, setTitle] = useState(initialTitle);
  const [isEditing, setIsEditing] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const updateTitle = useCallback((newTitle: string) => {
    setTitle(newTitle);
    setIsDirty(newTitle !== initialTitle);
  }, [initialTitle]);

  const reset = useCallback(() => {
    setTitle(initialTitle);
    setIsDirty(false);
    setIsEditing(false);
  }, [initialTitle]);

  return {
    title,
    setTitle: updateTitle,
    isEditing,
    setIsEditing,
    isDirty,
    reset,
  };
}

export default TitleEditor;
