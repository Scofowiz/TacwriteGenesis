/**
 * Stage Generator (T162)
 * 
 * Generates content for each ending stage.
 */

import type { AIProvider } from '../providers/types';
import type { EndingPlan, EndingStage, EndingPreferences, EndingStageFeedback } from './types';

export interface StageGeneratorContext {
  /** Full story text */
  storyText: string;
  /** The ending plan */
  plan: EndingPlan;
  /** Previous stage content (for stage 2) */
  previousStageContent?: string;
  /** User feedback for revision */
  feedback?: EndingStageFeedback;
}

/**
 * Generate content for Stage 1: Beginning of the End
 */
export async function generateStage1(
  provider: AIProvider,
  context: StageGeneratorContext
): Promise<EndingStage> {
  const { storyText, plan } = context;
  const { preferences } = plan;
  
  const prompt = buildStage1Prompt(storyText, plan, context.feedback);
  
  const response = await provider.complete({
    prompt,
    maxTokens: plan.wordCountBreakdown.stage1 * 1.5, // Some buffer
    temperature: 0.8,
  });
  
  const content = cleanStageContent(response.text);
  const wordCount = content.split(/\s+/).length;
  
  return {
    number: 1,
    name: 'Beginning of the End',
    description: 'Initiates the ending sequence, building toward final resolution',
    content,
    wordCount,
    qualityScore: response.qualityScore,
    status: 'completed',
  };
}

/**
 * Generate content for Stage 2: Final Resolution
 */
export async function generateStage2(
  provider: AIProvider,
  context: StageGeneratorContext
): Promise<EndingStage> {
  const { storyText, plan, previousStageContent } = context;
  
  if (!previousStageContent) {
    throw new Error('Stage 1 content required before generating Stage 2');
  }
  
  const prompt = buildStage2Prompt(storyText, plan, previousStageContent, context.feedback);
  
  const response = await provider.complete({
    prompt,
    maxTokens: plan.wordCountBreakdown.stage2 * 1.5,
    temperature: 0.8,
  });
  
  const content = cleanStageContent(response.text);
  const wordCount = content.split(/\s+/).length;
  
  return {
    number: 2,
    name: 'Final Resolution',
    description: 'Completes the story with full resolution of plot and character arcs',
    content,
    wordCount,
    qualityScore: response.qualityScore,
    status: 'completed',
  };
}

/**
 * Generate optional epilogue
 */
export async function generateEpilogue(
  provider: AIProvider,
  context: StageGeneratorContext,
  stage2Content: string
): Promise<EndingStage> {
  const { storyText, plan, previousStageContent } = context;
  
  const prompt = buildEpiloguePrompt(storyText, plan, previousStageContent || '', stage2Content, context.feedback);
  
  const response = await provider.complete({
    prompt,
    maxTokens: (plan.wordCountBreakdown.epilogue || 500) * 1.5,
    temperature: 0.8,
  });
  
  const content = cleanStageContent(response.text);
  const wordCount = content.split(/\s+/).length;
  
  return {
    number: 2, // Treated as post-stage-2
    name: 'Epilogue',
    description: 'A glimpse into the future after the main story concludes',
    content,
    wordCount,
    qualityScore: response.qualityScore,
    status: 'completed',
  };
}

function buildStage1Prompt(
  storyText: string,
  plan: EndingPlan,
  feedback?: EndingStageFeedback
): string {
  const { preferences, analysisNotes, approachSummary, keyBeats, wordCountBreakdown } = plan;
  
  // Get recent story context
  const words = storyText.split(/\s+/);
  const contextWindow = words.length > 1500 ? words.slice(-1500).join(' ') : storyText;
  
  let prompt = `You are writing the first stage of the ending for a story. This is the "Beginning of the End" - it initiates the ending sequence and builds toward the final resolution.

STORY ANALYSIS:
${analysisNotes}

APPROACH:
${approachSummary}

KEY BEATS TO HIT:
${keyBeats.slice(0, 2).map((beat, i) => `${i + 1}. ${beat}`).join('\n')}

ENDING PREFERENCES:
- Tone: ${preferences.tone}
- Style: ${preferences.style}
${preferences.plotPointsToResolve.length > 0 ? `- Begin resolving: ${preferences.plotPointsToResolve.slice(0, 2).join(', ')}` : ''}
${preferences.characterArcs.length > 0 ? `- Character development: ${preferences.characterArcs.slice(0, 2).join(', ')}` : ''}
${preferences.themes.length > 0 ? `- Reinforce themes: ${preferences.themes.join(', ')}` : ''}

TARGET LENGTH: ~${wordCountBreakdown.stage1} words

RECENT STORY:
---
${contextWindow}
---`;

  if (feedback && feedback.requestRevision) {
    prompt += `

REVISION REQUESTED:
${feedback.keepElements.length > 0 ? `- Keep: ${feedback.keepElements.join(', ')}` : ''}
${feedback.changeElements.length > 0 ? `- Change: ${feedback.changeElements.join(', ')}` : ''}
${feedback.notes ? `- Notes: ${feedback.notes}` : ''}`;
  }

  prompt += `

Write the first stage of the ending. Begin the transition toward conclusion while maintaining the established voice and style. Build tension and momentum toward the final resolution.

Do NOT:
- Add author notes or meta-commentary
- Use section headers or "Stage 1" labels
- Summarize what you're about to write
- Rush through plot points

Continue the story directly:`;

  return prompt;
}

function buildStage2Prompt(
  storyText: string,
  plan: EndingPlan,
  stage1Content: string,
  feedback?: EndingStageFeedback
): string {
  const { preferences, keyBeats, wordCountBreakdown } = plan;
  
  // Get brief story context
  const words = storyText.split(/\s+/);
  const briefContext = words.length > 500 ? words.slice(-500).join(' ') : storyText;
  
  let prompt = `You are writing the second and final stage of the ending for a story. This is the "Final Resolution" - it completes the story with full resolution of plot and character arcs.

KEY BEATS TO COMPLETE:
${keyBeats.slice(2).map((beat, i) => `${i + 1}. ${beat}`).join('\n') || 'Complete the story with satisfying resolution'}

ENDING PREFERENCES:
- Tone: ${preferences.tone}
- Style: ${preferences.style}
${preferences.plotPointsToResolve.length > 0 ? `- Resolve: ${preferences.plotPointsToResolve.join(', ')}` : ''}
${preferences.characterArcs.length > 0 ? `- Complete arcs: ${preferences.characterArcs.join(', ')}` : ''}
${preferences.themes.length > 0 ? `- Final thematic resonance: ${preferences.themes.join(', ')}` : ''}

TARGET LENGTH: ~${wordCountBreakdown.stage2} words

STORY CONTEXT (ending):
---
${briefContext}
---

STAGE 1 (just written):
---
${stage1Content}
---`;

  if (feedback && feedback.requestRevision) {
    prompt += `

REVISION REQUESTED:
${feedback.keepElements.length > 0 ? `- Keep: ${feedback.keepElements.join(', ')}` : ''}
${feedback.changeElements.length > 0 ? `- Change: ${feedback.changeElements.join(', ')}` : ''}
${feedback.notes ? `- Notes: ${feedback.notes}` : ''}`;
  }

  prompt += `

Write the final stage of the ending. Bring the story to a complete, satisfying conclusion that:
- Resolves remaining plot threads
- Completes character arcs
- Reinforces central themes
- Matches the ${preferences.tone} tone
- Uses ${preferences.style} ending structure

Do NOT add author notes, section headers, or "The End" markers.

Continue directly from Stage 1:`;

  return prompt;
}

function buildEpiloguePrompt(
  storyText: string,
  plan: EndingPlan,
  stage1Content: string,
  stage2Content: string,
  feedback?: EndingStageFeedback
): string {
  const { preferences, wordCountBreakdown } = plan;
  
  let prompt = `You are writing an epilogue for a story that has just concluded. The epilogue should provide a glimpse into the future after the main events.

ENDING TONE: ${preferences.tone}
TARGET LENGTH: ~${wordCountBreakdown.epilogue || 500} words

STORY ENDING (final passages):
---
${stage2Content.slice(-1500)}
---`;

  if (feedback && feedback.requestRevision) {
    prompt += `

REVISION REQUESTED:
${feedback.keepElements.length > 0 ? `- Keep: ${feedback.keepElements.join(', ')}` : ''}
${feedback.changeElements.length > 0 ? `- Change: ${feedback.changeElements.join(', ')}` : ''}
${feedback.notes ? `- Notes: ${feedback.notes}` : ''}`;
  }

  prompt += `

Write an epilogue that:
- Jumps forward in time appropriately
- Shows the aftermath and new status quo
- Provides emotional closure
- Maintains the ${preferences.tone} tone
- Feels like a natural extension, not forced

Begin the epilogue (you can use time markers like "Three months later..." or similar):`;

  return prompt;
}

function cleanStageContent(text: string): string {
  let cleaned = text.trim();
  
  // Remove common LLM artifacts
  cleaned = cleaned.replace(/^(Here's|Here is|I'll write|Writing|Stage \d+:?)[\s\S]*?\n\n/i, '');
  cleaned = cleaned.replace(/^(Certainly|Sure|Okay)[\s\S]*?\n\n/i, '');
  
  // Remove any "Stage X" headers
  cleaned = cleaned.replace(/^Stage \d+:?\s*/i, '');
  cleaned = cleaned.replace(/^Beginning of the End:?\s*/i, '');
  cleaned = cleaned.replace(/^Final Resolution:?\s*/i, '');
  cleaned = cleaned.replace(/^Epilogue:?\s*/i, '');
  
  // Remove "The End" if at the very end
  cleaned = cleaned.replace(/\n*\*?\*?THE END\*?\*?\s*$/i, '');
  
  return cleaned;
}
