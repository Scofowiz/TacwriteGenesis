/**
 * Narrative Action Types
 * 
 * Type definitions for all narrative mode actions.
 */

import { AIProvider } from '../provider-interface';

export type NarrativeMode = 
  | 'continue'
  | 'branch'
  | 'deepen'
  | 'transform'
  | 'analyze';

export interface NarrativeContext {
  text: string;
  selectionStart?: number;
  selectionEnd?: number;
  documentContext?: DocumentContext;
  provider: AIProvider;
  options?: NarrativeOptions;
}

export interface DocumentContext {
  title?: string;
  genre?: string;
  tone?: string;
  characters?: Character[];
  plotPoints?: string[];
  themes?: string[];
  wordCount?: number;
  chapterNumber?: number;
}

export interface Character {
  name: string;
  role: 'protagonist' | 'antagonist' | 'supporting' | 'minor';
  traits?: string[];
  voice?: string;
}

export interface NarrativeOptions {
  maxTokens?: number;
  temperature?: number;
  stopSequences?: string[];
  wordCount?: number;
  includeDialogue?: boolean;
  style?: string;
  tone?: string;
  perspective?: 'first' | 'second' | 'third-limited' | 'third-omniscient';
}

export interface NarrativeActionResult {
  success: boolean;
  content?: string;
  error?: string;
  metadata?: {
    action: string;
    tokensUsed?: number;
    model?: string;
    [key: string]: any;
  };
}

export interface NarrativeAction {
  id: string;
  name: string;
  mode: NarrativeMode;
  icon: string;
  description: string;
  shortcut?: string;
  execute: (context: NarrativeContext) => Promise<NarrativeActionResult>;
}

export interface AnalysisResult extends NarrativeActionResult {
  analysis?: {
    score?: number;
    insights: string[];
    suggestions: string[];
    metrics?: Record<string, number>;
  };
}

export interface TransformResult extends NarrativeActionResult {
  originalStyle?: string;
  targetStyle?: string;
  preservedElements?: string[];
}

export interface BranchResult extends NarrativeActionResult {
  branches?: {
    id: string;
    summary: string;
    preview: string;
  }[];
}
