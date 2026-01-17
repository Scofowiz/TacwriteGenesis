/**
 * Message Bubble Component (T130)
 * 
 * Renders a single chat message with role-specific styling.
 * Supports streaming, error states, and action buttons.
 */

import React, { useMemo } from 'react';
import { Message } from './MessageList';

export interface MessageBubbleProps {
  message: Message;
  showAvatar?: boolean;
  showTimestamp?: boolean;
  onRetry?: () => void;
  onApply?: () => void;
  className?: string;
}

export function MessageBubble({
  message,
  showAvatar = true,
  showTimestamp = true,
  onRetry,
  onApply,
  className = '',
}: MessageBubbleProps): React.ReactElement {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  const formattedTime = useMemo(() => {
    return message.timestamp.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    });
  }, [message.timestamp]);

  // System messages
  if (isSystem) {
    return (
      <div className={`flex justify-center py-2 ${className}`}>
        <div className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {message.content}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} ${className}`}
    >
      <div className={`flex gap-2 max-w-[85%] ${isUser ? 'flex-row-reverse' : ''}`}>
        {/* Avatar */}
        {showAvatar && (
          <div
            className={`
              flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
              ${isUser
                ? 'bg-blue-100 dark:bg-blue-900/30'
                : 'bg-purple-100 dark:bg-purple-900/30'
              }
            `}
          >
            {isUser ? (
              <svg className="w-4 h-4 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            ) : (
              <span className="text-sm">✨</span>
            )}
          </div>
        )}

        {/* Content */}
        <div className={`flex flex-col ${showAvatar ? '' : isUser ? 'mr-10' : 'ml-10'}`}>
          <div
            className={`
              px-4 py-2 rounded-2xl text-sm
              ${isUser
                ? 'bg-blue-600 text-white rounded-br-md'
                : message.error
                ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 rounded-bl-md'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-bl-md'
              }
            `}
          >
            {/* Message content */}
            {message.error ? (
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>{message.error}</span>
              </div>
            ) : (
              <FormattedContent content={message.content} isStreaming={message.isStreaming} />
            )}

            {/* Streaming indicator */}
            {message.isStreaming && (
              <span className="inline-flex ml-1">
                <span className="animate-pulse">▊</span>
              </span>
            )}
          </div>

          {/* Actions and metadata row */}
          <div className={`flex items-center gap-2 mt-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
            {/* Timestamp */}
            {showTimestamp && (
              <span className="text-[10px] text-gray-400">
                {formattedTime}
              </span>
            )}

            {/* Metadata */}
            {message.metadata?.quality !== undefined && (
              <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${
                  message.metadata.quality >= 0.8 ? 'bg-green-400' :
                  message.metadata.quality >= 0.6 ? 'bg-yellow-400' : 'bg-red-400'
                }`} />
                {Math.round(message.metadata.quality * 100)}%
              </span>
            )}

            {/* Retry button */}
            {onRetry && (
              <button
                onClick={onRetry}
                className="text-[10px] text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
              >
                Retry
              </button>
            )}

            {/* Apply button */}
            {onApply && !message.isStreaming && (
              <button
                onClick={onApply}
                className="text-[10px] text-purple-500 hover:text-purple-600 dark:text-purple-400 dark:hover:text-purple-300"
              >
                Apply
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Format message content with basic markdown support
 */
function FormattedContent({
  content,
  isStreaming,
}: {
  content: string;
  isStreaming?: boolean;
}): React.ReactElement {
  if (!content) {
    return (
      <span className="text-gray-400 italic">
        {isStreaming ? 'Thinking...' : 'No content'}
      </span>
    );
  }

  // Simple formatting: bold, italic, code
  const parts = content.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);

  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={index} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('*') && part.endsWith('*')) {
          return (
            <em key={index} className="italic">
              {part.slice(1, -1)}
            </em>
          );
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code
              key={index}
              className="px-1 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs font-mono"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        // Handle line breaks
        return part.split('\n').map((line, lineIndex, arr) => (
          <React.Fragment key={`${index}-${lineIndex}`}>
            {line}
            {lineIndex < arr.length - 1 && <br />}
          </React.Fragment>
        ));
      })}
    </>
  );
}

/**
 * Typing indicator component
 */
export function TypingIndicator({ className = '' }: { className?: string }): React.ReactElement {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
        <span className="text-sm">✨</span>
      </div>
      <div className="bg-gray-100 dark:bg-gray-800 rounded-2xl rounded-bl-md px-4 py-2">
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}

export default MessageBubble;
