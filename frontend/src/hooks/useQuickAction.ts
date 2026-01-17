/**
 * useQuickAction Hook (T126)
 * 
 * Hook for executing AI quick actions with loading state and error handling.
 * Supports cancellation, retry, and result caching.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { useAIStore } from '@/stores/ai-store';

interface QuickActionOptions {
  onComplete?: (action: string, result: string) => void;
  onError?: (action: string, error: string) => void;
  cacheResults?: boolean;
  cacheDuration?: number; // ms
}

interface QuickActionResult {
  executeAction: (actionId: string, text: string, options?: ExecuteOptions) => Promise<string | null>;
  isLoading: string | null; // action ID that is loading
  error: string | null;
  result: string | null;
  cancel: () => void;
  retry: () => Promise<string | null>;
  clearResult: () => void;
}

interface ExecuteOptions {
  stream?: boolean;
  context?: Record<string, any>;
}

interface CacheEntry {
  result: string;
  timestamp: number;
}

const resultCache = new Map<string, CacheEntry>();

export function useQuickAction(options: QuickActionOptions = {}): QuickActionResult {
  const {
    onComplete,
    onError,
    cacheResults = true,
    cacheDuration = 5 * 60 * 1000, // 5 minutes
  } = options;

  const [isLoading, setIsLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastRequestRef = useRef<{ actionId: string; text: string; options?: ExecuteOptions } | null>(null);

  const { provider, isConfigured } = useAIStore();

  // Generate cache key
  const getCacheKey = useCallback((actionId: string, text: string): string => {
    return `${actionId}:${text.slice(0, 100)}:${provider}`;
  }, [provider]);

  // Check cache for result
  const getFromCache = useCallback((actionId: string, text: string): string | null => {
    if (!cacheResults) return null;
    
    const key = getCacheKey(actionId, text);
    const entry = resultCache.get(key);
    
    if (entry && Date.now() - entry.timestamp < cacheDuration) {
      return entry.result;
    }
    
    // Remove stale entry
    if (entry) {
      resultCache.delete(key);
    }
    
    return null;
  }, [cacheResults, cacheDuration, getCacheKey]);

  // Save result to cache
  const saveToCache = useCallback((actionId: string, text: string, resultText: string) => {
    if (!cacheResults) return;
    
    const key = getCacheKey(actionId, text);
    resultCache.set(key, {
      result: resultText,
      timestamp: Date.now(),
    });
  }, [cacheResults, getCacheKey]);

  // Execute action
  const executeAction = useCallback(
    async (actionId: string, text: string, execOptions?: ExecuteOptions): Promise<string | null> => {
      if (!text.trim()) {
        setError('No text provided');
        return null;
      }

      if (!isConfigured) {
        setError('No AI provider configured');
        return null;
      }

      // Check cache first
      const cachedResult = getFromCache(actionId, text);
      if (cachedResult) {
        setResult(cachedResult);
        onComplete?.(actionId, cachedResult);
        return cachedResult;
      }

      // Cancel any existing request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Store for retry
      lastRequestRef.current = { actionId, text, options: execOptions };

      // Create new abort controller
      abortControllerRef.current = new AbortController();

      setIsLoading(actionId);
      setError(null);
      setResult(null);

      try {
        const response = await fetch('/api/ai/quick-action', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action: actionId,
            text,
            stream: execOptions?.stream ?? false,
            context: execOptions?.context,
          }),
          signal: abortControllerRef.current.signal,
          credentials: 'include',
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `Request failed: ${response.statusText}`);
        }

        let resultText: string;

        if (execOptions?.stream && response.headers.get('Content-Type')?.includes('text/event-stream')) {
          resultText = await handleStreamResponse(response);
        } else {
          const data = await response.json();
          resultText = data.result || data.enhanced_text || data.text || '';
        }

        // Save to cache
        saveToCache(actionId, text, resultText);

        setResult(resultText);
        setIsLoading(null);
        onComplete?.(actionId, resultText);

        return resultText;
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          // Request was cancelled
          setIsLoading(null);
          return null;
        }

        const errorMessage = err instanceof Error ? err.message : 'An error occurred';
        setError(errorMessage);
        setIsLoading(null);
        onError?.(actionId, errorMessage);

        return null;
      }
    },
    [isConfigured, getFromCache, saveToCache, onComplete, onError]
  );

  // Handle streaming response
  const handleStreamResponse = async (response: Response): Promise<string> => {
    const reader = response.body?.getReader();
    if (!reader) throw new Error('No reader available');

    const decoder = new TextDecoder();
    let fullText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'content') {
              fullText += data.text;
              setResult(fullText); // Update result as we stream
            } else if (data.type === 'complete') {
              return fullText;
            }
          } catch {}
        }
      }
    }

    return fullText;
  };

  // Cancel ongoing request
  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(null);
  }, []);

  // Retry last request
  const retry = useCallback(async (): Promise<string | null> => {
    if (!lastRequestRef.current) {
      setError('No previous request to retry');
      return null;
    }

    const { actionId, text, options } = lastRequestRef.current;
    return executeAction(actionId, text, options);
  }, [executeAction]);

  // Clear result
  const clearResult = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    executeAction,
    isLoading,
    error,
    result,
    cancel,
    retry,
    clearResult,
  };
}

/**
 * Preload action - call action API ahead of time to warm up caches
 */
export async function preloadAction(actionId: string, text: string): Promise<void> {
  try {
    await fetch('/api/ai/quick-action/preload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: actionId,
        text: text.slice(0, 500), // Only send first 500 chars for preload
      }),
      credentials: 'include',
    });
  } catch {
    // Preload failures are silent
  }
}

/**
 * Batch execute multiple actions
 */
export async function batchExecuteActions(
  actions: { actionId: string; text: string }[],
  onProgress?: (completed: number, total: number) => void
): Promise<Map<string, string>> {
  const results = new Map<string, string>();
  let completed = 0;

  for (const { actionId, text } of actions) {
    try {
      const response = await fetch('/api/ai/quick-action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: actionId,
          text,
        }),
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        results.set(actionId, data.result || data.text || '');
      }
    } catch {
      // Continue with other actions
    }

    completed++;
    onProgress?.(completed, actions.length);
  }

  return results;
}

export default useQuickAction;
