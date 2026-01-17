/**
 * Poetry Transform Action (T147)
 * 
 * Transforms text into poetic form.
 */

import { NarrativeAction, TransformResult, NarrativeContext } from './types';

export interface PoetryOptions {
  form?: 'free-verse' | 'sonnet' | 'haiku' | 'ballad' | 'villanelle';
  tone?: 'lyrical' | 'dramatic' | 'contemplative' | 'urgent';
}

export const poetryAction: NarrativeAction = {
  id: 'poetry',
  name: 'Poetry',
  mode: 'transform',
  icon: '✨',
  description: 'Transform text into poetic form',
  shortcut: 'Ctrl+Alt+Y',
  
  async execute(context: NarrativeContext): Promise<TransformResult> {
    const { text, provider, options } = context;
    
    const poetryOptions: PoetryOptions = {
      form: (options as any)?.poetryForm || 'free-verse',
      tone: (options as any)?.poetryTone || 'lyrical',
    };
    
    const formDescriptions = {
      'free-verse': 'Free verse - no fixed meter or rhyme scheme, natural flow',
      'sonnet': '14-line sonnet with ABAB CDCD EFEF GG rhyme scheme',
      'haiku': 'Series of haiku (5-7-5 syllables each) capturing moments',
      'ballad': 'Narrative ballad with quatrains, ABAB or ABCB rhyme',
      'villanelle': '19-line villanelle with repeating refrains (ABA pattern)',
    };
    
    const prompt = `Transform this prose into poetry.

Form: ${formDescriptions[poetryOptions.form || 'free-verse']}
Tone: ${poetryOptions.tone || 'lyrical'}

Guidelines:
- Distill the essence of the narrative into poetic imagery
- Use line breaks for rhythm and emphasis
- Employ metaphor, simile, and sensory language
- Preserve the emotional core of the original
- Each line should earn its place

Original prose:
${text}

Poetic transformation:`;
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: text.length + 300,
        temperature: 0.9,
      });

      return {
        success: true,
        content: response.text,
        originalStyle: 'prose',
        targetStyle: `poetry-${poetryOptions.form}`,
        preservedElements: ['emotional-core', 'imagery', 'themes'],
        metadata: {
          action: 'poetry',
          form: poetryOptions.form,
          tone: poetryOptions.tone,
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to transform to poetry',
      };
    }
  },
};

export default poetryAction;
