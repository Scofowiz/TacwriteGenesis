/**
 * Clarity Action (T105)
 * 
 * AI action to improve text clarity, making it easier to understand.
 */

import type { AIActionRequest, AIActionResult } from './types';

export interface ClarityOptions {
  simplifyVocabulary?: boolean;
  breakLongSentences?: boolean;
  addTransitions?: boolean;
  targetReadingLevel?: 'simple' | 'standard' | 'advanced';
}

const DEFAULT_OPTIONS: ClarityOptions = {
  simplifyVocabulary: false,
  breakLongSentences: true,
  addTransitions: true,
  targetReadingLevel: 'standard',
};

export function buildClarityPrompt(
  text: string,
  options: ClarityOptions = DEFAULT_OPTIONS,
): string {
  const readingLevelDesc = {
    simple: 'Use simple, everyday language suitable for general audiences.',
    standard: 'Use clear, professional language.',
    advanced: 'Maintain sophisticated vocabulary while improving structure.',
  };

  const vocabInstruction = options.simplifyVocabulary
    ? 'Replace complex words with simpler alternatives where possible.'
    : '';

  const sentenceInstruction = options.breakLongSentences
    ? 'Break overly long sentences into shorter, more digestible ones.'
    : '';

  const transitionInstruction = options.addTransitions
    ? 'Add transition words or phrases to improve flow between ideas.'
    : '';

  return `Rewrite the following text to improve its clarity.

${readingLevelDesc[options.targetReadingLevel || 'standard']}
${vocabInstruction}
${sentenceInstruction}
${transitionInstruction}

Guidelines:
- Make the meaning immediately clear
- Remove ambiguous phrasing
- Use active voice when appropriate
- Eliminate unnecessary jargon
- Ensure logical progression of ideas
- Preserve the original meaning and tone

Text to clarify:
${text}`;
}

export async function clarify(
  request: AIActionRequest,
  options: ClarityOptions = DEFAULT_OPTIONS,
): Promise<AIActionResult> {
  const { text, stream } = request;

  if (!text || !text.trim()) {
    return {
      success: false,
      error: 'No text provided for clarity improvement',
    };
  }

  const systemPrompt = `You are a professional editor focused on clarity. Your task is to rewrite text to be clearer and easier to understand while preserving meaning. You respond with only the improved text, no explanations.`;

  const userPrompt = buildClarityPrompt(text, options);

  try {
    if (stream) {
      return {
        success: true,
        streaming: true,
        action: 'clarity',
        systemPrompt,
        userPrompt,
        options: {
          temperature: 0.5,  // Lower for precision
          maxTokens: Math.max(text.split(/\s+/).length * 1.5, 256),
        },
      };
    }

    return {
      success: true,
      action: 'clarity',
      systemPrompt,
      userPrompt,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Clarity improvement failed',
    };
  }
}

export default clarify;
