/**
 * Stage Play Transform Action (T145)
 * 
 * Transforms text into stage play format.
 */

import { NarrativeAction, TransformResult, NarrativeContext } from './types';

export const stagePlayAction: NarrativeAction = {
  id: 'stage-play',
  name: 'Stage Play',
  mode: 'transform',
  icon: '🎭',
  description: 'Transform text into stage play format',
  shortcut: 'Ctrl+Alt+P',
  
  async execute(context: NarrativeContext): Promise<TransformResult> {
    const { text, provider } = context;
    
    const prompt = `Transform this narrative passage into stage play format.

Stage play format requirements:
- Character names in CAPS before their dialogue
- Stage directions in (parentheses) or [brackets]
- Scene/setting descriptions at the start
- Dialogue-driven storytelling
- Subtext conveyed through action and pauses
- No internal monologue (must be externalized or shown)

Example format:
SETTING: A dimly lit office. Rain patters against the window.

JOHN
(pacing nervously)
I didn't think you'd actually come.

MARY
(closing the door behind her)
You left me no choice.

Transform the content while preserving the dramatic intent:

Original text:
${text}

Stage play version:`;
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: text.length + 500,
        temperature: 0.7,
      });

      return {
        success: true,
        content: response.text,
        originalStyle: 'prose',
        targetStyle: 'stage-play',
        preservedElements: ['dialogue', 'conflict', 'characters'],
        metadata: {
          action: 'stage-play',
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to transform to stage play',
      };
    }
  },
};

export default stagePlayAction;
