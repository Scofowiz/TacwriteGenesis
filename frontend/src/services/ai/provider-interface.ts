/**
 * AI Provider Interface.
 * T089: Create provider interface
 * Defines the contract for all AI providers (OpenAI, Anthropic, Ollama, etc.)
 */

/**
 * Available AI provider types.
 */
export type ProviderType = 'openai' | 'anthropic' | 'google' | 'local' | 'custom';

/**
 * Provider configuration.
 */
export interface ProviderConfig {
  type: ProviderType;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  timeout?: number;
  headers?: Record<string, string>;
}

/**
 * Message format for chat completions.
 */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * Streaming chunk from AI response.
 */
export interface StreamChunk {
  id: string;
  content: string;
  isComplete: boolean;
  usage?: TokenUsage;
}

/**
 * Token usage information.
 */
export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

/**
 * Full completion response.
 */
export interface CompletionResponse {
  id: string;
  content: string;
  model: string;
  usage: TokenUsage;
  finishReason: 'stop' | 'length' | 'error';
  latencyMs: number;
}

/**
 * Provider health status.
 */
export interface ProviderStatus {
  isAvailable: boolean;
  latencyMs?: number;
  lastChecked: Date;
  error?: string;
  rateLimitRemaining?: number;
}

/**
 * Error from AI provider.
 */
export class ProviderError extends Error {
  constructor(
    message: string,
    public readonly provider: ProviderType,
    public readonly code: string,
    public readonly isRetryable: boolean = false,
    public readonly retryAfterMs?: number
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}

/**
 * AI Provider interface.
 * All providers must implement this interface.
 */
export interface AIProvider {
  /**
   * Provider type identifier.
   */
  readonly type: ProviderType;

  /**
   * Display name for the provider.
   */
  readonly displayName: string;

  /**
   * Check if the provider is configured and ready.
   */
  isConfigured(): boolean;

  /**
   * Validate the API key.
   */
  validateKey(apiKey: string): Promise<boolean>;

  /**
   * Check provider health/availability.
   */
  checkHealth(): Promise<ProviderStatus>;

  /**
   * Get available models for this provider.
   */
  listModels(): Promise<string[]>;

  /**
   * Generate a completion (non-streaming).
   */
  complete(
    messages: ChatMessage[],
    options?: CompletionOptions
  ): Promise<CompletionResponse>;

  /**
   * Generate a streaming completion.
   */
  stream(
    messages: ChatMessage[],
    options?: CompletionOptions
  ): AsyncGenerator<StreamChunk, void, unknown>;

  /**
   * Cancel an in-progress request.
   */
  cancel(requestId: string): void;

  /**
   * Get estimated cost for a request.
   */
  estimateCost(tokens: number, model?: string): number;
}

/**
 * Options for completion requests.
 */
export interface CompletionOptions {
  model?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  stopSequences?: string[];
  presencePenalty?: number;
  frequencyPenalty?: number;
  signal?: AbortSignal;
  metadata?: Record<string, unknown>;
}

/**
 * Provider capability flags.
 */
export interface ProviderCapabilities {
  supportsStreaming: boolean;
  supportsVision: boolean;
  supportsFunctionCalling: boolean;
  supportsJsonMode: boolean;
  maxContextLength: number;
  supportedModels: string[];
}

/**
 * Base class for AI providers with common functionality.
 */
export abstract class BaseProvider implements AIProvider {
  abstract readonly type: ProviderType;
  abstract readonly displayName: string;
  
  protected config: ProviderConfig;
  protected abortControllers: Map<string, AbortController> = new Map();

  constructor(config: ProviderConfig) {
    this.config = config;
  }

  abstract isConfigured(): boolean;
  abstract validateKey(apiKey: string): Promise<boolean>;
  abstract checkHealth(): Promise<ProviderStatus>;
  abstract listModels(): Promise<string[]>;
  abstract complete(
    messages: ChatMessage[],
    options?: CompletionOptions
  ): Promise<CompletionResponse>;
  abstract stream(
    messages: ChatMessage[],
    options?: CompletionOptions
  ): AsyncGenerator<StreamChunk, void, unknown>;

  /**
   * Cancel an in-progress request.
   */
  cancel(requestId: string): void {
    const controller = this.abortControllers.get(requestId);
    if (controller) {
      controller.abort();
      this.abortControllers.delete(requestId);
    }
  }

  /**
   * Get estimated cost (override in specific providers).
   */
  estimateCost(_tokens: number, _model?: string): number {
    return 0; // Default: no cost estimation
  }

  /**
   * Create a unique request ID.
   */
  protected createRequestId(): string {
    return `${this.type}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  /**
   * Create and register an abort controller.
   */
  protected createAbortController(requestId: string): AbortController {
    const controller = new AbortController();
    this.abortControllers.set(requestId, controller);
    return controller;
  }

  /**
   * Clean up abort controller after request.
   */
  protected cleanupAbortController(requestId: string): void {
    this.abortControllers.delete(requestId);
  }

  /**
   * Handle common HTTP errors.
   */
  protected handleHttpError(status: number, body: unknown): never {
    const message = typeof body === 'object' && body !== null
      ? JSON.stringify(body)
      : String(body);

    switch (status) {
      case 401:
        throw new ProviderError(
          'Invalid API key',
          this.type,
          'INVALID_KEY',
          false
        );
      case 429:
        throw new ProviderError(
          'Rate limit exceeded',
          this.type,
          'RATE_LIMIT',
          true,
          60000 // Retry after 1 minute
        );
      case 500:
      case 502:
      case 503:
        throw new ProviderError(
          'Provider server error',
          this.type,
          'SERVER_ERROR',
          true,
          5000 // Retry after 5 seconds
        );
      default:
        throw new ProviderError(
          `Request failed: ${message}`,
          this.type,
          'REQUEST_FAILED',
          false
        );
    }
  }
}

/**
 * Helper to parse SSE streams.
 */
export async function* parseSSEStream(
  response: Response
): AsyncGenerator<string, void, unknown> {
  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('No response body');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data !== '[DONE]') {
            yield data;
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export default AIProvider;
