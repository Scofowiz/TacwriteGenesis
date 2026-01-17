/**
 * useChat Hook (T170)
 * 
 * React hook for the conversational chat interface.
 */

import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { useAIProvider } from '../../../hooks/useAIProvider';
import type {
  ChatMessage,
  ChatSession,
  ChatConfig,
  ChatContext,
  SendMessageOptions,
  SuggestedAction,
} from './types';
import { DEFAULT_CHAT_CONFIG } from './types';
import { createChatController, type ChatController } from './chat-controller';

export interface UseChatOptions {
  /** Document ID */
  documentId: string;
  /** Chat configuration */
  config?: Partial<ChatConfig>;
  /** Initial context */
  context?: ChatContext;
  /** Callback when action is triggered */
  onAction?: (action: SuggestedAction, lastMessage: ChatMessage) => void;
  /** Callback to insert text into document */
  onInsert?: (text: string) => void;
  /** Persist session */
  persistSession?: boolean;
}

export interface UseChatReturn {
  /** Current messages */
  messages: ChatMessage[];
  /** Current session */
  session: ChatSession;
  /** Send a message */
  sendMessage: (content: string, options?: SendMessageOptions) => Promise<void>;
  /** Cancel current response */
  cancelResponse: () => void;
  /** Clear chat history */
  clearHistory: () => void;
  /** Execute a suggested action */
  executeAction: (action: SuggestedAction) => void;
  /** Update context */
  updateContext: (context: Partial<ChatContext>) => void;
  /** Export chat as text */
  exportChat: () => string;
  /** Is currently loading/streaming */
  isLoading: boolean;
  /** Has error */
  error: Error | null;
  /** Is connected to AI provider */
  isConnected: boolean;
}

export function useChat(options: UseChatOptions): UseChatReturn {
  const { documentId, config = {}, context: initialContext, onAction, onInsert } = options;
  
  const { provider, isReady } = useAIProvider();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [session, setSession] = useState<ChatSession | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  const controllerRef = useRef<ChatController | null>(null);
  
  // Initialize controller when provider is available
  useEffect(() => {
    if (!provider || !isReady) return;
    
    controllerRef.current = createChatController({
      provider,
      documentId,
      config: { ...DEFAULT_CHAT_CONFIG, ...config },
      context: initialContext,
      callbacks: {
        onMessageSent: () => {
          setMessages(controllerRef.current?.getSession().messages || []);
        },
        onStreamChunk: () => {
          setMessages(controllerRef.current?.getSession().messages || []);
        },
        onResponseComplete: () => {
          setMessages(controllerRef.current?.getSession().messages || []);
          setIsLoading(false);
        },
        onActionTriggered: (action) => {
          const lastAssistantMsg = messages.findLast(m => m.role === 'assistant');
          if (lastAssistantMsg) {
            onAction?.(action, lastAssistantMsg);
          }
        },
        onError: (err) => {
          setError(err);
          setIsLoading(false);
        },
      },
    });
    
    setSession(controllerRef.current.getSession());
    setMessages(controllerRef.current.getSession().messages);
    
    return () => {
      controllerRef.current?.cancelResponse();
    };
  }, [provider, isReady, documentId]);
  
  const sendMessage = useCallback(async (content: string, opts?: SendMessageOptions) => {
    if (!controllerRef.current) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      await controllerRef.current.sendMessage(content, opts);
      setSession(controllerRef.current.getSession());
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  const cancelResponse = useCallback(() => {
    controllerRef.current?.cancelResponse();
    setIsLoading(false);
  }, []);
  
  const clearHistory = useCallback(() => {
    controllerRef.current?.clearHistory();
    setMessages([]);
    setSession(controllerRef.current?.getSession() || null);
  }, []);
  
  const executeAction = useCallback((action: SuggestedAction) => {
    controllerRef.current?.executeAction(action);
    
    // Handle insert action
    if (action.type === 'insert' && onInsert) {
      const lastMsg = messages.findLast(m => m.role === 'assistant');
      if (lastMsg) {
        // Extract code blocks or marked content
        const codeMatch = lastMsg.content.match(/```[\s\S]*?```/);
        if (codeMatch) {
          const content = codeMatch[0].replace(/```\w*\n?/, '').replace(/```$/, '');
          onInsert(content);
        }
      }
    }
  }, [messages, onInsert]);
  
  const updateContext = useCallback((context: Partial<ChatContext>) => {
    controllerRef.current?.updateContext(context);
  }, []);
  
  const exportChat = useCallback(() => {
    return controllerRef.current?.exportChat() || '';
  }, []);
  
  return {
    messages,
    session: session || {
      id: '',
      documentId,
      title: 'Chat',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    },
    sendMessage,
    cancelResponse,
    clearHistory,
    executeAction,
    updateContext,
    exportChat,
    isLoading,
    error,
    isConnected: isReady && !!provider,
  };
}

export default useChat;
