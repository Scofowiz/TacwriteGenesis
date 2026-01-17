/**
 * User validation schemas using Zod.
 */

import { z } from 'zod';

// Email validation
export const EmailSchema = z
  .string()
  .email('Invalid email address')
  .max(255, 'Email must be 255 characters or less')
  .transform(s => s.toLowerCase().trim());

// Password validation
export const PasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be 128 characters or less')
  .refine(
    password => /[A-Z]/.test(password),
    'Password must contain at least one uppercase letter'
  )
  .refine(
    password => /[a-z]/.test(password),
    'Password must contain at least one lowercase letter'
  )
  .refine(
    password => /[0-9]/.test(password),
    'Password must contain at least one number'
  );

// Display name validation
export const DisplayNameSchema = z
  .string()
  .min(1, 'Display name is required')
  .max(100, 'Display name must be 100 characters or less')
  .transform(s => s.trim());

// Auth provider enum
export const AuthProviderSchema = z.enum(['email', 'google', 'github', 'apple']);

// User status enum
export const UserStatusSchema = z.enum(['active', 'pending', 'suspended', 'deleted']);

// User role enum
export const UserRoleSchema = z.enum(['user', 'admin']);

// Register user input validation
export const RegisterUserInputSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  displayName: DisplayNameSchema,
  authProvider: AuthProviderSchema.optional().default('email'),
});

// Login user input validation
export const LoginUserInputSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, 'Password is required'),
  deviceId: z.string().optional(),
  deviceName: z.string().max(200).optional(),
});

// OAuth login input validation
export const OAuthLoginInputSchema = z.object({
  provider: AuthProviderSchema,
  accessToken: z.string().min(1, 'Access token is required'),
  idToken: z.string().optional(),
  deviceId: z.string().optional(),
  deviceName: z.string().max(200).optional(),
});

// Update user profile input validation
export const UpdateUserInputSchema = z.object({
  displayName: DisplayNameSchema.optional(),
  avatarUrl: z.string().url().nullable().optional(),
  preferences: z.record(z.unknown()).optional(),
});

// Change password input validation
export const ChangePasswordInputSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: PasswordSchema,
}).refine(
  data => data.currentPassword !== data.newPassword,
  { message: 'New password must be different from current password', path: ['newPassword'] }
);

// User preferences validation
export const UserPreferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional().default('system'),
  fontSize: z.number().min(12).max(24).optional().default(16),
  fontFamily: z.string().max(100).optional().default('system'),
  lineHeight: z.number().min(1.0).max(2.0).optional().default(1.5),
  editorWidth: z.enum(['narrow', 'medium', 'wide', 'full']).optional().default('medium'),
  autoSaveEnabled: z.boolean().optional().default(true),
  autoSaveIntervalMs: z.number().min(50).max(5000).optional().default(50),
  versionSnapshotIntervalMs: z.number().min(10000).max(300000).optional().default(30000),
  defaultAIProviderId: z.string().uuid().nullable().optional(),
  aiSuggestionsEnabled: z.boolean().optional().default(true),
  aiContextLength: z.enum(['short', 'medium', 'long']).optional().default('medium'),
  emailNotifications: z.boolean().optional().default(true),
  syncNotifications: z.boolean().optional().default(true),
  analyticsEnabled: z.boolean().optional().default(true),
  crashReportsEnabled: z.boolean().optional().default(true),
});

// Export types from schemas
export type RegisterUserInput = z.infer<typeof RegisterUserInputSchema>;
export type LoginUserInput = z.infer<typeof LoginUserInputSchema>;
export type OAuthLoginInput = z.infer<typeof OAuthLoginInputSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserInputSchema>;
export type ChangePasswordInput = z.infer<typeof ChangePasswordInputSchema>;
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;
