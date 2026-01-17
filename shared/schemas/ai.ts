/**
 * AI validation schemas using Zod.
 */

import { z } from 'zod';

// AI provider type enum
export const AIProviderTypeSchema = z.enum([
  'openai',
  'anthropic',
  'google',
  'azure_openai',
  'ollama',
  'custom',
]);

// AI capability enum
export const AICapabilitySchema = z.enum([
  'chat',
  'completion',
  'rewrite',
  'summarize',
  'expand',
  'grammar',
  'tone',
  'translate',
  'embeddings',
]);

// AI interaction type enum
export const AIInteractionTypeSchema = z.enum([
  'chat',
  'inline_suggestion',
  'rewrite',
  'expand',
  'summarize',
  'grammar_check',
  'tone_change',
  'translation',
]);

// Suggestion status enum
export const SuggestionStatusSchema = z.enum([
  'pending',
  'accepted',
  'rejected',
  'modified',
  'expired',
]);

// AI message role enum
export const AIMessageRoleSchema = z.enum(['system', 'user', 'assistant']);

// AI provider config validation (BYoK)
export const AIProviderConfigSchema = z.object({
  apiKey: z.string().min(1, 'API key is required').optional(),
  baseUrl: z.string().url().optional(),
  model: z.string().max(100).optional(),
  organizationId: z.string().max(100).optional(),
  maxTokens: z.number().min(1).max(128000).optional().default(4096),
  temperature: z.number().min(0).max(2).optional().default(0.7),
  topP: z.number().min(0).max(1).optional(),
  frequencyPenalty: z.number().min(-2).max(2).optional(),
  presencePenalty: z.number().min(-2).max(2).optional(),
  customHeaders: z.record(z.string()).optional(),
});

// Create AI provider input validation
export const CreateAIProviderInputSchema = z.object({
  name: z.string().min(1).max(100),
  providerType: AIProviderTypeSchema,
  config: AIProviderConfigSchema,
  isDefault: z.boolean().optional().default(false),
});

// Update AI provider input validation
export const UpdateAIProviderInputSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  config: AIProviderConfigSchema.partial().optional(),
  isActive: z.boolean().optional(),
  isDefault: z.boolean().optional(),
});

// AI session context validation
export const AISessionContextSchema = z.object({
  documentTitle: z.string().max(500).optional(),
  documentExcerpt: z.string().max(10000).optional(),
  selectedText: z.string().max(10000).optional(),
  cursorPosition: z.number().min(0).optional(),
  customInstructions: z.string().max(5000).optional(),
});

// AI request options validation
export const AIRequestOptionsSchema = z.object({
  maxTokens: z.number().min(1).max(128000).optional(),
  temperature: z.number().min(0).max(2).optional(),
  stream: z.boolean().optional().default(true),
  includeExplanation: z.boolean().optional().default(false),
});

// AI generate request validation
export const AIGenerateInputSchema = z.object({
  providerId: z.string().uuid().optional(),
  sessionId: z.string().uuid().optional(),
  interactionType: AIInteractionTypeSchema,
  prompt: z.string().min(1, 'Prompt is required').max(50000),
  context: AISessionContextSchema.optional(),
  options: AIRequestOptionsSchema.optional(),
});

// AI suggestion feedback validation
export const AISuggestionFeedbackSchema = z.object({
  suggestionId: z.string().uuid(),
  status: z.enum(['accepted', 'rejected', 'modified']),
  modifiedText: z.string().optional(),
  feedback: z.string().max(1000).optional(),
});

// Export types from schemas
export type AIProviderConfig = z.infer<typeof AIProviderConfigSchema>;
export type CreateAIProviderInput = z.infer<typeof CreateAIProviderInputSchema>;
export type UpdateAIProviderInput = z.infer<typeof UpdateAIProviderInputSchema>;
export type AISessionContext = z.infer<typeof AISessionContextSchema>;
export type AIRequestOptions = z.infer<typeof AIRequestOptionsSchema>;
export type AIGenerateInput = z.infer<typeof AIGenerateInputSchema>;
export type AISuggestionFeedback = z.infer<typeof AISuggestionFeedbackSchema>;
