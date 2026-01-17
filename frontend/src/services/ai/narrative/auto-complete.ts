/**
 * Auto-Complete Action (T136)
 * 
 * Generates content in chunks toward a word count target.
 * Supports pause/resume and progress tracking.
 */

import { NarrativeAction, NarrativeActionResult, NarrativeContext } from './types';

export interface AutoCompleteOptions {
  targetWordCount: number;
  chunkSize?: number; // Default 1000 words
  onProgress?: (progress: AutoCompleteProgress) => void;
  onChunkComplete?: (chunk: string, chunkNumber: number) => void;
  signal?: AbortSignal;
}

export interface AutoCompleteProgress {
  currentWordCount: number;
  targetWordCount: number;
  chunksCompleted: number;
  estimatedChunksRemaining: number;
  percentComplete: number;
}

export async function autoComplete(
  context: NarrativeContext,
  options: AutoCompleteOptions
): Promise<NarrativeActionResult> {
  const { text, provider } = context;
  const { 
    targetWordCount, 
    chunkSize = 1000, 
    onProgress, 
    onChunkComplete,
    signal 
  } = options;

  const currentWordCount = countWords(text);
  const wordsNeeded = targetWordCount - currentWordCount;
  
  if (wordsNeeded <= 0) {
    return {
      success: true,
      content: '',
      metadata: {
        action: 'auto-complete',
        message: 'Target word count already reached',
      },
    };
  }

  const estimatedChunks = Math.ceil(wordsNeeded / chunkSize);
  let generatedContent = '';
  let chunksCompleted = 0;
  let currentText = text;

  try {
    while (countWords(generatedContent) < wordsNeeded) {
      // Check for abort
      if (signal?.aborted) {
        return {
          success: false,
          content: generatedContent,
          error: 'Auto-complete cancelled by user',
          metadata: {
            action: 'auto-complete',
            chunksCompleted,
            wordCount: countWords(generatedContent),
            cancelled: true,
          },
        };
      }

      // Generate next chunk
      const chunk = await generateChunk(currentText, provider, chunkSize, context);
      
      generatedContent += (generatedContent ? '\n\n' : '') + chunk;
      currentText = text + generatedContent;
      chunksCompleted++;

      // Report progress
      const currentTotal = countWords(generatedContent);
      onProgress?.({
        currentWordCount: currentWordCount + currentTotal,
        targetWordCount,
        chunksCompleted,
        estimatedChunksRemaining: Math.max(0, Math.ceil((wordsNeeded - currentTotal) / chunkSize)),
        percentComplete: Math.min(100, (currentTotal / wordsNeeded) * 100),
      });

      onChunkComplete?.(chunk, chunksCompleted);

      // Small delay between chunks to prevent rate limiting
      await delay(500);
    }

    return {
      success: true,
      content: generatedContent,
      metadata: {
        action: 'auto-complete',
        chunksCompleted,
        wordCount: countWords(generatedContent),
        targetWordCount,
      },
    };
  } catch (error) {
    return {
      success: false,
      content: generatedContent,
      error: error instanceof Error ? error.message : 'Auto-complete failed',
      metadata: {
        action: 'auto-complete',
        chunksCompleted,
        wordCount: countWords(generatedContent),
        partial: true,
      },
    };
  }
}

async function generateChunk(
  text: string,
  provider: any,
  targetWords: number,
  context: NarrativeContext
): Promise<string> {
  const prompt = buildChunkPrompt(text, targetWords, context.documentContext);
  
  const response = await provider.generate({
    prompt,
    maxTokens: Math.ceil(targetWords * 1.5), // Account for tokens != words
    temperature: 0.8,
  });

  return response.text;
}

function buildChunkPrompt(
  text: string,
  targetWords: number,
  documentContext?: any
): string {
  const contextLength = Math.min(text.length, 3000); // Last ~3000 chars for context
  const recentText = text.slice(-contextLength);

  const parts: string[] = [];
  
  parts.push('Continue this story naturally. Write approximately ' + targetWords + ' words.');
  parts.push('Maintain the voice, style, and narrative flow.');
  parts.push('Do not repeat content that was just written.');
  parts.push('Advance the plot while maintaining character consistency.');
  
  if (documentContext?.genre) {
    parts.push(`Genre: ${documentContext.genre}`);
  }
  
  parts.push('\n---\n');
  parts.push('Recent context:');
  parts.push(recentText);
  parts.push('\n---\n');
  parts.push('Continue:');
  
  return parts.join('\n');
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export const autoCompleteAction: NarrativeAction = {
  id: 'auto-complete',
  name: 'Auto-Complete',
  mode: 'continue',
  icon: '🚀',
  description: 'Generate content in chunks toward a word count target',
  shortcut: 'Ctrl+Shift+A',
  
  async execute(context: NarrativeContext): Promise<NarrativeActionResult> {
    // For single execution, generate one chunk
    return autoComplete(context, {
      targetWordCount: countWords(context.text) + 1000,
      chunkSize: 1000,
    });
  },
};

export default autoCompleteAction;
