/**
 * Message List Component (T129)
 * 
 * Renders a list of chat messages with auto-scroll.
 * Supports streaming messages, retry, and apply actions.
 */

import React, { useRef, useEffect, useCallback } from 'react';
import { MessageBubble, MessageBubbleProps } from './MessageBubble';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  error?: string;
  metadata?: {
    model?: string;
    tokens?: number;
    quality?: number;
  };
}

interface MessageListProps {
  messages: Message[];
  isStreaming?: boolean;
  onRetry?: (messageId: string) => void;
  onApply?: (messageId: string) => void;
  className?: string;
}

export function MessageList({
  messages,
  isStreaming = false,
  onRetry,
  onApply,
  className = '',
}: MessageListProps): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isStreaming]);

  // Group consecutive messages by role for better visual grouping
  const groupedMessages = groupConsecutiveMessages(messages);

  if (messages.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center h-full p-6 ${className}`}>
        <div className="w-16 h-16 mb-4 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
          <svg className="w-8 h-8 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">
          Start a conversation
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-xs">
          Ask questions about your writing, get suggestions, or explore ideas with AI assistance.
        </p>
        
        {/* Quick start suggestions */}
        <div className="mt-6 flex flex-wrap gap-2 justify-center">
          {[
            'Help me with this paragraph',
            'Suggest a better opening',
            'What's the tone of my text?',
          ].map((suggestion, index) => (
            <button
              key={index}
              className="px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-full hover:bg-purple-100 dark:hover:bg-purple-900/30 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`flex-1 overflow-y-auto px-3 py-4 space-y-4 ${className}`}
    >
      {groupedMessages.map((group, groupIndex) => (
        <div key={groupIndex} className="space-y-1">
          {group.map((message, messageIndex) => (
            <MessageBubble
              key={message.id}
              message={message}
              showAvatar={messageIndex === 0}
              showTimestamp={messageIndex === group.length - 1}
              onRetry={message.error ? () => onRetry?.(message.id) : undefined}
              onApply={
                message.role === 'assistant' && !message.error
                  ? () => onApply?.(message.id)
                  : undefined
              }
            />
          ))}
        </div>
      ))}

      {/* Typing indicator when streaming */}
      {isStreaming && !messages[messages.length - 1]?.isStreaming && (
        <div className="flex items-center gap-2 px-4 py-2">
          <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
            <span>✨</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      )}

      {/* Bottom anchor for auto-scroll */}
      <div ref={bottomRef} />
    </div>
  );
}

/**
 * Group consecutive messages by role
 */
function groupConsecutiveMessages(messages: Message[]): Message[][] {
  const groups: Message[][] = [];
  let currentGroup: Message[] = [];
  let currentRole: string | null = null;

  for (const message of messages) {
    if (message.role !== currentRole) {
      if (currentGroup.length > 0) {
        groups.push(currentGroup);
      }
      currentGroup = [message];
      currentRole = message.role;
    } else {
      currentGroup.push(message);
    }
  }

  if (currentGroup.length > 0) {
    groups.push(currentGroup);
  }

  return groups;
}

/**
 * Date separator component
 */
export function DateSeparator({ date }: { date: Date }): React.ReactElement {
  const formatDate = (d: Date): string => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (d.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (d.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return d.toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });
    }
  };

  return (
    <div className="flex items-center gap-4 py-4">
      <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
      <span className="text-xs text-gray-400 font-medium">
        {formatDate(date)}
      </span>
      <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
    </div>
  );
}

export default MessageList;
