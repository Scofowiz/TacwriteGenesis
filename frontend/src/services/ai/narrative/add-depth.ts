/**
 * Add Depth Action (T140)
 * 
 * Enriches text with more detail, emotion, and nuance.
 */

import { NarrativeAction, NarrativeActionResult, NarrativeContext } from './types';

export const addDepthAction: NarrativeAction = {
  id: 'add-depth',
  name: 'Add Depth',
  mode: 'deepen',
  icon: '🔍',
  description: 'Enrich text with more detail, emotion, and nuance',
  shortcut: 'Ctrl+Shift+D',
  
  async execute(context: NarrativeContext): Promise<NarrativeActionResult> {
    const { text, provider, options } = context;
    
    const prompt = `You are a literary editor specializing in deepening prose.
Take the following text and enrich it with:
- More vivid details and specific imagery
- Deeper emotional resonance
- Subtle nuances and subtext
- Richer character interiority

Maintain the original meaning and plot, but make it more immersive and compelling.
Keep approximately the same length, or expand slightly (up to 25% longer).

Original text:
${text}

Enhanced version:`;
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: Math.ceil(text.length / 3) + 500,
        temperature: 0.7,
      });

      return {
        success: true,
        content: response.text,
        metadata: {
          action: 'add-depth',
          originalLength: text.length,
          enhancedLength: response.text.length,
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add depth',
      };
    }
  },
};

export default addDepthAction;
