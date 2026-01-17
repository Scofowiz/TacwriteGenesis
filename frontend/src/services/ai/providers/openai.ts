/**
 * OpenAI-compatible AI provider.
 * T090: Implement OpenAI-compatible provider
 * Supports OpenAI API and compatible endpoints (Azure, OpenRouter, etc.)
 */

import {
  BaseProvider,
  type ProviderConfig,
  type ChatMessage,
  type CompletionOptions,
  type CompletionResponse,
  type StreamChunk,
  type ProviderStatus,
  ProviderError,
  parseSSEStream,
} from './provider-interface';

const DEFAULT_MODEL = 'gpt-4o-mini';
const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_MAX_TOKENS = 4096;
const DEFAULT_TEMPERATURE = 0.7;

// Model pricing (per 1M tokens) - approximate
const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  'gpt-4o': { input: 5, output: 15 },
  'gpt-4o-mini': { input: 0.15, output: 0.6 },
  'gpt-4-turbo': { input: 10, output: 30 },
  'gpt-4': { input: 30, output: 60 },
  'gpt-3.5-turbo': { input: 0.5, output: 1.5 },
};

export class OpenAIProvider extends BaseProvider {
  readonly type = 'openai' as const;
  readonly displayName = 'OpenAI';

  private baseUrl: string;
  private model: string;

  constructor(config: ProviderConfig) {
    super(config);
    this.baseUrl = config.baseUrl || DEFAULT_BASE_URL;
    this.model = config.model || DEFAULT_MODEL;
  }

  isConfigured(): boolean {
    return !!this.config.apiKey;
  }

  async validateKey(apiKey: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/models`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async checkHealth(): Promise<ProviderStatus> {
    const startTime = Date.now();
    
    try {
      if (!this.isConfigured()) {
        return {
          isAvailable: false,
          lastChecked: new Date(),
          error: 'API key not configured',
        };
      }

      const response = await fetch(`${this.baseUrl}/models`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
        },
      });

      const latencyMs = Date.now() - startTime;

      if (response.ok) {
        // Check rate limit headers
        const rateLimitRemaining = response.headers.get('x-ratelimit-remaining-requests');
        
        return {
          isAvailable: true,
          latencyMs,
          lastChecked: new Date(),
          rateLimitRemaining: rateLimitRemaining ? parseInt(rateLimitRemaining, 10) : undefined,
        };
      }

      return {
        isAvailable: false,
        latencyMs,
        lastChecked: new Date(),
        error: `HTTP ${response.status}`,
      };
    } catch (error) {
      return {
        isAvailable: false,
        latencyMs: Date.now() - startTime,
        lastChecked: new Date(),
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async listModels(): Promise<string[]> {
    if (!this.isConfigured()) {
      throw new ProviderError(
        'API key not configured',
        this.type,
        'NOT_CONFIGURED',
        false
      );
    }

    const response = await fetch(`${this.baseUrl}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
      },
    });

    if (!response.ok) {
      this.handleHttpError(response.status, await response.text());
    }

    const data = await response.json();
    
    // Filter to chat models only
    const chatModels = data.data
      .filter((m: { id: string }) => 
        m.id.includes('gpt') || m.id.includes('o1')
      )
      .map((m: { id: string }) => m.id)
      .sort();

    return chatModels;
  }

  async complete(
    messages: ChatMessage[],
    options?: CompletionOptions
  ): Promise<CompletionResponse> {
    if (!this.isConfigured()) {
      throw new ProviderError(
        'API key not configured',
        this.type,
        'NOT_CONFIGURED',
        false
      );
    }

    const requestId = this.createRequestId();
    const controller = this.createAbortController(requestId);
    const startTime = Date.now();

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.apiKey}`,
          ...this.config.headers,
        },
        body: JSON.stringify({
          model: options?.model || this.model,
          messages: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          max_tokens: options?.maxTokens || this.config.maxTokens || DEFAULT_MAX_TOKENS,
          temperature: options?.temperature ?? this.config.temperature ?? DEFAULT_TEMPERATURE,
          top_p: options?.topP,
          stop: options?.stopSequences,
          presence_penalty: options?.presencePenalty,
          frequency_penalty: options?.frequencyPenalty,
        }),
        signal: options?.signal || controller.signal,
      });

      if (!response.ok) {
        this.handleHttpError(response.status, await response.json());
      }

      const data = await response.json();
      const latencyMs = Date.now() - startTime;

      return {
        id: data.id,
        content: data.choices[0]?.message?.content || '',
        model: data.model,
        usage: {
          promptTokens: data.usage?.prompt_tokens || 0,
          completionTokens: data.usage?.completion_tokens || 0,
          totalTokens: data.usage?.total_tokens || 0,
        },
        finishReason: data.choices[0]?.finish_reason === 'length' ? 'length' : 'stop',
        latencyMs,
      };
    } finally {
      this.cleanupAbortController(requestId);
    }
  }

  async *stream(
    messages: ChatMessage[],
    options?: CompletionOptions
  ): AsyncGenerator<StreamChunk, void, unknown> {
    if (!this.isConfigured()) {
      throw new ProviderError(
        'API key not configured',
        this.type,
        'NOT_CONFIGURED',
        false
      );
    }

    const requestId = this.createRequestId();
    const controller = this.createAbortController(requestId);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.apiKey}`,
          ...this.config.headers,
        },
        body: JSON.stringify({
          model: options?.model || this.model,
          messages: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          max_tokens: options?.maxTokens || this.config.maxTokens || DEFAULT_MAX_TOKENS,
          temperature: options?.temperature ?? this.config.temperature ?? DEFAULT_TEMPERATURE,
          top_p: options?.topP,
          stop: options?.stopSequences,
          stream: true,
        }),
        signal: options?.signal || controller.signal,
      });

      if (!response.ok) {
        this.handleHttpError(response.status, await response.json());
      }

      let totalContent = '';

      for await (const data of parseSSEStream(response)) {
        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content || '';
          const finishReason = parsed.choices?.[0]?.finish_reason;
          
          if (content) {
            totalContent += content;
            yield {
              id: requestId,
              content,
              isComplete: false,
            };
          }

          if (finishReason === 'stop' || finishReason === 'length') {
            yield {
              id: requestId,
              content: '',
              isComplete: true,
              usage: parsed.usage ? {
                promptTokens: parsed.usage.prompt_tokens,
                completionTokens: parsed.usage.completion_tokens,
                totalTokens: parsed.usage.total_tokens,
              } : undefined,
            };
          }
        } catch {
          // Skip invalid JSON
        }
      }
    } finally {
      this.cleanupAbortController(requestId);
    }
  }

  estimateCost(tokens: number, model?: string): number {
    const modelName = model || this.model;
    const pricing = MODEL_PRICING[modelName];
    
    if (!pricing) return 0;
    
    // Rough estimate: assume 50/50 split between input/output
    const inputTokens = tokens * 0.5;
    const outputTokens = tokens * 0.5;
    
    return (
      (inputTokens / 1_000_000) * pricing.input +
      (outputTokens / 1_000_000) * pricing.output
    );
  }
}

export default OpenAIProvider;
