/**
 * Anthropic Claude AI provider.
 * T091: Implement Anthropic provider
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
} from './provider-interface';

const DEFAULT_MODEL = 'claude-sonnet-4-20250514';
const DEFAULT_BASE_URL = 'https://api.anthropic.com';
const DEFAULT_MAX_TOKENS = 4096;
const DEFAULT_TEMPERATURE = 0.7;
const ANTHROPIC_VERSION = '2023-06-01';

// Model pricing (per 1M tokens)
const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  'claude-sonnet-4-20250514': { input: 3, output: 15 },
  'claude-3-5-sonnet-20241022': { input: 3, output: 15 },
  'claude-3-5-haiku-20241022': { input: 0.8, output: 4 },
  'claude-3-opus-20240229': { input: 15, output: 75 },
  'claude-3-sonnet-20240229': { input: 3, output: 15 },
  'claude-3-haiku-20240307': { input: 0.25, output: 1.25 },
};

export class AnthropicProvider extends BaseProvider {
  readonly type = 'anthropic' as const;
  readonly displayName = 'Anthropic Claude';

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
      // Try a minimal request to validate the key
      const response = await fetch(`${this.baseUrl}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': ANTHROPIC_VERSION,
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 1,
          messages: [{ role: 'user', content: 'Hi' }],
        }),
      });

      // 200 or 400 (bad request but authenticated) both indicate valid key
      return response.status === 200 || response.status === 400;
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

      // Anthropic doesn't have a dedicated health endpoint
      // We'll make a minimal request to check availability
      const response = await fetch(`${this.baseUrl}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.config.apiKey!,
          'anthropic-version': ANTHROPIC_VERSION,
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 1,
          messages: [{ role: 'user', content: 'test' }],
        }),
      });

      const latencyMs = Date.now() - startTime;

      // Check rate limit headers
      const rateLimitRemaining = response.headers.get('x-ratelimit-remaining-requests');

      if (response.ok) {
        return {
          isAvailable: true,
          latencyMs,
          lastChecked: new Date(),
          rateLimitRemaining: rateLimitRemaining ? parseInt(rateLimitRemaining, 10) : undefined,
        };
      }

      // 401 = bad key, others might be temporary
      if (response.status === 401) {
        return {
          isAvailable: false,
          latencyMs,
          lastChecked: new Date(),
          error: 'Invalid API key',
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
    // Anthropic doesn't have a models endpoint, return known models
    return [
      'claude-sonnet-4-20250514',
      'claude-3-5-sonnet-20241022',
      'claude-3-5-haiku-20241022',
      'claude-3-opus-20240229',
      'claude-3-sonnet-20240229',
      'claude-3-haiku-20240307',
    ];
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
      // Extract system message
      const systemMessage = messages.find((m) => m.role === 'system')?.content;
      const chatMessages = messages.filter((m) => m.role !== 'system');

      const response = await fetch(`${this.baseUrl}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.config.apiKey!,
          'anthropic-version': ANTHROPIC_VERSION,
          ...this.config.headers,
        },
        body: JSON.stringify({
          model: options?.model || this.model,
          max_tokens: options?.maxTokens || this.config.maxTokens || DEFAULT_MAX_TOKENS,
          temperature: options?.temperature ?? this.config.temperature ?? DEFAULT_TEMPERATURE,
          top_p: options?.topP,
          stop_sequences: options?.stopSequences,
          system: systemMessage,
          messages: chatMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
        signal: options?.signal || controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.json();
        this.handleHttpError(response.status, errorBody);
      }

      const data = await response.json();
      const latencyMs = Date.now() - startTime;

      return {
        id: data.id,
        content: data.content[0]?.text || '',
        model: data.model,
        usage: {
          promptTokens: data.usage?.input_tokens || 0,
          completionTokens: data.usage?.output_tokens || 0,
          totalTokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
        },
        finishReason: data.stop_reason === 'max_tokens' ? 'length' : 'stop',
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
      // Extract system message
      const systemMessage = messages.find((m) => m.role === 'system')?.content;
      const chatMessages = messages.filter((m) => m.role !== 'system');

      const response = await fetch(`${this.baseUrl}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.config.apiKey!,
          'anthropic-version': ANTHROPIC_VERSION,
          ...this.config.headers,
        },
        body: JSON.stringify({
          model: options?.model || this.model,
          max_tokens: options?.maxTokens || this.config.maxTokens || DEFAULT_MAX_TOKENS,
          temperature: options?.temperature ?? this.config.temperature ?? DEFAULT_TEMPERATURE,
          top_p: options?.topP,
          stop_sequences: options?.stopSequences,
          system: systemMessage,
          messages: chatMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          stream: true,
        }),
        signal: options?.signal || controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.json();
        this.handleHttpError(response.status, errorBody);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let inputTokens = 0;
      let outputTokens = 0;

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));

                if (data.type === 'message_start') {
                  inputTokens = data.message?.usage?.input_tokens || 0;
                } else if (data.type === 'content_block_delta') {
                  const content = data.delta?.text || '';
                  if (content) {
                    yield {
                      id: requestId,
                      content,
                      isComplete: false,
                    };
                  }
                } else if (data.type === 'message_delta') {
                  outputTokens = data.usage?.output_tokens || 0;
                  
                  if (data.delta?.stop_reason) {
                    yield {
                      id: requestId,
                      content: '',
                      isComplete: true,
                      usage: {
                        promptTokens: inputTokens,
                        completionTokens: outputTokens,
                        totalTokens: inputTokens + outputTokens,
                      },
                    };
                  }
                }
              } catch {
                // Skip invalid JSON
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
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

export default AnthropicProvider;
