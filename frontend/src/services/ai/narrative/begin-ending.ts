/**
 * Begin Ending Action (T137)
 * 
 * Initiates the ending sequence for the story.
 * First stage of the two-stage ending flow.
 */

import { NarrativeAction, NarrativeActionResult, NarrativeContext } from './types';

export interface EndingOptions {
  tone: 'hopeful' | 'bittersweet' | 'tragic' | 'ambiguous' | 'triumphant';
  style: 'gradual' | 'twist' | 'circular' | 'open' | 'definitive';
  resolveThreads?: string[];
  targetWordCount?: number;
}

export const beginEndingAction: NarrativeAction = {
  id: 'begin-ending',
  name: 'Begin Ending',
  mode: 'continue',
  icon: '🎬',
  description: 'Start the story\'s concluding sequence',
  shortcut: 'Ctrl+Shift+End',
  
  async execute(context: NarrativeContext): Promise<NarrativeActionResult> {
    const { text, documentContext, provider, options } = context;
    
    // Extract ending options from general options
    const endingOptions: EndingOptions = {
      tone: (options as any)?.endingTone || 'bittersweet',
      style: (options as any)?.endingStyle || 'gradual',
      resolveThreads: documentContext?.plotPoints,
      targetWordCount: options?.wordCount || 500,
    };
    
    const prompt = buildBeginEndingPrompt(text, documentContext, endingOptions);
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: endingOptions.targetWordCount! * 2,
        temperature: 0.7,
      });

      return {
        success: true,
        content: response.text,
        metadata: {
          action: 'begin-ending',
          stage: 1,
          tone: endingOptions.tone,
          style: endingOptions.style,
          tokensUsed: response.tokensUsed,
          model: response.model,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to begin ending',
      };
    }
  },
};

function buildBeginEndingPrompt(
  text: string,
  documentContext?: any,
  options?: EndingOptions
): string {
  const parts: string[] = [];
  
  parts.push('You are a master storyteller. Begin wrapping up this story.');
  parts.push(`Create an ending with a ${options?.tone || 'bittersweet'} tone.`);
  parts.push(`Use a ${options?.style || 'gradual'} ending style.`);
  parts.push('This is the BEGINNING of the ending - not the final conclusion.');
  parts.push('Start transitioning toward resolution while maintaining tension.');
  
  if (documentContext?.title) {
    parts.push(`Story title: "${documentContext.title}"`);
  }
  
  if (documentContext?.characters?.length) {
    parts.push(`Key characters: ${documentContext.characters.map((c: any) => c.name).join(', ')}`);
  }
  
  if (options?.resolveThreads?.length) {
    parts.push(`Plot threads to begin resolving: ${options.resolveThreads.join(', ')}`);
  }
  
  parts.push(`Target length: approximately ${options?.targetWordCount || 500} words`);
  
  // Include last portion of the story for context
  const contextLength = Math.min(text.length, 4000);
  parts.push('\n---\n');
  parts.push('Story context (recent section):');
  parts.push(text.slice(-contextLength));
  parts.push('\n---\n');
  parts.push('Begin the ending:');
  
  return parts.join('\n');
}

export function getEndingToneDescriptions(): Record<string, string> {
  return {
    hopeful: 'Optimistic resolution with promise for the future',
    bittersweet: 'Mixed emotions - loss tempered with gain',
    tragic: 'Sorrowful conclusion with lasting impact',
    ambiguous: 'Open to interpretation, thought-provoking',
    triumphant: 'Victorious, celebratory resolution',
  };
}

export function getEndingStyleDescriptions(): Record<string, string> {
  return {
    gradual: 'Slow wind-down with reflection',
    twist: 'Unexpected revelation changes everything',
    circular: 'Returns to where it began, transformed',
    open: 'Leaves room for imagination',
    definitive: 'Clear, conclusive resolution',
  };
}

export default beginEndingAction;
