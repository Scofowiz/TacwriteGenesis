/**
 * Dialogue Action (T107)
 * 
 * AI action to improve dialogue, making it more natural and character-distinct.
 */

import type { AIActionRequest, AIActionResult } from './types';

export interface DialogueOptions {
  characterVoices?: boolean;
  naturalPacing?: boolean;
  subtext?: boolean;
  format?: 'prose' | 'screenplay' | 'stage';
}

const DEFAULT_OPTIONS: DialogueOptions = {
  characterVoices: true,
  naturalPacing: true,
  subtext: false,
  format: 'prose',
};

export function buildDialoguePrompt(
  text: string,
  options: DialogueOptions = DEFAULT_OPTIONS,
): string {
  const voiceInstruction = options.characterVoices
    ? 'Give each character a distinct voice based on their personality and background.'
    : '';

  const pacingInstruction = options.naturalPacing
    ? 'Use natural speech patterns with interruptions, pauses, and incomplete sentences where appropriate.'
    : '';

  const subtextInstruction = options.subtext
    ? 'Add subtext and implied meaning beneath the surface conversation.'
    : '';

  const formatInstructions = {
    prose: 'Format as narrative prose with dialogue tags.',
    screenplay: 'Format as screenplay dialogue with character names and parentheticals.',
    stage: 'Format as stage play dialogue with character names.',
  };

  return `Improve the dialogue in the following text.

${voiceInstruction}
${pacingInstruction}
${subtextInstruction}
${formatInstructions[options.format || 'prose']}

Guidelines:
- Make dialogue sound natural and conversational
- Avoid on-the-nose dialogue that states the obvious
- Use contractions and informal language where appropriate
- Add beats and action tags to break up long exchanges
- Ensure each character sounds distinct
- Show character emotions through word choice and rhythm
- Remove unnecessary dialogue tags when context is clear

Text with dialogue to improve:
${text}`;
}

export async function improveDialogue(
  request: AIActionRequest,
  options: DialogueOptions = DEFAULT_OPTIONS,
): Promise<AIActionResult> {
  const { text, stream } = request;

  if (!text || !text.trim()) {
    return {
      success: false,
      error: 'No text provided for dialogue improvement',
    };
  }

  const systemPrompt = `You are a dialogue specialist and screenwriter. Your task is to improve dialogue to sound more natural and distinct while maintaining story context. You respond with only the improved text, no explanations.`;

  const userPrompt = buildDialoguePrompt(text, options);

  try {
    if (stream) {
      return {
        success: true,
        streaming: true,
        action: 'dialogue',
        systemPrompt,
        userPrompt,
        options: {
          temperature: 0.8,  // Higher for creative dialogue
          maxTokens: Math.max(text.split(/\s+/).length * 1.5, 512),
        },
      };
    }

    return {
      success: true,
      action: 'dialogue',
      systemPrompt,
      userPrompt,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Dialogue improvement failed',
    };
  }
}

// Utility to detect dialogue in text
export function detectDialogue(text: string): {
  hasDialogue: boolean;
  dialoguePercentage: number;
  speakerCount: number;
} {
  // Match quoted text
  const quoteMatches = text.match(/"[^"]+"|'[^']+'/g) || [];
  
  // Estimate dialogue percentage
  const dialogueChars = quoteMatches.reduce((sum, q) => sum + q.length, 0);
  const dialoguePercentage = dialogueChars / text.length;

  // Rough estimate of unique speakers (based on dialogue tags)
  const tagPatterns = /(?:said|asked|replied|shouted|whispered|muttered|exclaimed)\s+(\w+)/gi;
  const speakers = new Set<string>();
  let match;
  while ((match = tagPatterns.exec(text)) !== null) {
    speakers.add(match[1].toLowerCase());
  }

  return {
    hasDialogue: quoteMatches.length > 0,
    dialoguePercentage: Math.round(dialoguePercentage * 100),
    speakerCount: speakers.size,
  };
}

export default improveDialogue;
