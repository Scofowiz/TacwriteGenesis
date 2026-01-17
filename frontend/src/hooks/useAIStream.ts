/**
 * Streaming Client Hook (T101)
 * 
 * React hook for consuming SSE streams from the AI service.
 * Handles connection, buffering, and error recovery.
 */

import { useState, useCallback, useRef, useEffect } from 'react';

export type StreamStatus = 'idle' | 'connecting' | 'streaming' | 'complete' | 'error';

export interface QualityMetrics {
  overall_score: number;
  clarity_score: number;
  coherence_score: number;
  engagement_score: number;
  readability_score: number;
  style_score: number;
  word_count: number;
  sentence_count: number;
  improvement_delta: number;
}

export interface StreamEvent {
  type: 'session' | 'chunk' | 'complete' | 'error';
  data: any;
}

export interface StreamResult {
  sessionId: string | null;
  content: string;
  chunks: number;
  latencyMs: number;
  quality: QualityMetrics | null;
}

export interface StreamError {
  message: string;
  code: string;
  retryable: boolean;
}

export interface UseAIStreamOptions {
  onChunk?: (content: string, index: number) => void;
  onComplete?: (result: StreamResult) => void;
  onError?: (error: StreamError) => void;
  onSessionStart?: (sessionId: string) => void;
  baseUrl?: string;
}

export interface AIStreamRequest {
  action: string;
  text: string;
  context?: string;
  documentId?: string;
  provider?: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface UseAIStreamReturn {
  status: StreamStatus;
  content: string;
  result: StreamResult | null;
  error: StreamError | null;
  isStreaming: boolean;
  stream: (request: AIStreamRequest) => Promise<void>;
  cancel: () => void;
  reset: () => void;
}

export function useAIStream(options: UseAIStreamOptions = {}): UseAIStreamReturn {
  const {
    onChunk,
    onComplete,
    onError,
    onSessionStart,
    baseUrl = '/api',
  } = options;

  const [status, setStatus] = useState<StreamStatus>('idle');
  const [content, setContent] = useState('');
  const [result, setResult] = useState<StreamResult | null>(null);
  const [error, setError] = useState<StreamError | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const contentRef = useRef('');

  // Cancel any ongoing stream
  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStatus('idle');
  }, []);

  // Reset state
  const reset = useCallback(() => {
    cancel();
    setContent('');
    setResult(null);
    setError(null);
    contentRef.current = '';
  }, [cancel]);

  // Start streaming
  const stream = useCallback(async (request: AIStreamRequest) => {
    // Cancel any existing stream
    cancel();
    reset();

    // Create new abort controller
    abortControllerRef.current = new AbortController();

    setStatus('connecting');
    contentRef.current = '';

    try {
      const response = await fetch(`${baseUrl}/ai/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
        },
        body: JSON.stringify({
          action: request.action,
          text: request.text,
          context: request.context,
          document_id: request.documentId,
          provider: request.provider,
          model: request.model,
          max_tokens: request.maxTokens || 1024,
          temperature: request.temperature || 0.7,
        }),
        signal: abortControllerRef.current.signal,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let sessionId: string | null = null;
      let chunkCount = 0;

      setStatus('streaming');

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Parse SSE events from buffer
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer

        let eventType = '';
        let eventData = '';

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            eventType = line.slice(7).trim();
          } else if (line.startsWith('data: ')) {
            eventData = line.slice(6);
          } else if (line === '' && eventType && eventData) {
            // End of event, process it
            try {
              const data = JSON.parse(eventData);

              switch (eventType) {
                case 'session':
                  sessionId = data.id;
                  onSessionStart?.(data.id);
                  break;

                case 'chunk':
                  chunkCount++;
                  contentRef.current += data.content;
                  setContent(contentRef.current);
                  onChunk?.(data.content, data.index);
                  break;

                case 'complete':
                  const streamResult: StreamResult = {
                    sessionId: data.session_id,
                    content: contentRef.current,
                    chunks: data.chunks,
                    latencyMs: data.latency_ms,
                    quality: data.quality,
                  };
                  setResult(streamResult);
                  setStatus('complete');
                  onComplete?.(streamResult);
                  break;

                case 'error':
                  const streamError: StreamError = {
                    message: data.message,
                    code: data.code,
                    retryable: data.retryable || false,
                  };
                  setError(streamError);
                  setStatus('error');
                  onError?.(streamError);
                  break;
              }
            } catch (e) {
              console.error('Failed to parse SSE event:', e);
            }

            eventType = '';
            eventData = '';
          }
        }
      }

      // If we reached here without complete/error, mark as complete
      if (status === 'streaming') {
        setStatus('complete');
      }

    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // Cancelled by user
        setStatus('idle');
        return;
      }

      const streamError: StreamError = {
        message: err instanceof Error ? err.message : 'Unknown error',
        code: 'CONNECTION_ERROR',
        retryable: true,
      };
      setError(streamError);
      setStatus('error');
      onError?.(streamError);
    } finally {
      abortControllerRef.current = null;
    }
  }, [baseUrl, cancel, reset, onChunk, onComplete, onError, onSessionStart, status]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    status,
    content,
    result,
    error,
    isStreaming: status === 'streaming' || status === 'connecting',
    stream,
    cancel,
    reset,
  };
}

/**
 * Hook for enhancing text with quality iteration (non-streaming)
 */
export function useAIEnhance(baseUrl: string = '/api') {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const enhance = useCallback(async (
    text: string,
    action: string = 'enhance',
    context?: string,
    documentId?: string,
  ) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${baseUrl}/ai/enhance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          action,
          context,
          document_id: documentId,
        }),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      setResult(data);
      return data;

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Enhancement failed';
      setError(message);
      throw err;

    } finally {
      setIsLoading(false);
    }
  }, [baseUrl]);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return {
    enhance,
    isLoading,
    result,
    error,
    reset,
  };
}

export default useAIStream;
