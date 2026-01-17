/**
 * Enhance Action (T103)
 * 
 * AI action to enhance text quality, improving clarity, flow, and engagement.
 */

import type { AIActionRequest, AIActionResult } from './types';

export interface EnhanceOptions {
  focusAreas?: ('clarity' | 'flow' | 'engagement' | 'conciseness')[];
  preserveVoice?: boolean;
  targetAudience?: 'general' | 'academic' | 'professional' | 'casual';
}

const DEFAULT_OPTIONS: EnhanceOptions = {
  focusAreas: ['clarity', 'flow', 'engagement'],
  preserveVoice: true,
  targetAudience: 'general',
};

export function buildEnhancePrompt(
  text: string,
  options: EnhanceOptions = DEFAULT_OPTIONS,
): string {
  const focusDescription = options.focusAreas?.length
    ? `Focus particularly on: ${options.focusAreas.join(', ')}.`
    : '';

  const audienceDescription = options.targetAudience !== 'general'
    ? `The text is intended for a ${options.targetAudience} audience.`
    : '';

  const voiceInstruction = options.preserveVoice
    ? "Maintain the author's unique voice and style while making improvements."
    : '';

  return `Enhance the following text to improve its overall quality.

${focusDescription}
${audienceDescription}
${voiceInstruction}

Guidelines:
- Remove weak words (very, really, just, quite, etc.)
- Vary sentence length and structure
- Strengthen verbs and use active voice where appropriate
- Eliminate redundancy
- Improve transitions between ideas
- Maintain the original meaning and intent

Text to enhance:
${text}`;
}

export async function enhance(
  request: AIActionRequest,
  options: EnhanceOptions = DEFAULT_OPTIONS,
): Promise<AIActionResult> {
  const { text, context, provider, stream } = request;

  if (!text || !text.trim()) {
    return {
      success: false,
      error: 'No text provided for enhancement',
    };
  }

  const systemPrompt = `You are a professional writing editor. Your task is to enhance text quality while preserving the author's voice and intent. You respond with only the improved text, no explanations or commentary.`;

  const userPrompt = buildEnhancePrompt(text, options);

  try {
    if (stream) {
      // Return streaming configuration
      return {
        success: true,
        streaming: true,
        action: 'enhance',
        systemPrompt,
        userPrompt,
        options: {
          temperature: 0.7,
          maxTokens: Math.max(text.split(/\s+/).length * 2, 512),
        },
      };
    }

    // Non-streaming would call provider directly
    // This is handled by the caller
    return {
      success: true,
      action: 'enhance',
      systemPrompt,
      userPrompt,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Enhancement failed',
    };
  }
}

export default enhance;
