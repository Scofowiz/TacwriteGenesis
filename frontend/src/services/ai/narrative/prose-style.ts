/**
 * Prose Style Analysis Action (T151)
 * 
 * Analyzes prose style and provides improvement suggestions.
 */

import { NarrativeAction, AnalysisResult, NarrativeContext } from './types';

export const proseStyleAction: NarrativeAction = {
  id: 'prose-style',
  name: 'Prose Style',
  mode: 'analyze',
  icon: '✍️',
  description: 'Analyze prose style and writing craft',
  shortcut: 'Ctrl+Alt+S',
  
  async execute(context: NarrativeContext): Promise<AnalysisResult> {
    const { text, provider } = context;
    
    const prompt = `Analyze the prose style and writing craft in this text.

Evaluate these elements:
1. VOICE: Is there a distinctive authorial or narrative voice?
2. DICTION: Word choice - precise? evocative? appropriate to genre?
3. SYNTAX: Sentence structure variety and effectiveness
4. IMAGERY: Quality and originality of figurative language
5. CLARITY: Is meaning clear? Any confusing passages?
6. RHYTHM: How does the prose sound when read aloud?
7. SHOW VS TELL: Balance of scene vs summary, action vs explanation
8. DIALOGUE: Natural? Distinct voices? Effective tags?

Identify:
- Strongest stylistic elements (what's working well)
- Weakest stylistic elements (what needs work)
- Patterns (overused phrases, constructions, or crutch words)
- Genre-appropriateness

Rate overall prose quality 1-10.

Text to analyze:
${text}

Prose Style Analysis:`;
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: 1200,
        temperature: 0.5,
      });

      const analysis = parseProseAnalysis(response.text, text);

      return {
        success: true,
        content: response.text,
        analysis,
        metadata: {
          action: 'prose-style',
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze prose style',
      };
    }
  },
};

function parseProseAnalysis(analysisText: string, originalText: string): AnalysisResult['analysis'] {
  const insights: string[] = [];
  const suggestions: string[] = [];
  
  // Extract score if present
  const scoreMatch = analysisText.match(/(\d+)\s*\/\s*10|rating[:\s]+(\d+)/i);
  const score = scoreMatch ? parseInt(scoreMatch[1] || scoreMatch[2]) / 10 : undefined;
  
  const lines = analysisText.split('\n');
  let inSuggestions = false;
  
  for (const line of lines) {
    if (
      line.toLowerCase().includes('suggestion') || 
      line.toLowerCase().includes('could') ||
      line.toLowerCase().includes('should') ||
      line.toLowerCase().includes('needs work')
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
  
  // Calculate prose metrics
  const metrics = calculateProseMetrics(originalText);
  
  return {
    score,
    insights: insights.slice(0, 10),
    suggestions: suggestions.slice(0, 5),
    metrics,
  };
}

function calculateProseMetrics(text: string): Record<string, number> {
  const words = text.split(/\s+/).filter(Boolean);
  const sentences = text.split(/[.!?]+/).filter(s => s.trim());
  const paragraphs = text.split(/\n\n+/).filter(p => p.trim());
  
  // Count adverbs (words ending in -ly)
  const adverbs = words.filter(w => w.toLowerCase().endsWith('ly')).length;
  
  // Count passive voice indicators
  const passiveIndicators = (text.match(/\b(was|were|been|being|is|are)\s+\w+ed\b/gi) || []).length;
  
  // Average word length
  const avgWordLength = words.reduce((sum, w) => sum + w.length, 0) / words.length;
  
  return {
    wordCount: words.length,
    sentenceCount: sentences.length,
    avgSentenceLength: Math.round(words.length / sentences.length),
    avgWordLength: Math.round(avgWordLength * 10) / 10,
    adverbDensity: Math.round((adverbs / words.length) * 1000) / 10, // per 100 words
    passiveVoiceCount: passiveIndicators,
    paragraphCount: paragraphs.length,
  };
}

export default proseStyleAction;
