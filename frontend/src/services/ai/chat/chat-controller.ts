/**
 * Chat Controller (T169)
 * 
 * Manages chat session state and message handling.
 */

import { v4 as uuidv4 } from 'uuid';
import type { AIProvider } from '../providers/types';
import type {
  ChatMessage,
  ChatSession,
  ChatConfig,
  ChatContext,
  ChatCallbacks,
  SendMessageOptions,
  SuggestedAction,
} from './types';
import { DEFAULT_CHAT_CONFIG, buildSystemPrompt, buildContextMessage } from './types';

export interface ChatControllerOptions {
  provider: AIProvider;
  documentId: string;
  config?: Partial<ChatConfig>;
  context?: ChatContext;
  callbacks?: ChatCallbacks;
  existingSession?: ChatSession;
}

export interface ChatController {
  /** Get current session */
  getSession: () => ChatSession;
  /** Update context */
  updateContext: (context: Partial<ChatContext>) => void;
  /** Send a message */
  sendMessage: (content: string, options?: SendMessageOptions) => Promise<ChatMessage>;
  /** Cancel current response */
  cancelResponse: () => void;
  /** Clear chat history */
  clearHistory: () => void;
  /** Get message by ID */
  getMessage: (id: string) => ChatMessage | undefined;
  /** Execute a suggested action */
  executeAction: (action: SuggestedAction) => Promise<void>;
  /** Export chat as text */
  exportChat: () => string;
}

/**
 * Create a chat controller
 */
export function createChatController(options: ChatControllerOptions): ChatController {
  const { provider, documentId, callbacks = {} } = options;
  
  const config: ChatConfig = { ...DEFAULT_CHAT_CONFIG, ...options.config };
  let context: ChatContext = options.context || {};
  let abortController: AbortController | null = null;
  
  let session: ChatSession = options.existingSession || {
    id: uuidv4(),
    documentId,
    title: context.documentTitle || 'New Chat',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [],
    metadata: {
      startWordCount: context.wordCount,
      currentWordCount: context.wordCount,
    },
  };
  
  function addMessage(message: ChatMessage): void {
    session.messages.push(message);
    session.updatedAt = Date.now();
  }
  
  function updateMessage(id: string, updates: Partial<ChatMessage>): void {
    const index = session.messages.findIndex(m => m.id === id);
    if (index !== -1) {
      session.messages[index] = { ...session.messages[index], ...updates };
      session.updatedAt = Date.now();
    }
  }
  
  function buildMessages(): Array<{ role: 'system' | 'user' | 'assistant'; content: string }> {
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];
    
    // System prompt
    messages.push({
      role: 'system',
      content: buildSystemPrompt(context, config),
    });
    
    // Conversation history (limited by token budget)
    const historyMessages = session.messages
      .filter(m => m.status === 'complete' || m.status === 'sending')
      .slice(-20) // Last 20 messages max
      .map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));
    
    messages.push(...historyMessages);
    
    return messages;
  }
  
  function extractSuggestedActions(response: string): SuggestedAction[] {
    if (!config.enableSuggestedActions) return [];
    
    const actions: SuggestedAction[] = [];
    
    // Detect if response contains content that could be inserted
    if (response.includes('```') || response.includes('---')) {
      actions.push({
        id: uuidv4(),
        type: 'insert',
        label: 'Insert at cursor',
        icon: '📥',
      });
    }
    
    // Detect if response is about rewriting
    if (/rewrite|revise|rephrase/i.test(response)) {
      actions.push({
        id: uuidv4(),
        type: 'rewrite',
        label: 'Apply rewrite',
        icon: '✏️',
      });
    }
    
    // Always offer continue option
    actions.push({
      id: uuidv4(),
      type: 'follow-up',
      label: 'Tell me more',
      icon: '💬',
    });
    
    return actions;
  }
  
  const controller: ChatController = {
    getSession() {
      return { ...session };
    },
    
    updateContext(updates) {
      context = { ...context, ...updates };
      if (updates.wordCount) {
        session.metadata = {
          ...session.metadata,
          currentWordCount: updates.wordCount,
        };
      }
    },
    
    async sendMessage(content, options = {}) {
      // Create user message
      const userMessage: ChatMessage = {
        id: uuidv4(),
        role: 'user',
        content,
        timestamp: Date.now(),
        status: 'sending',
        reference: options.reference,
      };
      
      addMessage(userMessage);
      callbacks.onMessageSent?.(userMessage);
      
      // Update user message to complete
      updateMessage(userMessage.id, { status: 'complete' });
      
      // Create assistant message placeholder
      const assistantMessage: ChatMessage = {
        id: uuidv4(),
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
        status: 'streaming',
        isStreaming: true,
      };
      
      addMessage(assistantMessage);
      
      try {
        abortController = new AbortController();
        
        const messages = buildMessages();
        
        // Add context if requested
        if (options.includeContext !== false && config.includeDocumentContext) {
          const contextMsg = buildContextMessage(context);
          if (contextMsg) {
            messages.push({ role: 'user', content: contextMsg });
          }
        }
        
        // Add the current message
        messages.push({ role: 'user', content });
        
        // Request response
        if (config.enableStreaming && provider.streamComplete) {
          let fullContent = '';
          
          await provider.streamComplete({
            messages,
            maxTokens: 1500,
            temperature: options.temperature ?? config.temperature,
            onChunk: (chunk) => {
              fullContent += chunk;
              updateMessage(assistantMessage.id, { content: fullContent });
              callbacks.onStreamChunk?.(chunk, assistantMessage.id);
            },
            signal: abortController.signal,
          });
          
          const suggestedActions = extractSuggestedActions(fullContent);
          
          updateMessage(assistantMessage.id, {
            content: fullContent,
            status: 'complete',
            isStreaming: false,
            suggestedActions,
          });
          
        } else {
          const response = await provider.complete({
            prompt: messages.map(m => `${m.role}: ${m.content}`).join('\n\n'),
            maxTokens: 1500,
            temperature: options.temperature ?? config.temperature,
          });
          
          const suggestedActions = extractSuggestedActions(response.text);
          
          updateMessage(assistantMessage.id, {
            content: response.text,
            status: 'complete',
            isStreaming: false,
            tokenCount: response.tokenCount,
            qualityScore: response.qualityScore,
            suggestedActions,
          });
        }
        
        const finalMessage = session.messages.find(m => m.id === assistantMessage.id)!;
        callbacks.onResponseComplete?.(finalMessage);
        
        return finalMessage;
        
      } catch (error) {
        if ((error as Error).name === 'AbortError') {
          updateMessage(assistantMessage.id, {
            status: 'cancelled',
            isStreaming: false,
          });
        } else {
          const err = error instanceof Error ? error : new Error(String(error));
          updateMessage(assistantMessage.id, {
            status: 'error',
            isStreaming: false,
            error: err.message,
          });
          callbacks.onError?.(err, assistantMessage.id);
        }
        
        return session.messages.find(m => m.id === assistantMessage.id)!;
      } finally {
        abortController = null;
      }
    },
    
    cancelResponse() {
      abortController?.abort();
    },
    
    clearHistory() {
      session.messages = [];
      session.updatedAt = Date.now();
    },
    
    getMessage(id) {
      return session.messages.find(m => m.id === id);
    },
    
    async executeAction(action) {
      callbacks.onActionTriggered?.(action);
      
      if (action.type === 'follow-up') {
        await controller.sendMessage('Tell me more about that.');
      }
    },
    
    exportChat() {
      const lines = session.messages.map(m => {
        const role = m.role === 'user' ? 'You' : 'AI';
        const time = new Date(m.timestamp).toLocaleString();
        return `[${time}] ${role}:\n${m.content}\n`;
      });
      
      return `Chat Export - ${session.title}\n${'='.repeat(40)}\n\n${lines.join('\n')}`;
    },
  };
  
  return controller;
}

/**
 * Estimate token count for a string
 */
export function estimateTokens(text: string): number {
  // Rough estimate: ~4 characters per token
  return Math.ceil(text.length / 4);
}

/**
 * Truncate messages to fit token budget
 */
export function truncateToTokenBudget(
  messages: ChatMessage[],
  maxTokens: number
): ChatMessage[] {
  let tokenCount = 0;
  const result: ChatMessage[] = [];
  
  // Work backwards from most recent
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i];
    const msgTokens = estimateTokens(msg.content);
    
    if (tokenCount + msgTokens > maxTokens) {
      break;
    }
    
    result.unshift(msg);
    tokenCount += msgTokens;
  }
  
  return result;
}
