/**
 * Chat View (T171)
 * 
 * Main chat interface component with message list and input.
 */

import React, { useRef, useEffect, useState } from 'react';
import type { ChatMessage, SuggestedAction, DocumentReference } from './types';

interface ChatViewProps {
  messages: ChatMessage[];
  onSendMessage: (content: string, reference?: DocumentReference) => void;
  onExecuteAction: (action: SuggestedAction) => void;
  onCancelResponse: () => void;
  isLoading: boolean;
  isConnected: boolean;
  selection?: string;
  placeholder?: string;
}

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  onSendMessage,
  onExecuteAction,
  onCancelResponse,
  isLoading,
  isConnected,
  selection,
  placeholder = 'Ask about your writing...',
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState('');
  const [includeSelection, setIncludeSelection] = useState(!!selection);
  
  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  // Update includeSelection when selection changes
  useEffect(() => {
    setIncludeSelection(!!selection);
  }, [selection]);
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    
    const reference = includeSelection && selection ? {
      text: selection,
      startOffset: 0,
      endOffset: selection.length,
    } : undefined;
    
    onSendMessage(input.trim(), reference);
    setInput('');
    setIncludeSelection(false);
  };
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };
  
  return (
    <div className="chat-view flex flex-col h-full">
      {/* Connection Status */}
      {!isConnected && (
        <div className="px-4 py-2 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300 text-sm text-center">
          ⚠️ AI not connected. Check your API key settings.
        </div>
      )}
      
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <EmptyState />
        )}
        
        {messages.map(message => (
          <MessageBubble
            key={message.id}
            message={message}
            onExecuteAction={onExecuteAction}
          />
        ))}
        
        {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
          <TypingIndicator />
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      {/* Selection Preview */}
      {selection && includeSelection && (
        <div className="mx-4 mb-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-blue-700 dark:text-blue-300">
              📎 Selected text
            </span>
            <button
              onClick={() => setIncludeSelection(false)}
              className="text-xs text-blue-500 hover:text-blue-700"
            >
              Remove
            </button>
          </div>
          <p className="text-xs text-blue-600 dark:text-blue-400 line-clamp-2">
            "{selection}"
          </p>
        </div>
      )}
      
      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={isLoading || !isConnected}
            rows={1}
            className="flex-1 px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
            style={{ minHeight: '44px', maxHeight: '120px' }}
          />
          
          {isLoading ? (
            <button
              type="button"
              onClick={onCancelResponse}
              className="px-4 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600"
            >
              ⏹
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || !isConnected}
              className="px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ➤
            </button>
          )}
        </div>
        
        {/* Quick Actions */}
        {!isLoading && messages.length === 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              'What should happen next?',
              'Help me describe this scene',
              'Review my last paragraph',
              'Suggest a plot twist',
            ].map(suggestion => (
              <button
                key={suggestion}
                onClick={() => onSendMessage(suggestion)}
                className="text-xs px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </form>
    </div>
  );
};

interface MessageBubbleProps {
  message: ChatMessage;
  onExecuteAction: (action: SuggestedAction) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onExecuteAction }) => {
  const isUser = message.role === 'user';
  const isAssistant = message.role === 'assistant';
  
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${
          isUser
            ? 'bg-blue-500 text-white'
            : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
        }`}
      >
        {/* Reference if any */}
        {message.reference && (
          <div className="mb-2 p-2 rounded bg-blue-400/20 text-xs">
            <span className="font-medium">Re: </span>
            <span className="italic">"{message.reference.text.slice(0, 50)}..."</span>
          </div>
        )}
        
        {/* Content */}
        <div className="text-sm whitespace-pre-wrap">
          {message.content}
          {message.isStreaming && (
            <span className="inline-block w-1.5 h-4 ml-1 bg-current animate-pulse" />
          )}
        </div>
        
        {/* Status */}
        {message.status === 'error' && (
          <div className="mt-2 text-xs text-red-300">
            Error: {message.error}
          </div>
        )}
        
        {/* Suggested Actions */}
        {isAssistant && message.suggestedActions && message.suggestedActions.length > 0 && (
          <div className="mt-3 pt-2 border-t border-gray-200 dark:border-gray-600 flex flex-wrap gap-1">
            {message.suggestedActions.map(action => (
              <button
                key={action.id}
                onClick={() => onExecuteAction(action)}
                className="text-xs px-2 py-1 rounded bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 flex items-center gap-1"
              >
                {action.icon && <span>{action.icon}</span>}
                {action.label}
              </button>
            ))}
          </div>
        )}
        
        {/* Timestamp */}
        <div className={`mt-1 text-xs opacity-60`}>
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  );
};

const TypingIndicator: React.FC = () => (
  <div className="flex justify-start">
    <div className="bg-gray-100 dark:bg-gray-700 rounded-2xl px-4 py-3">
      <div className="flex gap-1">
        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  </div>
);

const EmptyState: React.FC = () => (
  <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 dark:text-gray-400">
    <div className="text-5xl mb-4">💬</div>
    <h3 className="text-lg font-medium mb-2">Start a Conversation</h3>
    <p className="text-sm max-w-xs">
      Ask questions about your story, get suggestions, or request feedback on your writing.
    </p>
  </div>
);

export default ChatView;
