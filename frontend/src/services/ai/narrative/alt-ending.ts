/**
 * Alternative Ending Action (T139)
 * 
 * Generates a completely different ending for the story.
 */

import { NarrativeAction, NarrativeActionResult, NarrativeContext } from './types';

export interface AltEndingOptions {
  contrastWith?: 'current' | 'happy' | 'sad' | 'twist';
  preserveCharacterArcs?: boolean;
  targetWordCount?: number;
}

export const altEndingAction: NarrativeAction = {
  id: 'alt-ending',
  name: 'Alternative Ending',
  mode: 'branch',
  icon: '🔄',
  description: 'Generate a different ending for the story',
  shortcut: 'Ctrl+Shift+Alt+E',
  
  async execute(context: NarrativeContext): Promise<NarrativeActionResult> {
    const { text, documentContext, provider, options } = context;
    
    const altOptions: AltEndingOptions = {
      contrastWith: (options as any)?.contrastWith || 'current',
      preserveCharacterArcs: (options as any)?.preserveCharacterArcs ?? true,
      targetWordCount: options?.wordCount || 400,
    };
    
    const prompt = buildAltEndingPrompt(text, documentContext, altOptions);
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: altOptions.targetWordCount! * 2,
        temperature: 0.85,
      });

      return {
        success: true,
        content: response.text,
        metadata: {
          action: 'alt-ending',
          contrastWith: altOptions.contrastWith,
          preservedArcs: altOptions.preserveCharacterArcs,
          tokensUsed: response.tokensUsed,
          model: response.model,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate alternative ending',
      };
    }
  },
};

function buildAltEndingPrompt(
  text: string,
  documentContext?: any,
  options?: AltEndingOptions
): string {
  const parts: string[] = [];
  
  parts.push('Generate an alternative ending for this story.');
  
  switch (options?.contrastWith) {
    case 'happy':
      parts.push('Create a darker, more tragic ending than expected.');
      break;
    case 'sad':
      parts.push('Create a more hopeful, uplifting ending than expected.');
      break;
    case 'twist':
      parts.push('Create an ending with a major unexpected revelation or twist.');
      break;
    default:
      parts.push('Create an ending that takes the story in a meaningfully different direction.');
  }
  
  if (options?.preserveCharacterArcs) {
    parts.push('Maintain character consistency - their choices should still feel authentic.');
  }
  
  parts.push(`Target length: approximately ${options?.targetWordCount || 400} words`);
  
  if (documentContext?.characters?.length) {
    parts.push(`\nKey characters: ${documentContext.characters.map((c: any) => `${c.name} (${c.role})`).join(', ')}`);
  }
  
  if (documentContext?.themes?.length) {
    parts.push(`Themes to address: ${documentContext.themes.join(', ')}`);
  }
  
  const contextLength = Math.min(text.length, 4000);
  parts.push('\n---\n');
  parts.push('Story (for context):');
  parts.push(text.slice(-contextLength));
  parts.push('\n---\n');
  parts.push('Alternative ending:');
  
  return parts.join('\n');
}

export default altEndingAction;
