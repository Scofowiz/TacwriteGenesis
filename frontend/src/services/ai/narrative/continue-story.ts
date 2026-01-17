/**
 * Continue Story Action (T135)
 * 
 * Continues the story naturally from the current point.
 * Maintains voice, style, and narrative flow.
 */

import { NarrativeAction, NarrativeActionResult, NarrativeContext } from './types';

export const continueStoryAction: NarrativeAction = {
  id: 'continue-story',
  name: 'Continue Story',
  mode: 'continue',
  icon: '📖',
  description: 'Continue the narrative naturally from where it left off',
  shortcut: 'Ctrl+Shift+S',
  
  async execute(context: NarrativeContext): Promise<NarrativeActionResult> {
    const { text, documentContext, provider, options } = context;
    
    const prompt = buildContinuePrompt(text, documentContext, options);
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: options?.maxTokens ?? 500,
        temperature: options?.temperature ?? 0.8,
        stopSequences: options?.stopSequences,
      });

      return {
        success: true,
        content: response.text,
        metadata: {
          action: 'continue-story',
          tokensUsed: response.tokensUsed,
          model: response.model,
          continuationType: detectContinuationType(response.text),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to continue story',
      };
    }
  },
};

function buildContinuePrompt(
  text: string,
  documentContext?: { title?: string; genre?: string; tone?: string },
  options?: { wordCount?: number; includeDialogue?: boolean }
): string {
  const parts: string[] = [];
  
  parts.push('You are a creative writing assistant. Continue the following story naturally.');
  parts.push('Maintain the existing voice, style, pacing, and narrative flow.');
  
  if (documentContext?.genre) {
    parts.push(`Genre: ${documentContext.genre}`);
  }
  
  if (documentContext?.tone) {
    parts.push(`Tone: ${documentContext.tone}`);
  }
  
  if (options?.wordCount) {
    parts.push(`Target length: approximately ${options.wordCount} words`);
  }
  
  if (options?.includeDialogue === false) {
    parts.push('Focus on narrative prose, minimize dialogue.');
  }
  
  parts.push('\n---\n');
  parts.push('Story so far:');
  parts.push(text);
  parts.push('\n---\n');
  parts.push('Continue the story:');
  
  return parts.join('\n');
}

function detectContinuationType(text: string): string {
  const hasDialogue = /"[^"]+"|'[^']+'/g.test(text);
  const hasActionWords = /\b(ran|jumped|grabbed|shouted|whispered)\b/i.test(text);
  const hasIntrospection = /\b(thought|wondered|felt|realized|remembered)\b/i.test(text);
  
  if (hasDialogue && hasActionWords) return 'action-dialogue';
  if (hasDialogue) return 'dialogue';
  if (hasActionWords) return 'action';
  if (hasIntrospection) return 'introspection';
  return 'narrative';
}

export default continueStoryAction;
