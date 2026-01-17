/**
 * Failover Logic (T113)
 * 
 * Implements auto-failover logic for AI providers.
 * Handles provider failures and automatically switches to backup providers.
 */

import { providerManager } from './provider-manager';
import type { ProviderType, AIProvider, CompletionOptions, StreamingOptions } from './provider-interface';

export type FailoverReason = 
  | 'rate_limit'
  | 'auth_error'
  | 'network_error'
  | 'timeout'
  | 'server_error'
  | 'unknown';

export interface FailoverEvent {
  timestamp: Date;
  fromProvider: ProviderType;
  toProvider: ProviderType;
  reason: FailoverReason;
  errorMessage: string;
}

export interface FailoverState {
  isFailedOver: boolean;
  currentProvider: ProviderType | null;
  originalProvider: ProviderType | null;
  events: FailoverEvent[];
  consecutiveFailures: Map<ProviderType, number>;
}

export interface FailoverConfig {
  maxRetries: number;
  retryDelayMs: number;
  maxConsecutiveFailures: number;
  healthCheckIntervalMs: number;
  cooldownPeriodMs: number;
}

const DEFAULT_CONFIG: FailoverConfig = {
  maxRetries: 2,
  retryDelayMs: 1000,
  maxConsecutiveFailures: 3,
  healthCheckIntervalMs: 60000,  // 1 minute
  cooldownPeriodMs: 300000,      // 5 minutes
};

type FailoverCallback = (event: FailoverEvent) => void;

class ProviderFailover {
  private config: FailoverConfig;
  private state: FailoverState;
  private cooldownUntil: Map<ProviderType, Date>;
  private callbacks: FailoverCallback[];
  private healthCheckInterval: ReturnType<typeof setInterval> | null;

  constructor(config: Partial<FailoverConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.state = {
      isFailedOver: false,
      currentProvider: null,
      originalProvider: null,
      events: [],
      consecutiveFailures: new Map(),
    };
    this.cooldownUntil = new Map();
    this.callbacks = [];
    this.healthCheckInterval = null;
  }

  /**
   * Start health check monitoring
   */
  startHealthChecks(): void {
    if (this.healthCheckInterval) return;

    this.healthCheckInterval = setInterval(
      () => this.runHealthChecks(),
      this.config.healthCheckIntervalMs,
    );
  }

  /**
   * Stop health check monitoring
   */
  stopHealthChecks(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
  }

  /**
   * Run health checks on all providers
   */
  private async runHealthChecks(): Promise<void> {
    const providers = providerManager.getAllProviders();

    for (const [type, provider] of providers) {
      try {
        const health = provider.getHealthStatus();
        
        if (!health.healthy && this.isInCooldown(type)) {
          // Provider recovered, remove from cooldown
          this.cooldownUntil.delete(type);
          this.state.consecutiveFailures.set(type, 0);
          
          // Try to recover to original provider if available
          if (this.state.isFailedOver && this.state.originalProvider === type) {
            this.recoverToOriginal();
          }
        }
      } catch (error) {
        // Health check failed
        this.recordFailure(type, 'network_error', 'Health check failed');
      }
    }
  }

  /**
   * Check if a provider is in cooldown
   */
  isInCooldown(provider: ProviderType): boolean {
    const until = this.cooldownUntil.get(provider);
    if (!until) return false;
    return new Date() < until;
  }

  /**
   * Record a provider failure
   */
  recordFailure(
    provider: ProviderType,
    reason: FailoverReason,
    errorMessage: string,
  ): void {
    const failures = (this.state.consecutiveFailures.get(provider) || 0) + 1;
    this.state.consecutiveFailures.set(provider, failures);

    // Put in cooldown if too many failures
    if (failures >= this.config.maxConsecutiveFailures) {
      const cooldownUntil = new Date(
        Date.now() + this.config.cooldownPeriodMs
      );
      this.cooldownUntil.set(provider, cooldownUntil);
    }
  }

  /**
   * Execute with failover support
   */
  async executeWithFailover<T>(
    operation: (provider: AIProvider) => Promise<T>,
    preferredProvider?: ProviderType,
  ): Promise<T> {
    const providers = this.getOrderedProviders(preferredProvider);

    let lastError: Error | null = null;

    for (const provider of providers) {
      if (this.isInCooldown(provider.type)) {
        continue;
      }

      for (let attempt = 0; attempt <= this.config.maxRetries; attempt++) {
        try {
          const result = await operation(provider);
          
          // Success - reset failure count
          this.state.consecutiveFailures.set(provider.type, 0);
          
          // Record recovery if we failed over
          if (
            this.state.isFailedOver &&
            provider.type !== this.state.originalProvider
          ) {
            this.state.currentProvider = provider.type;
          }
          
          return result;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          const reason = this.classifyError(error);
          
          // Record failure
          this.recordFailure(provider.type, reason, errorMessage);
          
          // Don't retry auth errors
          if (reason === 'auth_error') {
            break;
          }
          
          // Wait before retry
          if (attempt < this.config.maxRetries) {
            await this.delay(this.config.retryDelayMs * (attempt + 1));
          }
          
          lastError = error instanceof Error ? error : new Error(errorMessage);
        }
      }

      // This provider failed, try failover
      const nextProvider = this.getNextProvider(provider.type);
      if (nextProvider) {
        this.triggerFailover(provider.type, nextProvider.type, 'server_error', lastError?.message || 'Unknown');
      }
    }

    throw lastError || new Error('All providers failed');
  }

  /**
   * Get providers in priority order
   */
  private getOrderedProviders(preferred?: ProviderType): AIProvider[] {
    const all = providerManager.getAllProviders();
    const providers: AIProvider[] = [];

    // Add preferred first if available
    if (preferred && all.has(preferred)) {
      const provider = all.get(preferred);
      if (provider && !this.isInCooldown(preferred)) {
        providers.push(provider);
      }
    }

    // Add remaining in priority order
    const priority: ProviderType[] = ['openai', 'anthropic', 'local'];
    for (const type of priority) {
      if (type === preferred) continue;
      const provider = all.get(type);
      if (provider && !this.isInCooldown(type)) {
        providers.push(provider);
      }
    }

    return providers;
  }

  /**
   * Get next provider after current fails
   */
  private getNextProvider(current: ProviderType): AIProvider | null {
    const priority: ProviderType[] = ['openai', 'anthropic', 'local'];
    const currentIndex = priority.indexOf(current);
    
    for (let i = currentIndex + 1; i < priority.length; i++) {
      const type = priority[i];
      if (!this.isInCooldown(type)) {
        return providerManager.getProvider(type) || null;
      }
    }
    
    return null;
  }

  /**
   * Classify error type
   */
  private classifyError(error: unknown): FailoverReason {
    if (!(error instanceof Error)) return 'unknown';
    
    const message = error.message.toLowerCase();
    
    if (message.includes('401') || message.includes('unauthorized') || message.includes('auth')) {
      return 'auth_error';
    }
    if (message.includes('429') || message.includes('rate limit') || message.includes('too many')) {
      return 'rate_limit';
    }
    if (message.includes('timeout') || message.includes('timed out')) {
      return 'timeout';
    }
    if (message.includes('network') || message.includes('fetch') || message.includes('connect')) {
      return 'network_error';
    }
    if (message.includes('500') || message.includes('502') || message.includes('503')) {
      return 'server_error';
    }
    
    return 'unknown';
  }

  /**
   * Trigger a failover event
   */
  private triggerFailover(
    from: ProviderType,
    to: ProviderType,
    reason: FailoverReason,
    errorMessage: string,
  ): void {
    const event: FailoverEvent = {
      timestamp: new Date(),
      fromProvider: from,
      toProvider: to,
      reason,
      errorMessage,
    };

    this.state.events.push(event);
    this.state.isFailedOver = true;
    this.state.originalProvider = this.state.originalProvider || from;
    this.state.currentProvider = to;

    // Keep only last 50 events
    if (this.state.events.length > 50) {
      this.state.events = this.state.events.slice(-50);
    }

    // Notify callbacks
    for (const callback of this.callbacks) {
      try {
        callback(event);
      } catch (e) {
        console.error('Failover callback error:', e);
      }
    }
  }

  /**
   * Attempt to recover to original provider
   */
  private recoverToOriginal(): void {
    if (!this.state.originalProvider) return;

    this.state.isFailedOver = false;
    this.state.currentProvider = this.state.originalProvider;
    this.state.originalProvider = null;
  }

  /**
   * Register a failover callback
   */
  onFailover(callback: FailoverCallback): () => void {
    this.callbacks.push(callback);
    return () => {
      this.callbacks = this.callbacks.filter((c) => c !== callback);
    };
  }

  /**
   * Get current failover state
   */
  getState(): FailoverState {
    return { ...this.state };
  }

  /**
   * Get recent failover events
   */
  getRecentEvents(count: number = 10): FailoverEvent[] {
    return this.state.events.slice(-count);
  }

  /**
   * Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Singleton instance
export const providerFailover = new ProviderFailover();

// Start health checks on import
if (typeof window !== 'undefined') {
  providerFailover.startHealthChecks();
}

export default providerFailover;
