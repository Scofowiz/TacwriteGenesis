/**
 * Explore Path Action (T138)
 * 
 * Generates alternative story directions (branching).
 * Creates multiple potential paths for the narrative.
 */

import { NarrativeAction, BranchResult, NarrativeContext } from './types';

export interface ExplorePathOptions {
  branchCount?: number; // Default 3
  branchLength?: number; // Preview word count
  divergencePoint?: 'immediate' | 'next-scene' | 'chapter-end';
}

export const explorePathAction: NarrativeAction = {
  id: 'explore-path',
  name: 'Explore Path',
  mode: 'branch',
  icon: '🔀',
  description: 'Generate alternative story directions',
  shortcut: 'Ctrl+Shift+P',
  
  async execute(context: NarrativeContext): Promise<BranchResult> {
    const { text, documentContext, provider, options } = context;
    
    const pathOptions: ExplorePathOptions = {
      branchCount: (options as any)?.branchCount || 3,
      branchLength: (options as any)?.branchLength || 150,
      divergencePoint: (options as any)?.divergencePoint || 'immediate',
    };
    
    const prompt = buildExplorePathPrompt(text, documentContext, pathOptions);
    
    try {
      const response = await provider.generate({
        prompt,
        maxTokens: pathOptions.branchCount! * pathOptions.branchLength! * 2,
        temperature: 0.9, // Higher temperature for variety
      });

      const branches = parseBranches(response.text, pathOptions.branchCount!);

      return {
        success: true,
        content: response.text,
        branches,
        metadata: {
          action: 'explore-path',
          branchCount: branches.length,
          tokensUsed: response.tokensUsed,
          model: response.model,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to explore paths',
      };
    }
  },
};

function buildExplorePathPrompt(
  text: string,
  documentContext?: any,
  options?: ExplorePathOptions
): string {
  const parts: string[] = [];
  
  parts.push(`Generate ${options?.branchCount || 3} distinct alternative directions for this story.`);
  parts.push('Each path should be meaningfully different, not just variations of the same idea.');
  parts.push('Consider: character choices, external events, revelations, or tonal shifts.');
  
  if (options?.divergencePoint === 'next-scene') {
    parts.push('Each path should diverge at the start of the next scene.');
  } else if (options?.divergencePoint === 'chapter-end') {
    parts.push('Each path should diverge at a natural chapter ending point.');
  } else {
    parts.push('Each path should diverge immediately from where the text ends.');
  }
  
  parts.push(`\nFor each path, provide:
1. A brief one-sentence summary
2. A ${options?.branchLength || 150}-word preview of how it would continue

Format each path as:
PATH 1: [summary]
[preview text]

PATH 2: [summary]
[preview text]

(and so on)`);
  
  if (documentContext?.characters?.length) {
    parts.push(`\nCharacters to consider: ${documentContext.characters.map((c: any) => c.name).join(', ')}`);
  }
  
  if (documentContext?.plotPoints?.length) {
    parts.push(`Unresolved plot threads: ${documentContext.plotPoints.join(', ')}`);
  }
  
  const contextLength = Math.min(text.length, 3000);
  parts.push('\n---\n');
  parts.push('Story so far:');
  parts.push(text.slice(-contextLength));
  parts.push('\n---\n');
  parts.push('Generate alternative paths:');
  
  return parts.join('\n');
}

function parseBranches(text: string, expectedCount: number): { id: string; summary: string; preview: string }[] {
  const branches: { id: string; summary: string; preview: string }[] = [];
  
  // Try to parse PATH X: format
  const pathRegex = /PATH\s*(\d+):\s*([^\n]+)\n([\s\S]*?)(?=PATH\s*\d+:|$)/gi;
  let match;
  
  while ((match = pathRegex.exec(text)) !== null) {
    branches.push({
      id: `path-${match[1]}`,
      summary: match[2].trim(),
      preview: match[3].trim(),
    });
  }
  
  // If parsing failed, split by numbered patterns
  if (branches.length === 0) {
    const sections = text.split(/\n(?=\d+\.|\n\d+\))/);
    sections.forEach((section, index) => {
      if (section.trim()) {
        const lines = section.trim().split('\n');
        branches.push({
          id: `path-${index + 1}`,
          summary: lines[0].replace(/^\d+[\.\)]\s*/, '').trim(),
          preview: lines.slice(1).join('\n').trim(),
        });
      }
    });
  }
  
  return branches.slice(0, expectedCount);
}

export default explorePathAction;
