/**
 * Sensory Details Action (T142)
 * 
 * Enriches text with vivid sensory descriptions.
 */

import { NarrativeAction, NarrativeActionResult, NarrativeContext } from './types';

export interface SensoryOptions {
  senses?: ('sight' | 'sound' | 'smell' | 'taste' | 'touch')[];
  intensity?: 'subtle' | 'moderate' | 'vivid';
}

export const sensoryDetailsAction: NarrativeAction = {
  id: 'sensory-details',
  name: 'Sensory Details',
  mode: 'deepen',
  icon: '👁️',
  description: 'Enrich text with vivid sensory descriptions',
  shortcut: 'Ctrl+Shift+S',
  
  async execute(context: NarrativeContext): Promise<NarrativeActionResult> {
    const { text, provider, options } = context;
    
    const sensoryOptions: SensoryOptions = {
      senses: (options as any)?.senses || ['sight', 'sound', 'smell', 'touch'],
      intensity: (options as any)?.intensity || 'moderate',
    };
    
    const prompt = buildSensoryPrompt(text, sensoryOptions);
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: Math.ceil(text.length * 1.5),
        temperature: 0.75,
      });

      return {
        success: true,
        content: response.text,
        metadata: {
          action: 'sensory-details',
          senses: sensoryOptions.senses,
          intensity: sensoryOptions.intensity,
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add sensory details',
      };
    }
  },
};

function buildSensoryPrompt(text: string, options: SensoryOptions): string {
  const senseGuide = {
    sight: 'colors, shapes, light, shadow, movement, facial expressions',
    sound: 'ambient noise, voices, music, silence, rhythm, volume',
    smell: 'scents, aromas, odors, freshness, staleness',
    taste: 'flavors, textures in mouth, aftertastes, hunger/thirst sensations',
    touch: 'textures, temperature, pressure, pain, comfort, proprioception',
  };

  const intensityGuide = {
    subtle: 'Weave in sensory details delicately, almost as background texture.',
    moderate: 'Balance narrative with sensory immersion. Not overpowering but present.',
    vivid: 'Make the sensory experience prominent and memorable. The reader should feel present.',
  };

  const selectedSenses = (options.senses || ['sight', 'sound'])
    .map(s => `- ${s.charAt(0).toUpperCase() + s.slice(1)}: ${senseGuide[s]}`)
    .join('\n');

  return `You are a writer known for immersive, sensory prose.
Enhance this passage with sensory details.

Focus on these senses:
${selectedSenses}

Intensity: ${intensityGuide[options.intensity || 'moderate']}

Guidelines:
- Use specific, concrete details rather than generic descriptions
- Show, don't tell - let the sensory details convey mood
- Vary sentence structure to create rhythm
- Don't overload every sentence - choose impactful moments

Original passage:
${text}

Enhanced with sensory details:`;
}

export default sensoryDetailsAction;
