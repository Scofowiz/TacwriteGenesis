/**
 * Confidence Action (T106)
 * 
 * AI action to add confidence to text by removing hedging language.
 */

import type { AIActionRequest, AIActionResult } from './types';

export interface ConfidenceOptions {
  removeHedges?: boolean;
  strengthenVerbs?: boolean;
  assertiveTone?: 'moderate' | 'strong';
  preserveNuance?: boolean;
}

const DEFAULT_OPTIONS: ConfidenceOptions = {
  removeHedges: true,
  strengthenVerbs: true,
  assertiveTone: 'moderate',
  preserveNuance: true,
};

// Common hedging phrases to target
const HEDGE_EXAMPLES = [
  'I think', 'I believe', 'I feel',
  'maybe', 'perhaps', 'possibly',
  'sort of', 'kind of', 'somewhat',
  'might', 'could', 'may',
  'seems to', 'appears to',
  'in my opinion', 'I would say',
  'basically', 'essentially',
];

export function buildConfidencePrompt(
  text: string,
  options: ConfidenceOptions = DEFAULT_OPTIONS,
): string {
  const toneInstruction = options.assertiveTone === 'strong'
    ? 'Use a bold, authoritative tone.'
    : 'Use a confident but balanced tone.';

  const nuanceInstruction = options.preserveNuance
    ? 'When genuine uncertainty is appropriate, keep it but express it confidently.'
    : 'Remove all hedging language.';

  return `Rewrite the following text with more confidence and authority.

${toneInstruction}
${nuanceInstruction}

Remove or replace these types of hedging language:
- Weak openers: "I think", "I believe", "I feel"
- Qualifiers: "maybe", "perhaps", "possibly", "somewhat"
- Soft modals: "might", "could", "may" (when expressing uncertainty)
- Filler phrases: "sort of", "kind of", "basically"

Guidelines:
- Replace weak verbs with stronger alternatives
- Use declarative statements instead of tentative ones
- Remove unnecessary qualifiers
- Keep the original meaning but express it more directly
- Don't make unsubstantiated claims more extreme

Text to make more confident:
${text}`;
}

export async function addConfidence(
  request: AIActionRequest,
  options: ConfidenceOptions = DEFAULT_OPTIONS,
): Promise<AIActionResult> {
  const { text, stream } = request;

  if (!text || !text.trim()) {
    return {
      success: false,
      error: 'No text provided for confidence improvement',
    };
  }

  const systemPrompt = `You are a writing coach focused on confident communication. Your task is to rewrite text with more authority and conviction while maintaining accuracy. You respond with only the improved text, no explanations.`;

  const userPrompt = buildConfidencePrompt(text, options);

  try {
    if (stream) {
      return {
        success: true,
        streaming: true,
        action: 'confidence',
        systemPrompt,
        userPrompt,
        options: {
          temperature: 0.6,
          maxTokens: Math.max(text.split(/\s+/).length * 1.2, 256),
        },
      };
    }

    return {
      success: true,
      action: 'confidence',
      systemPrompt,
      userPrompt,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Confidence improvement failed',
    };
  }
}

// Utility to detect hedging in text
export function detectHedging(text: string): {
  hasHedging: boolean;
  hedgeCount: number;
  examples: string[];
} {
  const lowerText = text.toLowerCase();
  const foundHedges: string[] = [];

  for (const hedge of HEDGE_EXAMPLES) {
    if (lowerText.includes(hedge.toLowerCase())) {
      foundHedges.push(hedge);
    }
  }

  return {
    hasHedging: foundHedges.length > 0,
    hedgeCount: foundHedges.length,
    examples: foundHedges,
  };
}

export default addConfidence;
