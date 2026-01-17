/**
 * Document validation schemas using Zod.
 */

import { z } from 'zod';

// Document status enum schema
export const DocumentStatusSchema = z.enum(['draft', 'active', 'archived', 'deleted']);

// Document visibility enum schema
export const DocumentVisibilitySchema = z.enum(['private', 'shared', 'public']);

// Document type enum schema
export const DocumentTypeSchema = z.enum(['document', 'template', 'note']);

// Document title validation
export const DocumentTitleSchema = z
  .string()
  .min(1, 'Title is required')
  .max(500, 'Title must be 500 characters or less')
  .transform(s => s.trim());

// Tags validation
export const TagsSchema = z
  .array(z.string().min(1).max(100))
  .max(50, 'Maximum 50 tags allowed')
  .default([]);

// Project ID validation
export const ProjectIdSchema = z.string().max(100).nullable().optional();

// Create document input validation
export const CreateDocumentInputSchema = z.object({
  title: DocumentTitleSchema,
  type: DocumentTypeSchema.optional().default('document'),
  projectId: ProjectIdSchema,
  templateId: z.string().uuid().nullable().optional(),
  initialContent: z.record(z.unknown()).optional(),
});

// Update document input validation
export const UpdateDocumentInputSchema = z.object({
  title: DocumentTitleSchema.optional(),
  status: DocumentStatusSchema.optional(),
  visibility: DocumentVisibilitySchema.optional(),
  projectId: ProjectIdSchema,
  tags: TagsSchema.optional(),
});

// Update document content input validation
export const UpdateDocumentContentInputSchema = z.object({
  contentJson: z.record(z.unknown()),
  contentHtml: z.string().optional(),
  crdtState: z.string().optional(), // Base64 encoded
  createVersion: z.boolean().optional().default(false),
  versionDescription: z.string().max(500).optional(),
});

// Document list params validation
export const DocumentListParamsSchema = z.object({
  status: DocumentStatusSchema.optional(),
  type: DocumentTypeSchema.optional(),
  projectId: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
  search: z.string().max(200).optional(),
  sortBy: z.enum(['title', 'createdAt', 'updatedAt', 'wordCount']).optional().default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  limit: z.number().min(1).max(100).optional().default(20),
  offset: z.number().min(0).optional().default(0),
});

// Export types from schemas
export type CreateDocumentInput = z.infer<typeof CreateDocumentInputSchema>;
export type UpdateDocumentInput = z.infer<typeof UpdateDocumentInputSchema>;
export type UpdateDocumentContentInput = z.infer<typeof UpdateDocumentContentInputSchema>;
export type DocumentListParams = z.infer<typeof DocumentListParamsSchema>;
