/**
 * Local model AI provider (Ollama).
 * T092: Implement local model provider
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

const DEFAULT_BASE_URL = 'http://localhost:11434';
const DEFAULT_MODEL = 'llama3.1';
const DEFAULT_MAX_TOKENS = 4096;
const DEFAULT_TEMPERATURE = 0.7;

export class LocalProvider extends BaseProvider {
  readonly type = 'local' as const;
  readonly displayName = 'Ollama (Local)';

  private baseUrl: string;
  private model: string;

  constructor(config: ProviderConfig) {
    super(config);
    this.baseUrl = config.baseUrl || DEFAULT_BASE_URL;
    this.model = config.model || DEFAULT_MODEL;
  }

  isConfigured(): boolean {
    // Local models don't need an API key
    return true;
  }

  async validateKey(_apiKey: string): Promise<boolean> {
    // No API key needed for local models
    return true;
  }

  async checkHealth(): Promise<ProviderStatus> {
    const startTime = Date.now();

    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
      });

      const latencyMs = Date.now() - startTime;

      if (response.ok) {
        const data = await response.json();
        const modelCount = data.models?.length || 0;

        return {
          isAvailable: modelCount > 0,
          latencyMs,
          lastChecked: new Date(),
          error: modelCount === 0 ? 'No models installed' : undefined,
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
        error: error instanceof Error
          ? `Ollama not running: ${error.message}`
          : 'Ollama not running',
      };
    }
  }

  async listModels(): Promise<string[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
      });

      if (!response.ok) {
        throw new ProviderError(
          'Failed to list models',
          this.type,
          'LIST_MODELS_FAILED',
          true
        );
      }

      const data = await response.json();
      return data.models?.map((m: { name: string }) => m.name) || [];
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw new ProviderError(
        'Ollama is not running',
        this.type,
        'NOT_RUNNING',
        true
      );
    }
  }

  async complete(
    messages: ChatMessage[],
    options?: CompletionOptions
  ): Promise<CompletionResponse> {
    const requestId = this.createRequestId();
    const controller = this.createAbortController(requestId);
    const startTime = Date.now();

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: options?.model || this.model,
          messages: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          stream: false,
          options: {
            num_predict: options?.maxTokens || this.config.maxTokens || DEFAULT_MAX_TOKENS,
            temperature: options?.temperature ?? this.config.temperature ?? DEFAULT_TEMPERATURE,
            top_p: options?.topP,
            stop: options?.stopSequences,
          },
        }),
        signal: options?.signal || controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new ProviderError(
          `Ollama error: ${errorText}`,
          this.type,
          'REQUEST_FAILED',
          true
        );
      }

      const data = await response.json();
      const latencyMs = Date.now() - startTime;

      return {
        id: requestId,
        content: data.message?.content || '',
        model: data.model,
        usage: {
          promptTokens: data.prompt_eval_count || 0,
          completionTokens: data.eval_count || 0,
          totalTokens: (data.prompt_eval_count || 0) + (data.eval_count || 0),
        },
        finishReason: data.done_reason === 'length' ? 'length' : 'stop',
        latencyMs,
      };
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw new ProviderError(
        error instanceof Error ? error.message : 'Request failed',
        this.type,
        'REQUEST_FAILED',
        true
      );
    } finally {
      this.cleanupAbortController(requestId);
    }
  }

  async *stream(
    messages: ChatMessage[],
    options?: CompletionOptions
  ): AsyncGenerator<StreamChunk, void, unknown> {
    const requestId = this.createRequestId();
    const controller = this.createAbortController(requestId);

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: options?.model || this.model,
          messages: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          stream: true,
          options: {
            num_predict: options?.maxTokens || this.config.maxTokens || DEFAULT_MAX_TOKENS,
            temperature: options?.temperature ?? this.config.temperature ?? DEFAULT_TEMPERATURE,
            top_p: options?.topP,
            stop: options?.stopSequences,
          },
        }),
        signal: options?.signal || controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new ProviderError(
          `Ollama error: ${errorText}`,
          this.type,
          'REQUEST_FAILED',
          true
        );
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let promptTokens = 0;
      let completionTokens = 0;

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (!line.trim()) continue;

            try {
              const data = JSON.parse(line);

              if (data.message?.content) {
                yield {
                  id: requestId,
                  content: data.message.content,
                  isComplete: false,
                };
              }

              if (data.done) {
                promptTokens = data.prompt_eval_count || 0;
                completionTokens = data.eval_count || 0;

                yield {
                  id: requestId,
                  content: '',
                  isComplete: true,
                  usage: {
                    promptTokens,
                    completionTokens,
                    totalTokens: promptTokens + completionTokens,
                  },
                };
              }
            } catch {
              // Skip invalid JSON
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw new ProviderError(
        error instanceof Error ? error.message : 'Stream failed',
        this.type,
        'STREAM_FAILED',
        true
      );
    } finally {
      this.cleanupAbortController(requestId);
    }
  }

  estimateCost(_tokens: number, _model?: string): number {
    // Local models are free
    return 0;
  }
}

/**
 * Check if Ollama is installed and running.
 */
export async function isOllamaRunning(baseUrl: string = DEFAULT_BASE_URL): Promise<boolean> {
  try {
    const response = await fetch(`${baseUrl}/api/tags`, {
      method: 'GET',
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Pull a model from Ollama library.
 */
export async function pullModel(
  modelName: string,
  baseUrl: string = DEFAULT_BASE_URL,
  onProgress?: (progress: { status: string; completed?: number; total?: number }) => void
): Promise<void> {
  const response = await fetch(`${baseUrl}/api/pull`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name: modelName }),
  });

  if (!response.ok) {
    throw new Error(`Failed to pull model: ${await response.text()}`);
  }

  const reader = response.body?.getReader();
  if (!reader) return;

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
        if (!line.trim()) continue;
        try {
          const data = JSON.parse(line);
          onProgress?.(data);
        } catch {
          // Skip invalid JSON
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export default LocalProvider;
