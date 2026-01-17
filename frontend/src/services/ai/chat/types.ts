/**
 * Chat Types (T168)
 * 
 * Type definitions for the conversational AI chat interface.
 */

export interface ChatMessage {
  /** Unique message ID */
  id: string;
  /** Message role */
  role: ChatRole;
  /** Message content */
  content: string;
  /** Timestamp */
  timestamp: number;
  /** Message status */
  status: MessageStatus;
  /** Token count (if available) */
  tokenCount?: number;
  /** Referenced text from document */
  reference?: DocumentReference;
  /** Actions suggested by AI */
  suggestedActions?: SuggestedAction[];
  /** Error if any */
  error?: string;
  /** Streaming state */
  isStreaming?: boolean;
  /** Quality score for AI responses */
  qualityScore?: number;
}

export type ChatRole = 'user' | 'assistant' | 'system';

export type MessageStatus = 
  | 'sending'
  | 'streaming'
  | 'complete'
  | 'error'
  | 'cancelled';

export interface DocumentReference {
  /** Selected text */
  text: string;
  /** Start position in document */
  startOffset: number;
  /** End position in document */
  endOffset: number;
  /** Paragraph or section context */
  context?: string;
}

export interface SuggestedAction {
  /** Action ID */
  id: string;
  /** Action type */
  type: ActionType;
  /** Display label */
  label: string;
  /** Description */
  description?: string;
  /** Action payload */
  payload?: Record<string, unknown>;
  /** Icon */
  icon?: string;
}

export type ActionType = 
  | 'insert'
  | 'replace'
  | 'continue'
  | 'elaborate'
  | 'rewrite'
  | 'follow-up'
  | 'custom';

export interface ChatSession {
  /** Session ID */
  id: string;
  /** Document ID this chat is associated with */
  documentId: string;
  /** Session title */
  title: string;
  /** Creation timestamp */
  createdAt: number;
  /** Last updated */
  updatedAt: number;
  /** All messages in session */
  messages: ChatMessage[];
  /** Session metadata */
  metadata?: SessionMetadata;
}

export interface SessionMetadata {
  /** Word count at session start */
  startWordCount?: number;
  /** Current word count */
  currentWordCount?: number;
  /** Total AI tokens used */
  totalTokensUsed?: number;
  /** Character names mentioned */
  characters?: string[];
  /** Tags */
  tags?: string[];
}

export interface ChatConfig {
  /** System prompt for the AI */
  systemPrompt?: string;
  /** Maximum context tokens */
  maxContextTokens: number;
  /** Include document context */
  includeDocumentContext: boolean;
  /** Context window size (words) */
  contextWindowSize: number;
  /** Enable suggested actions */
  enableSuggestedActions: boolean;
  /** Enable streaming responses */
  enableStreaming: boolean;
  /** Temperature for responses */
  temperature: number;
}

export const DEFAULT_CHAT_CONFIG: ChatConfig = {
  systemPrompt: undefined,
  maxContextTokens: 4000,
  includeDocumentContext: true,
  contextWindowSize: 1000,
  enableSuggestedActions: true,
  enableStreaming: true,
  temperature: 0.7,
};

export interface ChatContext {
  /** Document title */
  documentTitle?: string;
  /** Document text (recent) */
  documentText?: string;
  /** Current cursor position text */
  cursorContext?: string;
  /** Selected text */
  selection?: string;
  /** Document word count */
  wordCount?: number;
  /** Detected genre/style */
  genre?: string;
  /** Character list */
  characters?: string[];
}

export interface ChatCallbacks {
  /** Called when message is sent */
  onMessageSent?: (message: ChatMessage) => void;
  /** Called when streaming chunk received */
  onStreamChunk?: (chunk: string, messageId: string) => void;
  /** Called when response complete */
  onResponseComplete?: (message: ChatMessage) => void;
  /** Called when action is triggered */
  onActionTriggered?: (action: SuggestedAction) => void;
  /** Called on error */
  onError?: (error: Error, messageId?: string) => void;
}

export interface SendMessageOptions {
  /** Optional document reference */
  reference?: DocumentReference;
  /** Explicitly include document context */
  includeContext?: boolean;
  /** Override temperature */
  temperature?: number;
  /** Specific instructions for response */
  instructions?: string;
}

/**
 * Build the system prompt for chat
 */
export function buildSystemPrompt(context: ChatContext, config: ChatConfig): string {
  let prompt = config.systemPrompt || `You are a helpful AI writing assistant. You help users with their creative writing, offering suggestions, answering questions, and providing feedback.

Your responses should be:
- Conversational and friendly
- Focused on the user's writing
- Constructive and encouraging
- Specific when giving feedback`;

  if (context.documentTitle) {
    prompt += `\n\nThe user is working on: "${context.documentTitle}"`;
  }
  
  if (context.genre) {
    prompt += `\nGenre: ${context.genre}`;
  }
  
  if (context.characters && context.characters.length > 0) {
    prompt += `\nMain characters: ${context.characters.join(', ')}`;
  }
  
  if (context.wordCount) {
    prompt += `\nCurrent word count: ~${context.wordCount.toLocaleString()}`;
  }

  return prompt;
}

/**
 * Build context message for inclusion in chat
 */
export function buildContextMessage(context: ChatContext): string | null {
  if (!context.documentText && !context.selection) {
    return null;
  }

  let contextMsg = '[Current document context]\n';
  
  if (context.selection) {
    contextMsg += `\nSelected text:\n---\n${context.selection}\n---\n`;
  }
  
  if (context.documentText) {
    contextMsg += `\nRecent text:\n---\n${context.documentText}\n---`;
  }
  
  return contextMsg;
}
