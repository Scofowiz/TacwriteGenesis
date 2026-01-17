/**
 * World-Building Action (T143)
 * 
 * Expands setting details, lore, and environmental context.
 */

import { NarrativeAction, NarrativeActionResult, NarrativeContext } from './types';

export interface WorldBuildingOptions {
  focus?: 'setting' | 'culture' | 'history' | 'technology' | 'nature' | 'society';
  depth?: 'surface' | 'integrated' | 'detailed';
}

export const worldBuildingAction: NarrativeAction = {
  id: 'world-building',
  name: 'World-Building',
  mode: 'deepen',
  icon: '🌍',
  description: 'Expand setting details, lore, and environmental context',
  shortcut: 'Ctrl+Shift+W',
  
  async execute(context: NarrativeContext): Promise<NarrativeActionResult> {
    const { text, documentContext, provider, options } = context;
    
    const worldOptions: WorldBuildingOptions = {
      focus: (options as any)?.focus || 'setting',
      depth: (options as any)?.depth || 'integrated',
    };
    
    const prompt = buildWorldBuildingPrompt(text, documentContext, worldOptions);
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: Math.ceil(text.length * 1.5),
        temperature: 0.8,
      });

      return {
        success: true,
        content: response.text,
        metadata: {
          action: 'world-building',
          focus: worldOptions.focus,
          depth: worldOptions.depth,
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add world-building',
      };
    }
  },
};

function buildWorldBuildingPrompt(
  text: string,
  documentContext?: any,
  options?: WorldBuildingOptions
): string {
  const focusGuide = {
    setting: 'physical environment, architecture, geography, weather, time of day',
    culture: 'customs, traditions, social norms, language, art, religion',
    history: 'past events, legends, how the past shapes the present',
    technology: 'tools, devices, systems, how things work in this world',
    nature: 'flora, fauna, ecosystems, natural phenomena',
    society: 'social structure, politics, economics, power dynamics',
  };

  const depthGuide = {
    surface: 'Add brief mentions and hints. Let details emerge naturally without exposition.',
    integrated: 'Weave world-building into action and dialogue. Show the world through character interaction.',
    detailed: 'Include richer descriptions and context. Can pause for world-building moments when appropriate.',
  };

  return `You are a world-builder enhancing narrative immersion.
Enrich this passage with world-building details.

Focus area: ${options?.focus || 'setting'}
Details to incorporate: ${focusGuide[options?.focus || 'setting']}

Approach: ${depthGuide[options?.depth || 'integrated']}

Guidelines:
- Details should feel organic, not info-dumped
- Use character perspective to filter world-building
- Consistency with existing details is crucial
- Small, specific details are more effective than grand descriptions
${documentContext?.genre ? `- Match the ${documentContext.genre} genre conventions` : ''}

Original passage:
${text}

Enhanced with world-building:`;
}

export default worldBuildingAction;
