/**
 * Ending Planner (T161)
 * 
 * Analyzes story and creates a structured ending plan.
 */

import { v4 as uuidv4 } from 'uuid';
import type { AIProvider } from '../providers/types';
import type { EndingPlan, EndingPreferences, TONE_DESCRIPTIONS, STYLE_DESCRIPTIONS } from './types';

export interface EndingPlannerContext {
  /** Full story text */
  storyText: string;
  /** Document title */
  title?: string;
  /** User's ending preferences */
  preferences: EndingPreferences;
  /** Detected characters */
  characters?: string[];
  /** Current word count */
  currentWordCount: number;
}

/**
 * Create an ending plan based on story analysis
 */
export async function createEndingPlan(
  provider: AIProvider,
  context: EndingPlannerContext
): Promise<EndingPlan> {
  const { storyText, title, preferences, currentWordCount } = context;
  
  const analysisPrompt = buildAnalysisPrompt(context);
  
  const response = await provider.complete({
    prompt: analysisPrompt,
    maxTokens: 1500,
    temperature: 0.6,
  });
  
  const analysis = parseAnalysisResponse(response.text);
  
  // Calculate word count breakdown
  const totalEndingWords = preferences.targetWordCount;
  const epilogueWords = preferences.includeEpilogue ? Math.round(totalEndingWords * 0.2) : 0;
  const remainingWords = totalEndingWords - epilogueWords;
  
  const plan: EndingPlan = {
    id: uuidv4(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    preferences,
    analysisNotes: analysis.notes,
    approachSummary: analysis.approach,
    keyBeats: analysis.beats,
    wordCountBreakdown: {
      stage1: Math.round(remainingWords * 0.45),
      stage2: Math.round(remainingWords * 0.55),
      epilogue: epilogueWords > 0 ? epilogueWords : undefined,
    },
  };
  
  return plan;
}

function buildAnalysisPrompt(context: EndingPlannerContext): string {
  const { storyText, title, preferences, currentWordCount } = context;
  
  // Get last portion of story for context
  const words = storyText.split(/\s+/);
  const contextWindow = words.length > 2000 
    ? words.slice(-2000).join(' ')
    : storyText;
  
  return `You are a story analyst helping plan the ending of a narrative.

STORY CONTEXT:
${title ? `Title: ${title}` : ''}
Current length: ~${currentWordCount} words

RECENT STORY TEXT:
---
${contextWindow}
---

USER'S ENDING PREFERENCES:
- Desired tone: ${preferences.tone}
- Structural style: ${preferences.style}
- Target ending length: ~${preferences.targetWordCount} words
${preferences.plotPointsToResolve.length > 0 ? `- Plot points to resolve: ${preferences.plotPointsToResolve.join(', ')}` : ''}
${preferences.characterArcs.length > 0 ? `- Character arcs to complete: ${preferences.characterArcs.join(', ')}` : ''}
${preferences.themes.length > 0 ? `- Themes to reinforce: ${preferences.themes.join(', ')}` : ''}
${preferences.includeEpilogue ? '- Include an epilogue after the main ending' : ''}
${preferences.customInstructions ? `- Additional instructions: ${preferences.customInstructions}` : ''}

Analyze this story and create an ending plan. Respond in this exact format:

ANALYSIS NOTES:
[Brief analysis of where the story stands, what needs resolution, emotional trajectory]

APPROACH:
[How you'll approach the ending to achieve the desired tone and style]

KEY BEATS:
1. [First key beat for the ending]
2. [Second key beat]
3. [Third key beat]
4. [Fourth key beat]
5. [Fifth key beat if needed]

Ensure the plan:
- Respects the established voice and style
- Provides satisfying resolution
- Matches the requested tone (${preferences.tone})
- Uses the requested structure (${preferences.style})`;
}

interface ParsedAnalysis {
  notes: string;
  approach: string;
  beats: string[];
}

function parseAnalysisResponse(response: string): ParsedAnalysis {
  const result: ParsedAnalysis = {
    notes: '',
    approach: '',
    beats: [],
  };
  
  // Extract analysis notes
  const notesMatch = response.match(/ANALYSIS NOTES:\s*([\s\S]*?)(?=APPROACH:|$)/i);
  if (notesMatch) {
    result.notes = notesMatch[1].trim();
  }
  
  // Extract approach
  const approachMatch = response.match(/APPROACH:\s*([\s\S]*?)(?=KEY BEATS:|$)/i);
  if (approachMatch) {
    result.approach = approachMatch[1].trim();
  }
  
  // Extract key beats
  const beatsMatch = response.match(/KEY BEATS:\s*([\s\S]*?)$/i);
  if (beatsMatch) {
    const beatsText = beatsMatch[1];
    const beatLines = beatsText.split('\n').filter(line => /^\d+\.\s/.test(line.trim()));
    result.beats = beatLines.map(line => line.replace(/^\d+\.\s*/, '').trim());
  }
  
  // Ensure we have at least some beats
  if (result.beats.length === 0) {
    result.beats = [
      'Build toward climax',
      'Character confrontation or revelation',
      'Turning point or decision',
      'Resolution and denouement',
    ];
  }
  
  return result;
}

/**
 * Suggest plot points based on story analysis
 */
export async function suggestPlotPoints(
  provider: AIProvider,
  storyText: string
): Promise<string[]> {
  const contextWindow = storyText.split(/\s+/).slice(-1500).join(' ');
  
  const prompt = `Analyze this story excerpt and identify the main unresolved plot points that should be addressed in the ending.

STORY:
---
${contextWindow}
---

List 3-5 unresolved plot points, one per line, without numbering:`;

  const response = await provider.complete({
    prompt,
    maxTokens: 300,
    temperature: 0.4,
  });
  
  return response.text
    .split('\n')
    .map(line => line.replace(/^[-•*]\s*/, '').trim())
    .filter(line => line.length > 0 && line.length < 100)
    .slice(0, 5);
}

/**
 * Suggest character arcs based on story analysis
 */
export async function suggestCharacterArcs(
  provider: AIProvider,
  storyText: string
): Promise<string[]> {
  const contextWindow = storyText.split(/\s+/).slice(-1500).join(' ');
  
  const prompt = `Analyze this story excerpt and identify the main character arcs that should be completed in the ending.

STORY:
---
${contextWindow}
---

List 2-4 character arcs that need resolution, format as "Character: their arc", one per line:`;

  const response = await provider.complete({
    prompt,
    maxTokens: 300,
    temperature: 0.4,
  });
  
  return response.text
    .split('\n')
    .map(line => line.replace(/^[-•*]\s*/, '').trim())
    .filter(line => line.length > 0 && line.includes(':'))
    .slice(0, 4);
}

/**
 * Suggest themes based on story analysis
 */
export async function suggestThemes(
  provider: AIProvider,
  storyText: string
): Promise<string[]> {
  const contextWindow = storyText.split(/\s+/).slice(-1500).join(' ');
  
  const prompt = `Analyze this story excerpt and identify the main themes that should be reinforced in the ending.

STORY:
---
${contextWindow}
---

List 2-4 central themes, one per line, without numbering:`;

  const response = await provider.complete({
    prompt,
    maxTokens: 200,
    temperature: 0.4,
  });
  
  return response.text
    .split('\n')
    .map(line => line.replace(/^[-•*]\s*/, '').trim())
    .filter(line => line.length > 0 && line.length < 50)
    .slice(0, 4);
}
