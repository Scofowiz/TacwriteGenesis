/**
 * Chat Component (T127)
 * 
 * Main chat interface for AI conversations.
 * Supports streaming responses, history, and context awareness.
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { MessageInput } from './MessageInput';
import { MessageList, Message } from './MessageList';
import { useChatHistory } from '@/services/ai/chat-history';
import { useAIStore } from '@/stores/ai-store';

interface ChatProps {
  sessionId?: string;
  selectedText?: string;
  documentContext?: {
    title?: string;
    excerpt?: string;
    wordCount?: number;
  };
  onApply?: (text: string) => void;
  className?: string;
}

export function Chat({
  sessionId: initialSessionId,
  selectedText,
  documentContext,
  onApply,
  className = '',
}: ChatProps): React.ReactElement {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const sessionIdRef = useRef<string>(initialSessionId || '');

  const { provider, isConfigured } = useAIStore();
  const { saveMessage, loadHistory, clearHistory } = useChatHistory();

  // Load history on mount
  useEffect(() => {
    if (initialSessionId) {
      loadHistory(initialSessionId).then((history) => {
        setMessages(history);
      });
    }
  }, [initialSessionId, loadHistory]);

  // Generate a new session ID if not provided
  useEffect(() => {
    if (!sessionIdRef.current) {
      sessionIdRef.current = `chat_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    }
  }, []);

  const handleSend = useCallback(
    async (content: string) => {
      if (!content.trim() || isStreaming) return;

      if (!isConfigured) {
        setError('No AI provider configured');
        return;
      }

      // Add user message
      const userMessage: Message = {
        id: `msg_${Date.now()}`,
        role: 'user',
        content,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMessage]);
      saveMessage(sessionIdRef.current, userMessage);
      setError(null);

      // Create assistant placeholder
      const assistantId = `msg_${Date.now()}_assistant`;
      const assistantMessage: Message = {
        id: assistantId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
        isStreaming: true,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setIsStreaming(true);
      setStreamingContent('');

      // Cancel any existing request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      try {
        const response = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            session_id: sessionIdRef.current,
            message: content,
            context: {
              selected_text: selectedText,
              document: documentContext,
            },
            stream: true,
          }),
          signal: abortControllerRef.current.signal,
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error(`Chat request failed: ${response.statusText}`);
        }

        // Handle streaming response
        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('No reader available');
        }

        const decoder = new TextDecoder();
        let fullContent = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));

                if (data.type === 'content') {
                  fullContent += data.text;
                  setStreamingContent(fullContent);
                  
                  // Update the message in place
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === assistantId
                        ? { ...msg, content: fullContent }
                        : msg
                    )
                  );
                } else if (data.type === 'complete') {
                  // Finalize the message
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === assistantId
                        ? { 
                            ...msg, 
                            content: fullContent, 
                            isStreaming: false,
                            metadata: data.metadata,
                          }
                        : msg
                    )
                  );
                  
                  // Save to history
                  saveMessage(sessionIdRef.current, {
                    id: assistantId,
                    role: 'assistant',
                    content: fullContent,
                    timestamp: new Date(),
                    metadata: data.metadata,
                  });
                } else if (data.type === 'error') {
                  throw new Error(data.message);
                }
              } catch (parseErr) {
                // Ignore parse errors for incomplete chunks
              }
            }
          }
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          return;
        }

        const errorMessage = err instanceof Error ? err.message : 'An error occurred';
        setError(errorMessage);

        // Update message with error
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantId
              ? { ...msg, content: '', error: errorMessage, isStreaming: false }
              : msg
          )
        );
      } finally {
        setIsStreaming(false);
        setStreamingContent('');
      }
    },
    [isStreaming, isConfigured, selectedText, documentContext, saveMessage]
  );

  const handleCancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsStreaming(false);
  }, []);

  const handleRetry = useCallback(
    (messageId: string) => {
      // Find the user message that preceded this assistant message
      const messageIndex = messages.findIndex((m) => m.id === messageId);
      if (messageIndex <= 0) return;

      const userMessage = messages[messageIndex - 1];
      if (userMessage.role !== 'user') return;

      // Remove the failed message
      setMessages((prev) => prev.filter((m) => m.id !== messageId));

      // Retry the request
      handleSend(userMessage.content);
    },
    [messages, handleSend]
  );

  const handleApplyMessage = useCallback(
    (messageId: string) => {
      const message = messages.find((m) => m.id === messageId);
      if (message && onApply) {
        onApply(message.content);
      }
    },
    [messages, onApply]
  );

  const handleClearHistory = useCallback(() => {
    if (window.confirm('Clear chat history? This cannot be undone.')) {
      setMessages([]);
      clearHistory(sessionIdRef.current);
    }
  }, [clearHistory]);

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Context indicator */}
      {selectedText && (
        <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 bg-purple-50 dark:bg-purple-900/20">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-xs text-purple-600 dark:text-purple-400">
              Context: {selectedText.slice(0, 50)}...
            </span>
          </div>
        </div>
      )}

      {/* Messages */}
      <MessageList
        messages={messages}
        isStreaming={isStreaming}
        onRetry={handleRetry}
        onApply={handleApplyMessage}
        className="flex-1"
      />

      {/* Error display */}
      {error && (
        <div className="px-3 py-2 bg-red-50 dark:bg-red-900/10 border-t border-red-200 dark:border-red-800">
          <div className="flex items-center justify-between">
            <span className="text-sm text-red-600 dark:text-red-400">{error}</span>
            <button
              onClick={() => setError(null)}
              className="text-red-500 hover:text-red-600"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Input */}
      <MessageInput
        onSend={handleSend}
        onCancel={isStreaming ? handleCancel : undefined}
        isLoading={isStreaming}
        placeholder={
          selectedText
            ? 'Ask about the selected text...'
            : 'Ask anything about your writing...'
        }
      />

      {/* Footer */}
      <div className="px-3 py-1 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>
            {messages.filter((m) => m.role === 'user').length} messages
          </span>
          <button
            onClick={handleClearHistory}
            className="hover:text-gray-600 dark:hover:text-gray-300"
            disabled={messages.length === 0}
          >
            Clear history
          </button>
        </div>
      </div>
    </div>
  );
}

export default Chat;
