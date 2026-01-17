/**
 * User-related TypeScript types for TacWrite.
 */

/** Unique identifier for users */
export type UserId = string;

/** User account status */
export enum UserStatus {
  ACTIVE = 'active',
  PENDING = 'pending',
  SUSPENDED = 'suspended',
  DELETED = 'deleted',
}

/** User role for authorization */
export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

/** Authentication provider */
export enum AuthProvider {
  EMAIL = 'email',
  GOOGLE = 'google',
  GITHUB = 'github',
  APPLE = 'apple',
}

/**
 * Core user profile.
 */
export interface User {
  id: UserId;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  status: UserStatus;
  role: UserRole;
  authProvider: AuthProvider;
  preferences: UserPreferences;
  stats: UserStats;
  createdAt: string;
  updatedAt: string;
  lastActiveAt: string;
}

/**
 * User preferences/settings.
 */
export interface UserPreferences {
  // Editor preferences
  theme: 'light' | 'dark' | 'system';
  fontSize: number; // 12-24
  fontFamily: string;
  lineHeight: number; // 1.0-2.0
  editorWidth: 'narrow' | 'medium' | 'wide' | 'full';
  
  // Auto-save preferences
  autoSaveEnabled: boolean;
  autoSaveIntervalMs: number;
  versionSnapshotIntervalMs: number;
  
  // AI preferences
  defaultAIProviderId: string | null;
  aiSuggestionsEnabled: boolean;
  aiContextLength: 'short' | 'medium' | 'long';
  
  // Notification preferences
  emailNotifications: boolean;
  syncNotifications: boolean;
  
  // Privacy preferences
  analyticsEnabled: boolean;
  crashReportsEnabled: boolean;
}

/**
 * User statistics.
 */
export interface UserStats {
  totalDocuments: number;
  totalWords: number;
  totalSessions: number;
  totalAIInteractions: number;
  averageSessionMinutes: number;
  streakDays: number;
  longestStreakDays: number;
  lastWritingDate: string | null;
}

/**
 * User session for authentication.
 */
export interface UserSession {
  userId: UserId;
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  deviceId: string;
  deviceName: string;
  createdAt: string;
  lastActiveAt: string;
}

/**
 * Public user profile (for sharing/collaboration).
 */
export interface PublicUserProfile {
  id: UserId;
  displayName: string;
  avatarUrl: string | null;
}

/**
 * User registration input.
 */
export interface RegisterUserInput {
  email: string;
  password: string;
  displayName: string;
  authProvider?: AuthProvider;
}

/**
 * User login input.
 */
export interface LoginUserInput {
  email: string;
  password: string;
  deviceId?: string;
  deviceName?: string;
}

/**
 * OAuth login input.
 */
export interface OAuthLoginInput {
  provider: AuthProvider;
  accessToken: string;
  idToken?: string;
  deviceId?: string;
  deviceName?: string;
}

/**
 * User profile update input.
 */
export interface UpdateUserInput {
  displayName?: string;
  avatarUrl?: string | null;
  preferences?: Partial<UserPreferences>;
}

/**
 * Password change input.
 */
export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

/**
 * Authentication response.
 */
export interface AuthResponse {
  user: User;
  session: UserSession;
}

/**
 * Token refresh response.
 */
export interface TokenRefreshResponse {
  accessToken: string;
  expiresAt: string;
}

/**
 * User device for session management.
 */
export interface UserDevice {
  id: string;
  userId: UserId;
  deviceName: string;
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown';
  browser: string;
  os: string;
  lastActiveAt: string;
  isCurrent: boolean;
}
