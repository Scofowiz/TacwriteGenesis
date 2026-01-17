/**
 * AI Provider Manager with fallback.
 * T093: Create provider manager with fallback
 * Manages multiple AI providers and handles failover.
 */

import {
  type AIProvider,
  type ProviderType,
  type ProviderConfig,
  type ChatMessage,
  type CompletionOptions,
  type CompletionResponse,
  type StreamChunk,
  type ProviderStatus,
  ProviderError,
} from './provider-interface';
import { OpenAIProvider } from './providers/openai';
import { AnthropicProvider } from './providers/anthropic';
import { LocalProvider } from './providers/local';

/**
 * Provider priority and failover configuration.
 */
export interface ProviderManagerConfig {
  /** Primary provider type */
  primary: ProviderType;
  /** Fallback providers in order of preference */
  fallbacks: ProviderType[];
  /** Individual provider configurations */
  providers: Partial<Record<ProviderType, ProviderConfig>>;
  /** Enable automatic failover */
  autoFailover: boolean;
  /** Max retry attempts per provider */
  maxRetries: number;
  /** Health check interval in ms */
  healthCheckInterval: number;
}

const DEFAULT_CONFIG: ProviderManagerConfig = {
  primary: 'openai',
  fallbacks: ['anthropic', 'local'],
  providers: {},
  autoFailover: true,
  maxRetries: 2,
  healthCheckInterval: 60000, // 1 minute
};

/**
 * Callback for failover events.
 */
export type FailoverCallback = (
  from: ProviderType,
  to: ProviderType,
  reason: string
) => void;

/**
 * Manages multiple AI providers with health monitoring and failover.
 */
export class ProviderManager {
  private config: ProviderManagerConfig;
  private providers: Map<ProviderType, AIProvider> = new Map();
  private healthStatus: Map<ProviderType, ProviderStatus> = new Map();
  private healthCheckTimer: ReturnType<typeof setInterval> | null = null;
  private failoverCallbacks: Set<FailoverCallback> = new Set();
  private currentProvider: ProviderType;

  constructor(config: Partial<ProviderManagerConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.currentProvider = this.config.primary;
    this.initializeProviders();
  }

  /**
   * Initialize all configured providers.
   */
  private initializeProviders(): void {
    const providerTypes: ProviderType[] = [
      this.config.primary,
      ...this.config.fallbacks,
    ];

    for (const type of providerTypes) {
      const providerConfig = this.config.providers[type] || { type };
      this.providers.set(type, this.createProvider(type, providerConfig));
    }
  }

  /**
   * Create a provider instance.
   */
  private createProvider(type: ProviderType, config: ProviderConfig): AIProvider {
    switch (type) {
      case 'openai':
        return new OpenAIProvider(config);
      case 'anthropic':
        return new AnthropicProvider(config);
      case 'local':
        return new LocalProvider(config);
      default:
        throw new Error(`Unknown provider type: ${type}`);
    }
  }

  /**
   * Get the current active provider.
   */
  getActiveProvider(): AIProvider {
    const provider = this.providers.get(this.currentProvider);
    if (!provider) {
      throw new Error(`Provider not found: ${this.currentProvider}`);
    }
    return provider;
  }

  /**
   * Get a specific provider by type.
   */
  getProvider(type: ProviderType): AIProvider | undefined {
    return this.providers.get(type);
  }

  /**
   * Get all configured provider types.
   */
  getProviderTypes(): ProviderType[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Set the primary provider.
   */
  setActiveProvider(type: ProviderType): void {
    if (!this.providers.has(type)) {
      throw new Error(`Provider not configured: ${type}`);
    }
    const previousProvider = this.currentProvider;
    this.currentProvider = type;
    
    if (previousProvider !== type) {
      this.notifyFailover(previousProvider, type, 'Manual switch');
    }
  }

  /**
   * Configure a provider.
   */
  configureProvider(type: ProviderType, config: ProviderConfig): void {
    this.config.providers[type] = config;
    this.providers.set(type, this.createProvider(type, config));
  }

  /**
   * Check health of all providers.
   */
  async checkAllHealth(): Promise<Map<ProviderType, ProviderStatus>> {
    const healthChecks = Array.from(this.providers.entries()).map(
      async ([type, provider]) => {
        const status = await provider.checkHealth();
        this.healthStatus.set(type, status);
        return [type, status] as const;
      }
    );

    await Promise.all(healthChecks);
    return this.healthStatus;
  }

  /**
   * Get cached health status.
   */
  getHealthStatus(): Map<ProviderType, ProviderStatus> {
    return new Map(this.healthStatus);
  }

  /**
   * Start periodic health checks.
   */
  startHealthMonitoring(): void {
    if (this.healthCheckTimer) return;

    // Initial check
    this.checkAllHealth();

    // Periodic checks
    this.healthCheckTimer = setInterval(() => {
      this.checkAllHealth();
    }, this.config.healthCheckInterval);
  }

  /**
   * Stop health monitoring.
   */
  stopHealthMonitoring(): void {
    if (this.healthCheckTimer) {
      clearInterval(this.healthCheckTimer);
      this.healthCheckTimer = null;
    }
  }

  /**
   * Register a failover callback.
   */
  onFailover(callback: FailoverCallback): () => void {
    this.failoverCallbacks.add(callback);
    return () => this.failoverCallbacks.delete(callback);
  }

  /**
   * Notify listeners of a failover event.
   */
  private notifyFailover(from: ProviderType, to: ProviderType, reason: string): void {
    for (const callback of this.failoverCallbacks) {
      try {
        callback(from, to, reason);
      } catch (error) {
        console.error('[ProviderManager] Failover callback error:', error);
      }
    }
  }

  /**
   * Get the next available fallback provider.
   */
  private getNextFallback(currentType: ProviderType): ProviderType | null {
    const allProviders = [this.config.primary, ...this.config.fallbacks];
    const currentIndex = allProviders.indexOf(currentType);

    for (let i = currentIndex + 1; i < allProviders.length; i++) {
      const type = allProviders[i];
      const provider = this.providers.get(type);
      const status = this.healthStatus.get(type);

      if (provider?.isConfigured() && status?.isAvailable !== false) {
        return type;
      }
    }

    return null;
  }

  /**
   * Complete a request with automatic failover.
   */
  async complete(
    messages: ChatMessage[],
    options?: CompletionOptions
  ): Promise<CompletionResponse & { provider: ProviderType }> {
    let lastError: Error | null = null;
    let currentType = this.currentProvider;
    let attempts = 0;

    while (attempts < this.config.maxRetries * (this.config.fallbacks.length + 1)) {
      const provider = this.providers.get(currentType);
      if (!provider) {
        currentType = this.getNextFallback(currentType) || this.config.primary;
        continue;
      }

      try {
        const response = await provider.complete(messages, options);
        return { ...response, provider: currentType };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        attempts++;

        // Check if we should failover
        if (
          this.config.autoFailover &&
          error instanceof ProviderError &&
          error.isRetryable
        ) {
          const nextProvider = this.getNextFallback(currentType);
          if (nextProvider) {
            this.notifyFailover(currentType, nextProvider, error.message);
            currentType = nextProvider;
            this.currentProvider = nextProvider; // Update active provider
            continue;
          }
        }

        // If not retryable or no fallback, throw
        throw error;
      }
    }

    throw lastError || new Error('All providers failed');
  }

  /**
   * Stream a request with automatic failover.
   */
  async *stream(
    messages: ChatMessage[],
    options?: CompletionOptions
  ): AsyncGenerator<StreamChunk & { provider: ProviderType }, void, unknown> {
    let currentType = this.currentProvider;
    let attempts = 0;

    while (attempts < this.config.maxRetries) {
      const provider = this.providers.get(currentType);
      if (!provider) {
        const nextProvider = this.getNextFallback(currentType);
        if (nextProvider) {
          currentType = nextProvider;
          continue;
        }
        throw new Error('No available provider');
      }

      try {
        for await (const chunk of provider.stream(messages, options)) {
          yield { ...chunk, provider: currentType };
        }
        return;
      } catch (error) {
        attempts++;

        // Check if we should failover
        if (
          this.config.autoFailover &&
          error instanceof ProviderError &&
          error.isRetryable
        ) {
          const nextProvider = this.getNextFallback(currentType);
          if (nextProvider) {
            this.notifyFailover(currentType, nextProvider, (error as Error).message);
            currentType = nextProvider;
            this.currentProvider = nextProvider;
            continue;
          }
        }

        throw error;
      }
    }
  }

  /**
   * Clean up resources.
   */
  destroy(): void {
    this.stopHealthMonitoring();
    this.failoverCallbacks.clear();
    this.providers.clear();
    this.healthStatus.clear();
  }
}

// Singleton instance
let managerInstance: ProviderManager | null = null;

/**
 * Get the global provider manager instance.
 */
export function getProviderManager(): ProviderManager {
  if (!managerInstance) {
    managerInstance = new ProviderManager();
  }
  return managerInstance;
}

/**
 * Initialize the provider manager with configuration.
 */
export function initializeProviderManager(
  config: Partial<ProviderManagerConfig>
): ProviderManager {
  if (managerInstance) {
    managerInstance.destroy();
  }
  managerInstance = new ProviderManager(config);
  return managerInstance;
}

export default ProviderManager;
