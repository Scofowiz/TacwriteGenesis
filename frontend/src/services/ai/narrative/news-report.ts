/**
 * News Report Transform Action (T146)
 * 
 * Transforms text into news article format.
 */

import { NarrativeAction, TransformResult, NarrativeContext } from './types';

export const newsReportAction: NarrativeAction = {
  id: 'news-report',
  name: 'News Report',
  mode: 'transform',
  icon: '📰',
  description: 'Transform text into news article format',
  shortcut: 'Ctrl+Alt+R',
  
  async execute(context: NarrativeContext): Promise<TransformResult> {
    const { text, provider } = context;
    
    const prompt = `Transform this narrative into a news article/report format.

News article format requirements:
- Headline (attention-grabbing, factual)
- Byline (reporter name, publication)
- Inverted pyramid structure (most important info first)
- Who, What, When, Where, Why, How
- Objective, third-person perspective
- Quotes from "witnesses" or "sources"
- Attribution for claims
- Present events as having happened

The events described become "news" - treat fictional events as real occurrences.

Original narrative:
${text}

News article version:`;
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: text.length + 500,
        temperature: 0.7,
      });

      return {
        success: true,
        content: response.text,
        originalStyle: 'narrative',
        targetStyle: 'news-report',
        preservedElements: ['events', 'characters-as-subjects', 'locations'],
        metadata: {
          action: 'news-report',
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to transform to news report',
      };
    }
  },
};

export default newsReportAction;
