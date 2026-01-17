/**
 * Auto-Complete Controller (T156)
 * 
 * Controls the chunked auto-complete process with pause/resume.
 */

import type { AIProvider } from '../providers/types';
import type {
  AutoCompleteConfig,
  AutoCompleteState,
  AutoCompleteStatus,
  AutoCompleteCallbacks,
  AutoCompleteController,
  AutoCompleteProgress,
} from './types';
import { createInitialState, DEFAULT_CONFIG } from './types';
import {
  generateChunk,
  getRecentTextWindow,
  analyzeDocumentContext,
  type ChunkGeneratorContext,
} from './chunk-generator';

export interface CreateControllerOptions {
  provider: AIProvider;
  initialText: string;
  config?: Partial<AutoCompleteConfig>;
  callbacks?: AutoCompleteCallbacks;
  documentTitle?: string;
}

/**
 * Create an auto-complete controller
 */
export function createAutoCompleteController(
  options: CreateControllerOptions
): AutoCompleteController {
  const { provider, initialText, callbacks = {} } = options;
  
  let state = createInitialState(options.config);
  let abortController: AbortController | null = null;
  let currentText = initialText;
  
  // Analyze initial document
  const docContext = analyzeDocumentContext(initialText);
  
  function updateStatus(status: AutoCompleteStatus): void {
    state.status = status;
    callbacks.onStatusChange?.(status);
  }
  
  function updateProgress(): void {
    const elapsed = state.startedAt ? Date.now() - state.startedAt : 0;
    const pauseAdjustment = state.pausedAt ? 0 : 0; // Could track total pause time
    
    const totalWords = state.chunks.reduce((sum, c) => sum + c.wordCount, 0);
    const avgWordsPerChunk = state.chunks.length > 0
      ? totalWords / state.chunks.length
      : state.config.chunkSize * 0.5; // Estimate
    
    const wordsRemaining = Math.max(0, state.config.targetWordCount - totalWords);
    const chunksRemaining = Math.ceil(wordsRemaining / avgWordsPerChunk);
    
    const timePerChunk = state.chunks.length > 0
      ? elapsed / state.chunks.length
      : 3000; // Estimate 3s per chunk
    
    state.progress = {
      currentWordCount: totalWords,
      targetWordCount: state.config.targetWordCount,
      percentage: Math.min(100, (totalWords / state.config.targetWordCount) * 100),
      chunksGenerated: state.chunks.length,
      estimatedChunksRemaining: chunksRemaining,
      averageWordsPerChunk: Math.round(avgWordsPerChunk),
      elapsedTime: elapsed,
      estimatedTimeRemaining: chunksRemaining * timePerChunk,
    };
    
    callbacks.onProgress?.(state.progress);
  }
  
  async function generateNextChunk(): Promise<boolean> {
    if (state.status !== 'running') {
      return false;
    }
    
    // Check if target reached
    const totalWords = state.chunks.reduce((sum, c) => sum + c.wordCount, 0);
    if (!state.config.continuous && totalWords >= state.config.targetWordCount) {
      return false;
    }
    
    const context: ChunkGeneratorContext = {
      storyText: currentText,
      recentText: getRecentTextWindow(currentText, 1000),
      previousChunk: state.chunks[state.chunks.length - 1],
      documentTitle: options.documentTitle,
      characters: docContext.characters,
      setting: docContext.setting,
    };
    
    try {
      const chunk = await generateChunk({
        provider,
        config: state.config,
        context,
        sequenceNumber: state.chunks.length + 1,
      });
      
      // Check if cancelled during generation
      if (state.status !== 'running') {
        return false;
      }
      
      // Add chunk to state
      state.chunks.push(chunk);
      currentText += '\n\n' + chunk.text;
      
      callbacks.onChunk?.(chunk);
      updateProgress();
      
      // Check for natural ending
      if (chunk.isFinal) {
        return false;
      }
      
      // Add delay between chunks
      if (state.config.chunkDelay > 0) {
        await new Promise(resolve => setTimeout(resolve, state.config.chunkDelay));
      }
      
      return true;
      
    } catch (error) {
      state.error = error instanceof Error ? error : new Error(String(error));
      updateStatus('error');
      callbacks.onError?.(state.error);
      return false;
    }
  }
  
  async function runGenerationLoop(): Promise<void> {
    while (await generateNextChunk()) {
      // Check for pause/cancel between iterations
      if (state.status !== 'running') {
        break;
      }
    }
    
    // If still running, we completed naturally
    if (state.status === 'running') {
      state.completedAt = Date.now();
      updateStatus('completed');
      callbacks.onComplete?.(state);
    }
  }
  
  const controller: AutoCompleteController = {
    async start() {
      if (state.status === 'running') {
        return;
      }
      
      state.startedAt = Date.now();
      abortController = new AbortController();
      updateStatus('running');
      
      await runGenerationLoop();
    },
    
    pause() {
      if (state.status !== 'running') {
        return;
      }
      
      state.pausedAt = Date.now();
      updateStatus('paused');
    },
    
    async resume() {
      if (state.status !== 'paused') {
        return;
      }
      
      state.pausedAt = undefined;
      updateStatus('running');
      
      await runGenerationLoop();
    },
    
    cancel() {
      if (state.status === 'completed' || state.status === 'cancelled') {
        return;
      }
      
      abortController?.abort();
      updateStatus('cancelled');
    },
    
    getState() {
      return { ...state };
    },
    
    reset() {
      abortController?.abort();
      state = createInitialState(options.config);
      currentText = initialText;
    },
    
    isRunning() {
      return state.status === 'running';
    },
    
    isPaused() {
      return state.status === 'paused';
    },
  };
  
  return controller;
}

/**
 * Get combined text from all chunks
 */
export function getCombinedChunkText(state: AutoCompleteState): string {
  return state.chunks.map(c => c.text).join('\n\n');
}

/**
 * Calculate quality metrics for generated content
 */
export function calculateQualityMetrics(state: AutoCompleteState): {
  averageQuality: number;
  consistencyScore: number;
  completionRate: number;
} {
  const chunks = state.chunks;
  
  if (chunks.length === 0) {
    return { averageQuality: 0, consistencyScore: 0, completionRate: 0 };
  }
  
  // Average quality from chunk scores
  const qualityScores = chunks.map(c => c.qualityScore || 0.7);
  const averageQuality = qualityScores.reduce((a, b) => a + b, 0) / qualityScores.length;
  
  // Consistency based on word count variance
  const wordCounts = chunks.map(c => c.wordCount);
  const avgWords = wordCounts.reduce((a, b) => a + b, 0) / wordCounts.length;
  const variance = wordCounts.reduce((sum, wc) => sum + Math.pow(wc - avgWords, 2), 0) / wordCounts.length;
  const consistencyScore = Math.max(0, 1 - (Math.sqrt(variance) / avgWords));
  
  // Completion rate
  const completionRate = state.progress.currentWordCount / state.progress.targetWordCount;
  
  return {
    averageQuality,
    consistencyScore,
    completionRate: Math.min(1, completionRate),
  };
}
