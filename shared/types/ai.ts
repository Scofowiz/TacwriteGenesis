/**
 * AI-related TypeScript types for TacWrite.
 * 
 * Supports BYoK (Bring Your Own Key) multi-provider architecture.
 */

/** Unique identifier for AI providers */
export type AIProviderId = string;

/** Unique identifier for AI sessions */
export type AISessionId = string;

/** Unique identifier for AI messages */
export type AIMessageId = string;

/** Supported AI providers */
export enum AIProviderType {
  OPENAI = 'openai',
  ANTHROPIC = 'anthropic',
  GOOGLE = 'google',
  AZURE_OPENAI = 'azure_openai',
  OLLAMA = 'ollama',
  CUSTOM = 'custom',
}

/** AI feature capabilities */
export enum AICapability {
  CHAT = 'chat',
  COMPLETION = 'completion',
  REWRITE = 'rewrite',
  SUMMARIZE = 'summarize',
  EXPAND = 'expand',
  GRAMMAR = 'grammar',
  TONE = 'tone',
  TRANSLATE = 'translate',
  EMBEDDINGS = 'embeddings',
}

/** AI message role */
export enum AIMessageRole {
  SYSTEM = 'system',
  USER = 'user',
  ASSISTANT = 'assistant',
}

/** AI interaction type */
export enum AIInteractionType {
  CHAT = 'chat',
  INLINE_SUGGESTION = 'inline_suggestion',
  REWRITE = 'rewrite',
  EXPAND = 'expand',
  SUMMARIZE = 'summarize',
  GRAMMAR_CHECK = 'grammar_check',
  TONE_CHANGE = 'tone_change',
  TRANSLATION = 'translation',
}

/** Suggestion acceptance status */
export enum SuggestionStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  MODIFIED = 'modified',
  EXPIRED = 'expired',
}

/**
 * User-configured AI provider (BYoK).
 */
export interface AIProvider {
  id: AIProviderId;
  userId: string;
  name: string;
  providerType: AIProviderType;
  isActive: boolean;
  isDefault: boolean;
  capabilities: AICapability[];
  config: AIProviderConfig;
  usageStats: AIProviderUsageStats;
  createdAt: string;
  updatedAt: string;
}

/**
 * AI provider configuration (encrypted at rest).
 */
export interface AIProviderConfig {
  apiKey?: string; // Encrypted
  baseUrl?: string;
  model?: string;
  organizationId?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  customHeaders?: Record<string, string>;
}

/**
 * AI provider usage statistics.
 */
export interface AIProviderUsageStats {
  totalRequests: number;
  totalTokensIn: number;
  totalTokensOut: number;
  lastUsedAt: string | null;
  errorCount: number;
  lastErrorAt: string | null;
}

/**
 * AI chat session.
 */
export interface AISession {
  id: AISessionId;
  userId: string;
  documentId: string | null;
  providerId: AIProviderId;
  title: string;
  context: AISessionContext;
  messageCount: number;
  totalTokens: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * AI session context for document-aware conversations.
 */
export interface AISessionContext {
  documentTitle?: string;
  documentExcerpt?: string;
  selectedText?: string;
  cursorPosition?: number;
  customInstructions?: string;
}

/**
 * AI chat message.
 */
export interface AIMessage {
  id: AIMessageId;
  sessionId: AISessionId;
  role: AIMessageRole;
  content: string;
  tokensIn: number;
  tokensOut: number;
  modelId: string;
  metadata: AIMessageMetadata;
  createdAt: string;
}

/**
 * AI message metadata.
 */
export interface AIMessageMetadata {
  interactionType: AIInteractionType;
  selectedText?: string;
  suggestionStatus?: SuggestionStatus;
  appliedAt?: string;
  qualityScore?: number;
  latencyMs?: number;
  finishReason?: string;
}

/**
 * AI suggestion with diff for inline edits.
 */
export interface AISuggestion {
  id: string;
  sessionId: AISessionId;
  messageId: AIMessageId;
  documentId: string;
  interactionType: AIInteractionType;
  originalText: string;
  suggestedText: string;
  explanation: string | null;
  status: SuggestionStatus;
  qualityScore: number; // 0-1, from local embedding similarity
  position: TextPosition;
  createdAt: string;
  expiresAt: string;
}

/**
 * Text position in document.
 */
export interface TextPosition {
  startOffset: number;
  endOffset: number;
  startLine?: number;
  endLine?: number;
}

/**
 * AI request for generating content.
 */
export interface AIRequest {
  providerId?: AIProviderId; // Uses default if not specified
  sessionId?: AISessionId; // Creates new if not specified
  interactionType: AIInteractionType;
  prompt: string;
  context?: AISessionContext;
  options?: AIRequestOptions;
}

/**
 * AI request options.
 */
export interface AIRequestOptions {
  maxTokens?: number;
  temperature?: number;
  stream?: boolean;
  includeExplanation?: boolean;
}

/**
 * AI streaming response chunk.
 */
export interface AIStreamChunk {
  id: string;
  content: string;
  isComplete: boolean;
  finishReason?: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
  };
}

/**
 * Quality evaluation result from local embeddings.
 */
export interface QualityEvaluation {
  overallScore: number; // 0-1
  coherenceScore: number; // 0-1
  relevanceScore: number; // 0-1
  consistencyScore: number; // 0-1
  embedding: Float32Array; // 384 dims from gte-small
  evaluatedAt: string;
}

/**
 * AI provider creation input.
 */
export interface CreateAIProviderInput {
  name: string;
  providerType: AIProviderType;
  config: AIProviderConfig;
  isDefault?: boolean;
}

/**
 * AI provider validation result.
 */
export interface AIProviderValidation {
  isValid: boolean;
  error?: string;
  latencyMs?: number;
  modelInfo?: {
    id: string;
    name: string;
    maxTokens: number;
  };
}
