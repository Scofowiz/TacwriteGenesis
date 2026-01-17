/**
 * AI Action Types
 * 
 * Shared types for all AI actions.
 */

import type { AIProvider } from '../provider-interface';

export interface AIActionRequest {
  text: string;
  context?: string;
  provider?: AIProvider;
  stream?: boolean;
  documentId?: string;
  selectionRange?: {
    from: number;
    to: number;
  };
}

export interface AIActionResult {
  success: boolean;
  content?: string;
  error?: string;
  
  // For streaming
  streaming?: boolean;
  action?: string;
  systemPrompt?: string;
  userPrompt?: string;
  options?: {
    temperature?: number;
    maxTokens?: number;
    topP?: number;
    stopSequences?: string[];
  };

  // Metadata
  tokensUsed?: number;
  latencyMs?: number;
  qualityScore?: number;
}

export interface ActionConfig {
  id: string;
  name: string;
  description: string;
  icon: string;
  shortcut?: string;
  category: 'enhance' | 'continue' | 'transform' | 'analyze';
}

export const ACTION_CONFIGS: Record<string, ActionConfig> = {
  enhance: {
    id: 'enhance',
    name: 'Enhance',
    description: 'Improve overall writing quality',
    icon: '✨',
    shortcut: 'Cmd+E',
    category: 'enhance',
  },
  continue: {
    id: 'continue',
    name: 'Continue',
    description: 'Continue the text naturally',
    icon: '→',
    shortcut: 'Cmd+→',
    category: 'continue',
  },
  clarity: {
    id: 'clarity',
    name: 'Clarify',
    description: 'Make text clearer and easier to understand',
    icon: '💡',
    category: 'enhance',
  },
  confidence: {
    id: 'confidence',
    name: 'Add Confidence',
    description: 'Remove hedging language',
    icon: '💪',
    category: 'enhance',
  },
  dialogue: {
    id: 'dialogue',
    name: 'Improve Dialogue',
    description: 'Make dialogue more natural',
    icon: '💬',
    category: 'enhance',
  },
};
