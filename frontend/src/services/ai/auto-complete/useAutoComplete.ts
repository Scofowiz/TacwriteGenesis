/**
 * useAutoComplete Hook (T157)
 * 
 * React hook for auto-complete functionality with real-time updates.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { useAIProvider } from '../../../hooks/useAIProvider';
import type {
  AutoCompleteConfig,
  AutoCompleteState,
  AutoCompleteChunk,
  AutoCompleteProgress,
  AutoCompleteStatus,
  AutoCompleteController,
} from './types';
import { createInitialState } from './types';
import { createAutoCompleteController, getCombinedChunkText, calculateQualityMetrics } from './auto-complete-controller';

export interface UseAutoCompleteOptions {
  /** Initial document text */
  initialText: string;
  /** Document title */
  documentTitle?: string;
  /** Configuration overrides */
  config?: Partial<AutoCompleteConfig>;
  /** Callback when chunk is generated */
  onChunk?: (chunk: AutoCompleteChunk) => void;
  /** Callback to insert text into editor */
  onInsertText?: (text: string) => void;
  /** Auto-insert chunks as they're generated */
  autoInsert?: boolean;
}

export interface UseAutoCompleteReturn {
  /** Current state */
  state: AutoCompleteState;
  /** Start auto-complete */
  start: () => Promise<void>;
  /** Pause generation */
  pause: () => void;
  /** Resume generation */
  resume: () => Promise<void>;
  /** Cancel generation */
  cancel: () => void;
  /** Reset to initial state */
  reset: () => void;
  /** Get all generated text */
  getGeneratedText: () => string;
  /** Accept all generated text */
  acceptAll: () => void;
  /** Accept up to a specific chunk */
  acceptUpTo: (chunkId: string) => void;
  /** Reject all generated text */
  rejectAll: () => void;
  /** Quality metrics */
  qualityMetrics: {
    averageQuality: number;
    consistencyScore: number;
    completionRate: number;
  };
  /** Is currently running */
  isRunning: boolean;
  /** Is paused */
  isPaused: boolean;
  /** Is complete */
  isComplete: boolean;
  /** Has error */
  hasError: boolean;
  /** Update configuration */
  updateConfig: (config: Partial<AutoCompleteConfig>) => void;
}

export function useAutoComplete(options: UseAutoCompleteOptions): UseAutoCompleteReturn {
  const { initialText, documentTitle, config: initialConfig, onChunk, onInsertText, autoInsert = false } = options;
  
  const { provider } = useAIProvider();
  const [state, setState] = useState<AutoCompleteState>(() => createInitialState(initialConfig));
  const [config, setConfig] = useState<Partial<AutoCompleteConfig>>(initialConfig || {});
  
  const controllerRef = useRef<AutoCompleteController | null>(null);
  const insertedChunksRef = useRef<Set<string>>(new Set());
  
  // Create controller when provider is available
  useEffect(() => {
    if (!provider) return;
    
    controllerRef.current = createAutoCompleteController({
      provider,
      initialText,
      config,
      documentTitle,
      callbacks: {
        onChunk: (chunk) => {
          setState(prev => ({
            ...prev,
            chunks: [...prev.chunks, chunk],
          }));
          
          onChunk?.(chunk);
          
          // Auto-insert if enabled
          if (autoInsert && !insertedChunksRef.current.has(chunk.id)) {
            insertedChunksRef.current.add(chunk.id);
            onInsertText?.(chunk.text);
          }
        },
        onProgress: (progress) => {
          setState(prev => ({ ...prev, progress }));
        },
        onStatusChange: (status) => {
          setState(prev => ({ ...prev, status }));
        },
        onComplete: (completedState) => {
          setState(completedState);
        },
        onError: (error) => {
          setState(prev => ({ ...prev, error, status: 'error' }));
        },
      },
    });
    
    return () => {
      controllerRef.current?.cancel();
    };
  }, [provider, initialText, config, documentTitle, autoInsert, onChunk, onInsertText]);
  
  const start = useCallback(async () => {
    if (!controllerRef.current) return;
    insertedChunksRef.current.clear();
    await controllerRef.current.start();
  }, []);
  
  const pause = useCallback(() => {
    controllerRef.current?.pause();
  }, []);
  
  const resume = useCallback(async () => {
    if (!controllerRef.current) return;
    await controllerRef.current.resume();
  }, []);
  
  const cancel = useCallback(() => {
    controllerRef.current?.cancel();
  }, []);
  
  const reset = useCallback(() => {
    controllerRef.current?.reset();
    insertedChunksRef.current.clear();
    setState(createInitialState(config));
  }, [config]);
  
  const getGeneratedText = useCallback(() => {
    return getCombinedChunkText(state);
  }, [state]);
  
  const acceptAll = useCallback(() => {
    if (!onInsertText) return;
    
    // Insert any chunks not yet inserted
    for (const chunk of state.chunks) {
      if (!insertedChunksRef.current.has(chunk.id)) {
        insertedChunksRef.current.add(chunk.id);
        onInsertText(chunk.text);
      }
    }
  }, [state.chunks, onInsertText]);
  
  const acceptUpTo = useCallback((chunkId: string) => {
    if (!onInsertText) return;
    
    for (const chunk of state.chunks) {
      if (!insertedChunksRef.current.has(chunk.id)) {
        insertedChunksRef.current.add(chunk.id);
        onInsertText(chunk.text);
      }
      if (chunk.id === chunkId) break;
    }
  }, [state.chunks, onInsertText]);
  
  const rejectAll = useCallback(() => {
    reset();
  }, [reset]);
  
  const updateConfig = useCallback((newConfig: Partial<AutoCompleteConfig>) => {
    setConfig(prev => ({ ...prev, ...newConfig }));
  }, []);
  
  const qualityMetrics = calculateQualityMetrics(state);
  
  return {
    state,
    start,
    pause,
    resume,
    cancel,
    reset,
    getGeneratedText,
    acceptAll,
    acceptUpTo,
    rejectAll,
    qualityMetrics,
    isRunning: state.status === 'running',
    isPaused: state.status === 'paused',
    isComplete: state.status === 'completed',
    hasError: state.status === 'error',
    updateConfig,
  };
}

export default useAutoComplete;
