/**
 * Inner Thoughts Action (T141)
 * 
 * Adds character internal monologue and introspection.
 */

import { NarrativeAction, NarrativeActionResult, NarrativeContext } from './types';

export interface InnerThoughtsOptions {
  characterName?: string;
  thoughtStyle?: 'stream-of-consciousness' | 'reflective' | 'anxious' | 'analytical';
  italicize?: boolean;
}

export const innerThoughtsAction: NarrativeAction = {
  id: 'inner-thoughts',
  name: 'Inner Thoughts',
  mode: 'deepen',
  icon: '💭',
  description: 'Add character internal monologue and introspection',
  shortcut: 'Ctrl+Shift+T',
  
  async execute(context: NarrativeContext): Promise<NarrativeActionResult> {
    const { text, documentContext, provider, options } = context;
    
    const thoughtOptions: InnerThoughtsOptions = {
      characterName: (options as any)?.characterName || documentContext?.characters?.[0]?.name,
      thoughtStyle: (options as any)?.thoughtStyle || 'reflective',
      italicize: (options as any)?.italicize ?? true,
    };
    
    const prompt = buildInnerThoughtsPrompt(text, thoughtOptions);
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: text.length + 500,
        temperature: 0.75,
      });

      return {
        success: true,
        content: response.text,
        metadata: {
          action: 'inner-thoughts',
          character: thoughtOptions.characterName,
          style: thoughtOptions.thoughtStyle,
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add inner thoughts',
      };
    }
  },
};

function buildInnerThoughtsPrompt(text: string, options: InnerThoughtsOptions): string {
  const styleDescriptions = {
    'stream-of-consciousness': 'flowing, fragmented thoughts jumping between ideas',
    'reflective': 'thoughtful, measured internal reflection',
    'anxious': 'worried, spiraling thoughts with self-doubt',
    'analytical': 'logical, observational internal processing',
  };

  return `You are a novelist skilled at writing internal monologue.
Enhance this passage by adding inner thoughts for ${options.characterName || 'the main character'}.

Use a ${options.thoughtStyle} style: ${styleDescriptions[options.thoughtStyle || 'reflective']}.
${options.italicize ? 'Format direct thoughts in italics using *asterisks*.' : ''}

Weave the thoughts naturally into the existing narrative without being heavy-handed.
The thoughts should:
- Reveal character motivation or emotion
- Add subtext to the scene
- Feel authentic to the character's voice

Original passage:
${text}

Enhanced with inner thoughts:`;
}

export default innerThoughtsAction;
