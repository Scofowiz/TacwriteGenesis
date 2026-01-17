/**
 * Message Input Component (T128)
 * 
 * Text input for chat messages with send button.
 * Supports multi-line input, keyboard shortcuts, and loading state.
 */

import React, { useState, useCallback, useRef, useEffect, KeyboardEvent } from 'react';

interface MessageInputProps {
  onSend: (message: string) => void;
  onCancel?: () => void;
  isLoading?: boolean;
  placeholder?: string;
  maxLength?: number;
  className?: string;
}

export function MessageInput({
  onSend,
  onCancel,
  isLoading = false,
  placeholder = 'Type a message...',
  maxLength = 2000,
  className = '',
}: MessageInputProps): React.ReactElement {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, [value]);

  // Focus on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (trimmed && !isLoading) {
      onSend(trimmed);
      setValue('');
    }
  }, [value, isLoading, onSend]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      // Send on Enter (without Shift)
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
      
      // Cancel on Escape
      if (e.key === 'Escape' && onCancel) {
        e.preventDefault();
        onCancel();
      }
    },
    [handleSend, onCancel]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newValue = e.target.value;
      if (newValue.length <= maxLength) {
        setValue(newValue);
      }
    },
    [maxLength]
  );

  const charCount = value.length;
  const isNearLimit = charCount > maxLength * 0.9;

  return (
    <div className={`border-t border-gray-200 dark:border-gray-700 ${className}`}>
      <div className="p-3">
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={isLoading}
            rows={1}
            className={`
              w-full resize-none rounded-lg border bg-white dark:bg-gray-800
              px-3 py-2 pr-12 text-sm
              placeholder-gray-400 
              focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent
              disabled:opacity-50 disabled:cursor-not-allowed
              ${
                isNearLimit
                  ? 'border-yellow-300 dark:border-yellow-600'
                  : 'border-gray-200 dark:border-gray-700'
              }
            `}
          />

          {/* Send/Cancel button */}
          <div className="absolute right-2 bottom-2">
            {isLoading ? (
              <button
                onClick={onCancel}
                className="p-1.5 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-md transition-colors"
                title="Cancel (Esc)"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            ) : (
              <button
                onClick={handleSend}
                disabled={!value.trim()}
                className={`
                  p-1.5 rounded-md transition-colors
                  ${
                    value.trim()
                      ? 'text-purple-600 hover:bg-purple-100 dark:text-purple-400 dark:hover:bg-purple-900/30'
                      : 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
                  }
                `}
                title="Send (Enter)"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Character count and hints */}
        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span>
              {isLoading ? (
                <span className="flex items-center gap-1">
                  <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  AI is thinking...
                </span>
              ) : (
                'Enter to send, Shift+Enter for new line'
              )}
            </span>
          </div>
          
          <span
            className={`text-xs ${
              isNearLimit ? 'text-yellow-600 dark:text-yellow-400' : 'text-gray-400'
            }`}
          >
            {charCount}/{maxLength}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Suggested prompts component
 */
interface SuggestedPromptsProps {
  prompts: string[];
  onSelect: (prompt: string) => void;
  className?: string;
}

export function SuggestedPrompts({
  prompts,
  onSelect,
  className = '',
}: SuggestedPromptsProps): React.ReactElement {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {prompts.map((prompt, index) => (
        <button
          key={index}
          onClick={() => onSelect(prompt)}
          className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-full hover:bg-purple-100 dark:hover:bg-purple-900/30 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
        >
          {prompt}
        </button>
      ))}
    </div>
  );
}

export default MessageInput;
