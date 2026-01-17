/**
 * Theme Analysis Action (T148)
 * 
 * Analyzes themes and motifs in the text.
 */

import { NarrativeAction, AnalysisResult, NarrativeContext } from './types';

export const themeAnalysisAction: NarrativeAction = {
  id: 'theme-analysis',
  name: 'Theme Analysis',
  mode: 'analyze',
  icon: '🎯',
  description: 'Analyze themes and motifs in the text',
  shortcut: 'Ctrl+Alt+T',
  
  async execute(context: NarrativeContext): Promise<AnalysisResult> {
    const { text, provider } = context;
    
    const prompt = `Analyze the themes and motifs in this text.

Provide:
1. MAJOR THEMES (2-3): The central ideas explored
2. MINOR THEMES (2-3): Secondary themes that support the main ones
3. RECURRING MOTIFS: Symbols, images, or patterns that repeat
4. THEMATIC DEVELOPMENT: How themes evolve through the text
5. THEMATIC TENSIONS: Opposing ideas in dialogue with each other
6. SUGGESTIONS: How themes could be strengthened or clarified

Be specific - cite passages or elements that demonstrate each theme.

Text to analyze:
${text}

Theme Analysis:`;
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: 1000,
        temperature: 0.5,
      });

      const analysis = parseThemeAnalysis(response.text);

      return {
        success: true,
        content: response.text,
        analysis,
        metadata: {
          action: 'theme-analysis',
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze themes',
      };
    }
  },
};

function parseThemeAnalysis(text: string): AnalysisResult['analysis'] {
  // Extract themes and suggestions from the response
  const insights: string[] = [];
  const suggestions: string[] = [];
  
  const lines = text.split('\n');
  let inSuggestions = false;
  
  for (const line of lines) {
    if (line.toLowerCase().includes('suggestion')) {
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
  
  return {
    insights: insights.slice(0, 10),
    suggestions: suggestions.slice(0, 5),
    metrics: {
      themeCount: insights.length,
    },
  };
}

export default themeAnalysisAction;
