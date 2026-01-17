/**
 * Character Analysis Action (T150)
 * 
 * Analyzes character development and arcs.
 */

import { NarrativeAction, AnalysisResult, NarrativeContext } from './types';

export const characterAnalysisAction: NarrativeAction = {
  id: 'character-analysis',
  name: 'Character Analysis',
  mode: 'analyze',
  icon: '👤',
  description: 'Analyze character development and arcs',
  shortcut: 'Ctrl+Alt+C',
  
  async execute(context: NarrativeContext): Promise<AnalysisResult> {
    const { text, documentContext, provider } = context;
    
    const characterHint = documentContext?.characters?.length
      ? `\nKnown characters: ${documentContext.characters.map(c => c.name).join(', ')}`
      : '';
    
    const prompt = `Analyze the characters in this text.${characterHint}

For each significant character, evaluate:
1. CHARACTERIZATION: How are they introduced and described?
2. VOICE: Is their dialogue distinctive? Do they have verbal patterns?
3. MOTIVATION: What drives them? Is it clear and compelling?
4. ARC: How do they change (or resist change) through the narrative?
5. RELATIONSHIPS: How do they interact with other characters?
6. CONSISTENCY: Do they behave consistently with their established traits?
7. DEPTH: Are they multi-dimensional or flat?

Identify:
- Strongest character moments
- Areas where characterization is weak
- Opportunities for deeper development

Text to analyze:
${text}

Character Analysis:`;
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: 1200,
        temperature: 0.5,
      });

      const analysis = parseCharacterAnalysis(response.text);

      return {
        success: true,
        content: response.text,
        analysis,
        metadata: {
          action: 'character-analysis',
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze characters',
      };
    }
  },
};

function parseCharacterAnalysis(text: string): AnalysisResult['analysis'] {
  const insights: string[] = [];
  const suggestions: string[] = [];
  
  const lines = text.split('\n');
  let inSuggestions = false;
  
  for (const line of lines) {
    if (
      line.toLowerCase().includes('suggestion') || 
      line.toLowerCase().includes('opportunity') ||
      line.toLowerCase().includes('could be')
    ) {
      inSuggestions = true;
    }
    
    if (line.trim().startsWith('-') || line.trim().match(/^\d+\./)) {
      const content = line.replace(/^[-\d.)\s]+/, '').trim();
      if (content) {
        if (inSuggestions) {
          suggestions.push(content);
        } else {
          insights.push(content);
        }
      }
    }
  }
  
  // Count characters mentioned
  const characterMatches = text.match(/\b[A-Z][a-z]+\b(?=\s*(is|was|has|seems|appears|says))/g);
  const uniqueCharacters = new Set(characterMatches || []);
  
  return {
    insights: insights.slice(0, 12),
    suggestions: suggestions.slice(0, 5),
    metrics: {
      charactersAnalyzed: uniqueCharacters.size,
    },
  };
}

export default characterAnalysisAction;
