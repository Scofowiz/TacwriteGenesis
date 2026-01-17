/**
 * Noir Style Transform Action (T144)
 * 
 * Transforms text into noir/hardboiled style.
 */

import { NarrativeAction, TransformResult, NarrativeContext } from './types';

export const noirStyleAction: NarrativeAction = {
  id: 'noir-style',
  name: 'Noir Style',
  mode: 'transform',
  icon: '🎩',
  description: 'Transform text into noir/hardboiled style',
  shortcut: 'Ctrl+Alt+N',
  
  async execute(context: NarrativeContext): Promise<TransformResult> {
    const { text, provider } = context;
    
    const prompt = `Transform this passage into classic noir/hardboiled style.

Key noir elements to incorporate:
- First-person cynical narrator voice
- Short, punchy sentences mixed with longer observations
- Metaphors drawn from the urban environment
- Moral ambiguity and world-weariness
- Atmospheric, often rain-soaked or shadow-filled settings
- Femme fatale or dangerous character archetypes
- Sharp, witty dialogue
- Fatalistic undertones

Maintain the core narrative and characters, but reimagine them through a noir lens.

Original text:
${text}

Noir transformation:`;
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: text.length + 500,
        temperature: 0.85,
      });

      return {
        success: true,
        content: response.text,
        originalStyle: 'original',
        targetStyle: 'noir',
        preservedElements: ['plot', 'characters', 'core conflict'],
        metadata: {
          action: 'noir-style',
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to transform to noir style',
      };
    }
  },
};

export default noirStyleAction;
