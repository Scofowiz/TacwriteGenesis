/**
 * Continue Action (T104)
 * 
 * AI action to continue text naturally, maintaining voice and narrative flow.
 */

import type { AIActionRequest, AIActionResult } from './types';

export interface ContinueOptions {
  length?: 'short' | 'medium' | 'long';
  direction?: string;
  preserveStyle?: boolean;
  targetWords?: number;
}

const LENGTH_TOKENS: Record<string, number> = {
  short: 150,
  medium: 300,
  long: 600,
};

const DEFAULT_OPTIONS: ContinueOptions = {
  length: 'medium',
  preserveStyle: true,
};

export function buildContinuePrompt(
  text: string,
  options: ContinueOptions = DEFAULT_OPTIONS,
): string {
  const lengthInstruction = options.targetWords
    ? `Write approximately ${options.targetWords} words.`
    : `Write a ${options.length || 'medium'} continuation.`;

  const directionInstruction = options.direction
    ? `Take the narrative in this direction: ${options.direction}`
    : '';

  return `Continue the following text naturally.

${lengthInstruction}
${directionInstruction}

Guidelines:
- Maintain the established voice and tone
- Continue from exactly where the text ends
- Keep consistent with character voices if present
- Match the pacing and rhythm of the original
- Don't repeat what was already written
- Make the transition seamless

Text to continue:
${text}`;
}

export async function continueText(
  request: AIActionRequest,
  options: ContinueOptions = DEFAULT_OPTIONS,
): Promise<AIActionResult> {
  const { text, context, stream } = request;

  if (!text || !text.trim()) {
    return {
      success: false,
      error: 'No text provided to continue',
    };
  }

  const systemPrompt = `You are a creative writing assistant. Your task is to continue text naturally while maintaining the author's voice and style. You respond with only the continuation, no explanations or commentary. Do not repeat the original text.`;

  const userPrompt = buildContinuePrompt(text, options);

  const maxTokens = options.targetWords
    ? Math.ceil(options.targetWords * 1.5)
    : LENGTH_TOKENS[options.length || 'medium'];

  try {
    if (stream) {
      return {
        success: true,
        streaming: true,
        action: 'continue',
        systemPrompt,
        userPrompt,
        options: {
          temperature: 0.8,  // Slightly higher for creativity
          maxTokens,
        },
      };
    }

    return {
      success: true,
      action: 'continue',
      systemPrompt,
      userPrompt,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Continue failed',
    };
  }
}

export default continueText;
