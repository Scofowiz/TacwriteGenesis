/**
 * Chunk Generator (T155)
 * 
 * Generates text in chunks for auto-complete feature.
 */

import { v4 as uuidv4 } from 'uuid';
import type { AIProvider } from '../providers/types';
import type {
  AutoCompleteConfig,
  AutoCompleteChunk,
  WritingStyle,
  WritingTone,
  PointOfView,
} from './types';

export interface ChunkGeneratorContext {
  /** Full story text so far */
  storyText: string;
  /** Recent text for immediate context (last ~1000 words) */
  recentText: string;
  /** Previous chunk for continuity */
  previousChunk?: AutoCompleteChunk;
  /** Document metadata */
  documentTitle?: string;
  /** Character names mentioned */
  characters?: string[];
  /** Setting/location */
  setting?: string;
}

export interface GenerateChunkOptions {
  provider: AIProvider;
  config: AutoCompleteConfig;
  context: ChunkGeneratorContext;
  sequenceNumber: number;
}

/**
 * Generate a single chunk of text
 */
export async function generateChunk(
  options: GenerateChunkOptions
): Promise<AutoCompleteChunk> {
  const { provider, config, context, sequenceNumber } = options;
  
  const prompt = buildChunkPrompt(config, context);
  
  const response = await provider.complete({
    prompt,
    maxTokens: config.chunkSize,
    temperature: 0.8,
    stopSequences: ['---', '***', 'THE END'],
  });
  
  const text = cleanChunkText(response.text, context.recentText);
  const wordCount = countWords(text);
  
  // Detect if this might be a natural ending
  const isFinal = detectNaturalEnding(text);
  
  // Extract continuation hints for next chunk
  const continuationHints = extractContinuationHints(text);
  
  return {
    id: uuidv4(),
    text,
    sequenceNumber,
    wordCount,
    timestamp: Date.now(),
    isFinal,
    qualityScore: response.qualityScore,
    continuationHints,
  };
}

function buildChunkPrompt(
  config: AutoCompleteConfig,
  context: ChunkGeneratorContext
): string {
  const styleInstructions = getStyleInstructions(config.style);
  const toneInstructions = getToneInstructions(config.tone);
  const povInstructions = getPOVInstructions(config.pointOfView);
  
  let prompt = `You are continuing a story. Write the next section naturally, maintaining consistency with the established narrative.

${styleInstructions}
${toneInstructions}
${povInstructions}
${config.genre ? `Genre: ${config.genre}` : ''}
${context.characters?.length ? `Key characters: ${context.characters.join(', ')}` : ''}
${context.setting ? `Current setting: ${context.setting}` : ''}

STORY SO FAR (ending):
---
${context.recentText}
---

Continue the story naturally. Write approximately ${Math.round(config.chunkSize * 0.75)} words.
Do NOT summarize or explain - just continue the narrative.
Do NOT add author notes or meta-commentary.
Maintain the same voice, style, and perspective as the existing text.

CONTINUE:`;

  return prompt;
}

function getStyleInstructions(style?: WritingStyle): string {
  const styles: Record<WritingStyle, string> = {
    literary: 'Style: Literary fiction with rich prose, metaphor, and thematic depth.',
    commercial: 'Style: Accessible, engaging commercial fiction with clear prose.',
    minimalist: 'Style: Minimalist, spare prose with strong subtext.',
    descriptive: 'Style: Richly descriptive with vivid imagery and detail.',
    conversational: 'Style: Natural, conversational flow with realistic dialogue.',
    formal: 'Style: Formal, polished prose appropriate for serious themes.',
    poetic: 'Style: Lyrical, poetic prose with attention to rhythm and sound.',
  };
  return style ? styles[style] : '';
}

function getToneInstructions(tone?: WritingTone): string {
  const tones: Record<WritingTone, string> = {
    serious: 'Tone: Serious and contemplative.',
    humorous: 'Tone: Humorous with wit and levity.',
    dark: 'Tone: Dark, atmospheric, potentially unsettling.',
    light: 'Tone: Light-hearted and uplifting.',
    suspenseful: 'Tone: Suspenseful, building tension.',
    romantic: 'Tone: Romantic with emotional intimacy.',
    melancholic: 'Tone: Melancholic, wistful, bittersweet.',
    hopeful: 'Tone: Hopeful despite challenges.',
  };
  return tone ? tones[tone] : '';
}

function getPOVInstructions(pov?: PointOfView): string {
  const povs: Record<PointOfView, string> = {
    'first-person': 'POV: First person narrative (I/me).',
    'second-person': 'POV: Second person narrative (you).',
    'third-person-limited': 'POV: Third person limited (he/she, one perspective).',
    'third-person-omniscient': 'POV: Third person omniscient (all perspectives).',
  };
  return pov ? povs[pov] : '';
}

function cleanChunkText(text: string, previousText: string): string {
  // Remove any accidental repetition from the start
  let cleaned = text.trim();
  
  // Remove common LLM artifacts
  cleaned = cleaned.replace(/^(Here's the continuation|Continuing|I'll continue).*?\n\n/i, '');
  cleaned = cleaned.replace(/^(Sure|Okay|Alright).*?\n\n/i, '');
  
  // Check for overlap with previous text and remove
  const words = previousText.split(/\s+/).slice(-20);
  for (let i = words.length; i >= 5; i--) {
    const phrase = words.slice(-i).join(' ');
    if (cleaned.startsWith(phrase)) {
      cleaned = cleaned.slice(phrase.length).trim();
      break;
    }
  }
  
  // Ensure starts with proper word boundary
  cleaned = cleaned.replace(/^\s*[^\w"'([\-—]/, '');
  
  return cleaned;
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(w => w.length > 0).length;
}

function detectNaturalEnding(text: string): boolean {
  const endingPatterns = [
    /the end\.?$/i,
    /\.\.\.\s*$/,
    /finally.*peace\./i,
    /closed (his|her|their) eyes.*last time/i,
    /and that was (that|how)/i,
    /everything (changed|ended|began anew)/i,
  ];
  
  const cleanText = text.trim().toLowerCase();
  return endingPatterns.some(pattern => pattern.test(cleanText));
}

function extractContinuationHints(text: string): string[] {
  const hints: string[] = [];
  
  // Extract last mentioned characters
  const namePattern = /[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?/g;
  const names = text.match(namePattern) || [];
  const uniqueNames = [...new Set(names.slice(-5))];
  if (uniqueNames.length) {
    hints.push(`Characters: ${uniqueNames.join(', ')}`);
  }
  
  // Check for incomplete actions/tension
  if (text.includes('...') || text.endsWith(',') || /\bwhen\b/i.test(text.slice(-100))) {
    hints.push('Unresolved tension');
  }
  
  // Detect dialogue in progress
  if ((text.match(/"/g) || []).length % 2 !== 0) {
    hints.push('Dialogue in progress');
  }
  
  return hints;
}

/**
 * Get recent text window for context
 */
export function getRecentTextWindow(fullText: string, maxWords: number = 1000): string {
  const words = fullText.split(/\s+/);
  if (words.length <= maxWords) {
    return fullText;
  }
  return words.slice(-maxWords).join(' ');
}

/**
 * Detect document attributes from text
 */
export function analyzeDocumentContext(text: string): Partial<ChunkGeneratorContext> {
  const context: Partial<ChunkGeneratorContext> = {};
  
  // Detect POV
  const firstPersonCount = (text.match(/\bI\b/g) || []).length;
  const thirdPersonCount = (text.match(/\b(he|she|they)\b/gi) || []).length;
  
  // Detect character names (simple heuristic)
  const namePattern = /([A-Z][a-z]+)(?:\s+said|\s+asked|\s+replied|\s+thought)/g;
  const matches = [...text.matchAll(namePattern)];
  context.characters = [...new Set(matches.map(m => m[1]))].slice(0, 5);
  
  return context;
}
