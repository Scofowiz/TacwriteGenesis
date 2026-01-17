/**
 * Pacing Analysis Action (T149)
 * 
 * Analyzes story pacing and rhythm.
 */

import { NarrativeAction, AnalysisResult, NarrativeContext } from './types';

export const pacingAnalysisAction: NarrativeAction = {
  id: 'pacing-analysis',
  name: 'Pacing Analysis',
  mode: 'analyze',
  icon: '⏱️',
  description: 'Analyze story pacing and rhythm',
  shortcut: 'Ctrl+Alt+A',
  
  async execute(context: NarrativeContext): Promise<AnalysisResult> {
    const { text, provider } = context;
    
    const prompt = `Analyze the pacing and rhythm of this text.

Evaluate:
1. OVERALL PACE: Is it fast, slow, or varied? Does it serve the content?
2. SCENE RHYTHM: How do scenes flow into each other?
3. TENSION CURVE: Where are the peaks and valleys of intensity?
4. SENTENCE RHYTHM: How does sentence length affect reading experience?
5. WHITE SPACE: Are there appropriate breaks and breathing room?
6. MOMENTUM KILLERS: Passages that slow the reader unnecessarily
7. RUSHED SECTIONS: Areas that could benefit from more development

Rate the pacing from 1-10 and explain.

Provide specific suggestions for improvement.

Text to analyze:
${text}

Pacing Analysis:`;
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: 1000,
        temperature: 0.5,
      });

      const analysis = parsePacingAnalysis(response.text);

      return {
        success: true,
        content: response.text,
        analysis,
        metadata: {
          action: 'pacing-analysis',
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze pacing',
      };
    }
  },
};

function parsePacingAnalysis(text: string): AnalysisResult['analysis'] {
  const insights: string[] = [];
  const suggestions: string[] = [];
  
  // Extract score if present
  const scoreMatch = text.match(/(\d+)\s*\/\s*10|rating[:\s]+(\d+)/i);
  const score = scoreMatch ? parseInt(scoreMatch[1] || scoreMatch[2]) / 10 : undefined;
  
  const lines = text.split('\n');
  let inSuggestions = false;
  
  for (const line of lines) {
    if (line.toLowerCase().includes('suggestion') || line.toLowerCase().includes('improvement')) {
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
  
  // Calculate some basic pacing metrics from the text
  const avgSentenceLength = calculateAvgSentenceLength(text);
  
  return {
    score,
    insights: insights.slice(0, 10),
    suggestions: suggestions.slice(0, 5),
    metrics: {
      avgSentenceLength,
      paragraphCount: text.split(/\n\n+/).length,
    },
  };
}

function calculateAvgSentenceLength(text: string): number {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim());
  if (sentences.length === 0) return 0;
  const totalWords = sentences.reduce((sum, s) => sum + s.trim().split(/\s+/).length, 0);
  return Math.round(totalWords / sentences.length);
}

export default pacingAnalysisAction;
