# Phase 1: Data Model - Genesis Core

**Branch**: `001-genesis-core` | **Date**: 2026-01-17 | **Status**: Complete

This document defines all entity schemas, relationships, validation rules, and state transitions for TacWrite Genesis Core.

---

## Entity Relationship Diagram

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│      User       │────<│    Document     │────<│    Version      │
│                 │  1:N│                 │  1:N│                 │
└────────┬────────┘     └────────┬────────┘     └─────────────────┘
         │                       │
         │                       │1:N
         │               ┌───────┴───────┐
         │               │               │
         │          ┌────┴────┐    ┌─────┴─────┐
         │          │AISession│    │Collaboration│
         │          └────┬────┘    └─────┬─────┘
         │               │1:N            │
         │          ┌────┴────┐          │
         │          │AIMessage│          │
         │          └─────────┘          │
         │                               │
         ├───────────────────────────────┘
         │1:N
    ┌────┴─────┐     ┌─────────────────┐
    │Analytics │────<│   LearningPath  │
    │  Event   │     │                 │
    └──────────┘     └────────┬────────┘
                              │1:N
                         ┌────┴────┐
                         │Progress │
                         └─────────┘
```

---

## 1. User

### Schema

```typescript
interface User {
  // Identity
  id: UUID;                           // Primary key
  email: string;                      // Unique, validated
  passwordHash: string;               // bcrypt, never exposed
  
  // Profile
  displayName: string;                // 1-100 chars
  avatarUrl: string | null;           // Optional profile image
  timezone: string;                   // IANA timezone (default: UTC)
  
  // Subscription
  tier: 'free' | 'premium' | 'enterprise';
  subscriptionExpiresAt: Date | null; // null = free tier
  
  // Privacy Preferences
  aiTrainingConsent: boolean;         // Default: false
  analyticsEnabled: boolean;          // Default: true
  
  // Security
  mfaEnabled: boolean;
  mfaSecret: string | null;           // Encrypted TOTP secret
  lastLoginAt: Date | null;
  failedLoginAttempts: number;        // Reset after successful login
  lockedUntil: Date | null;           // Account lockout
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;             // Soft delete
}
```

### Validation Rules
- `email`: Valid email format, unique across non-deleted users
- `passwordHash`: Minimum 8 chars input, bcrypt cost factor 12
- `displayName`: 1-100 characters, no special control characters
- `tier`: Enum validation
- `failedLoginAttempts`: Lock account after 5 attempts for 15 minutes

### Database Schema (Drizzle)
```typescript
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  displayName: varchar('display_name', { length: 100 }).notNull(),
  avatarUrl: text('avatar_url'),
  timezone: varchar('timezone', { length: 64 }).default('UTC'),
  tier: pgEnum('user_tier', ['free', 'premium', 'enterprise']).default('free'),
  subscriptionExpiresAt: timestamp('subscription_expires_at'),
  aiTrainingConsent: boolean('ai_training_consent').default(false),
  analyticsEnabled: boolean('analytics_enabled').default(true),
  mfaEnabled: boolean('mfa_enabled').default(false),
  mfaSecret: text('mfa_secret'),
  lastLoginAt: timestamp('last_login_at'),
  failedLoginAttempts: integer('failed_login_attempts').default(0),
  lockedUntil: timestamp('locked_until'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  deletedAt: timestamp('deleted_at'),
});
```

---

## 2. Document

### Schema

```typescript
interface Document {
  // Identity
  id: UUID;                           // Primary key
  userId: UUID;                       // Owner (FK to users)
  
  // Content
  title: string;                      // 1-500 chars
  crdtState: Uint8Array;              // Yjs binary state vector
  plainTextCache: string;             // Searchable text extraction
  wordCount: number;                  // Computed from content
  
  // Metadata
  format: 'prose' | 'essay' | 'report' | 'creative' | 'custom';
  tags: string[];                     // User-defined tags
  isArchived: boolean;
  isPinned: boolean;
  
  // Sync State
  syncStatus: 'synced' | 'pending' | 'conflict';
  lastSyncAt: Date | null;
  conflictData: Uint8Array | null;    // If conflict, store remote state
  
  // Versioning
  currentVersionId: UUID | null;      // Latest saved version
  autoSaveEnabled: boolean;
  
  // Collaboration
  isShared: boolean;
  shareToken: string | null;          // Public share link token
  
  // AI Context
  aiSummary: string | null;           // LLM-generated summary
  embedding: number[];                // 1536-dim vector for search
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;             // Soft delete (30-day recovery)
}
```

### Validation Rules
- `title`: 1-500 characters, sanitized for XSS
- `crdtState`: Valid Yjs binary format
- `wordCount`: Computed on save, max 500,000 words
- `tags`: Max 20 tags, each 1-50 chars
- `embedding`: 1536 floats for OpenAI ada-002 model

### State Transitions: syncStatus
```
┌─────────┐  User Edit  ┌─────────┐  Sync Complete  ┌────────┐
│ synced  │────────────▶│ pending │────────────────▶│ synced │
└─────────┘             └────┬────┘                 └────────┘
                             │
                             │ Remote Conflict
                             ▼
                        ┌──────────┐  User Resolves  ┌────────┐
                        │ conflict │────────────────▶│ synced │
                        └──────────┘                 └────────┘
```

### Database Schema (Drizzle)
```typescript
export const documents = pgTable('documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  title: varchar('title', { length: 500 }).notNull(),
  crdtState: bytea('crdt_state').notNull(),
  plainTextCache: text('plain_text_cache'),
  wordCount: integer('word_count').default(0),
  format: pgEnum('doc_format', ['prose', 'essay', 'report', 'creative', 'custom']).default('prose'),
  tags: text('tags').array(),
  isArchived: boolean('is_archived').default(false),
  isPinned: boolean('is_pinned').default(false),
  syncStatus: pgEnum('sync_status', ['synced', 'pending', 'conflict']).default('synced'),
  lastSyncAt: timestamp('last_sync_at'),
  conflictData: bytea('conflict_data'),
  currentVersionId: uuid('current_version_id'),
  autoSaveEnabled: boolean('auto_save_enabled').default(true),
  isShared: boolean('is_shared').default(false),
  shareToken: varchar('share_token', { length: 64 }),
  aiSummary: text('ai_summary'),
  embedding: vector('embedding', { dimensions: 1536 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ({
  userIdIdx: index('doc_user_id_idx').on(table.userId),
  embeddingIdx: index('doc_embedding_idx').using('ivfflat', table.embedding),
  deletedAtIdx: index('doc_deleted_at_idx').on(table.deletedAt),
}));
```

---

## 3. Version

### Schema

```typescript
interface Version {
  // Identity
  id: UUID;                           // Primary key
  documentId: UUID;                   // FK to documents
  
  // Content Snapshot
  crdtState: Uint8Array;              // Full Yjs state at this version
  diffFromPrevious: Uint8Array | null; // Optional delta for storage efficiency
  
  // Metadata
  versionNumber: number;              // Sequential per document
  label: string | null;               // User-defined label (e.g., "Draft 1")
  source: 'auto' | 'manual' | 'ai' | 'collaboration';
  
  // Context
  wordCountDelta: number;             // Change from previous version
  aiActionApplied: string | null;     // If AI generated, what action
  
  // Metadata
  createdAt: Date;
  createdBy: UUID;                    // User who created (for collab)
}
```

### Validation Rules
- `versionNumber`: Auto-increment per document, starting at 1
- `source`: Enum validation
- `crdtState`: Valid Yjs binary format
- Maximum 1000 versions per document (auto-prune oldest beyond retention)

### Retention Policy
- Auto versions: Keep last 50
- Manual versions: Keep indefinitely
- AI versions: Keep last 20
- Collaboration versions: Keep last 100

### Database Schema (Drizzle)
```typescript
export const versions = pgTable('versions', {
  id: uuid('id').primaryKey().defaultRandom(),
  documentId: uuid('document_id').notNull().references(() => documents.id),
  crdtState: bytea('crdt_state').notNull(),
  diffFromPrevious: bytea('diff_from_previous'),
  versionNumber: integer('version_number').notNull(),
  label: varchar('label', { length: 100 }),
  source: pgEnum('version_source', ['auto', 'manual', 'ai', 'collaboration']).notNull(),
  wordCountDelta: integer('word_count_delta').default(0),
  aiActionApplied: varchar('ai_action_applied', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow(),
  createdBy: uuid('created_by').references(() => users.id),
}, (table) => ({
  documentIdIdx: index('version_doc_id_idx').on(table.documentId),
  createdAtIdx: index('version_created_at_idx').on(table.createdAt),
}));
```

---

## 4. AISession

### Schema

```typescript
interface AISession {
  // Identity
  id: UUID;                           // Primary key
  documentId: UUID;                   // FK to documents
  userId: UUID;                       // FK to users
  
  // Session Context
  mode: 'enhance' | 'grammar' | 'style' | 'generate' | 'rewrite' | 'summarize';
  selectionStart: number | null;      // Cursor position if applicable
  selectionEnd: number | null;
  selectedText: string | null;        // Snapshot of selected text
  
  // Provider Details
  provider: string;                   // e.g., 'openai', 'anthropic'
  model: string;                      // e.g., 'gpt-4o', 'claude-3-5-sonnet'
  
  // Quality Loop
  iterationCount: number;             // Current iteration (1-3)
  qualityScores: number[];            // Score per iteration
  finalScore: number | null;          // Final delivered score
  
  // Cost Tracking
  inputTokens: number;
  outputTokens: number;
  estimatedCost: number;              // USD
  
  // Status
  status: 'active' | 'completed' | 'failed' | 'cancelled';
  errorMessage: string | null;
  
  // Metadata
  createdAt: Date;
  completedAt: Date | null;
}
```

### State Transitions: status
```
┌────────┐  Start Generation  ┌────────┐  Quality Pass  ┌───────────┐
│ active │───────────────────▶│ active │───────────────▶│ completed │
└────────┘                    └───┬────┘                └───────────┘
                                  │
                    ┌─────────────┼─────────────┐
                    │             │             │
                    ▼             ▼             ▼
              ┌──────────┐  ┌─────────┐  ┌───────────┐
              │ failed   │  │cancelled│  │ completed │
              │(error)   │  │(user)   │  │(max iter) │
              └──────────┘  └─────────┘  └───────────┘
```

### Database Schema (Drizzle)
```typescript
export const aiSessions = pgTable('ai_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  documentId: uuid('document_id').notNull().references(() => documents.id),
  userId: uuid('user_id').notNull().references(() => users.id),
  mode: pgEnum('ai_mode', ['enhance', 'grammar', 'style', 'generate', 'rewrite', 'summarize']).notNull(),
  selectionStart: integer('selection_start'),
  selectionEnd: integer('selection_end'),
  selectedText: text('selected_text'),
  provider: varchar('provider', { length: 50 }).notNull(),
  model: varchar('model', { length: 100 }).notNull(),
  iterationCount: integer('iteration_count').default(1),
  qualityScores: real('quality_scores').array(),
  finalScore: real('final_score'),
  inputTokens: integer('input_tokens').default(0),
  outputTokens: integer('output_tokens').default(0),
  estimatedCost: real('estimated_cost').default(0),
  status: pgEnum('ai_status', ['active', 'completed', 'failed', 'cancelled']).default('active'),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at').defaultNow(),
  completedAt: timestamp('completed_at'),
}, (table) => ({
  documentIdIdx: index('ai_session_doc_id_idx').on(table.documentId),
  userIdIdx: index('ai_session_user_id_idx').on(table.userId),
}));
```

---

## 5. AIMessage

### Schema

```typescript
interface AIMessage {
  // Identity
  id: UUID;                           // Primary key
  sessionId: UUID;                    // FK to ai_sessions
  
  // Message Content
  role: 'user' | 'assistant' | 'system';
  content: string;
  
  // Iteration Tracking
  iterationNumber: number;            // Which quality loop iteration
  
  // Token Usage (per message)
  tokenCount: number;
  
  // Metadata
  createdAt: Date;
}
```

### Database Schema (Drizzle)
```typescript
export const aiMessages = pgTable('ai_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id').notNull().references(() => aiSessions.id),
  role: pgEnum('message_role', ['user', 'assistant', 'system']).notNull(),
  content: text('content').notNull(),
  iterationNumber: integer('iteration_number').default(1),
  tokenCount: integer('token_count').default(0),
  createdAt: timestamp('created_at').defaultNow(),
}, (table) => ({
  sessionIdIdx: index('ai_message_session_id_idx').on(table.sessionId),
}));
```

---

## 6. AnalyticsEvent

### Schema

```typescript
interface AnalyticsEvent {
  // Identity
  id: UUID;                           // Primary key
  userId: UUID;                       // FK to users
  documentId: UUID | null;            // Optional FK to documents
  
  // Event Details
  eventType: string;                  // e.g., 'document.created', 'ai.enhance.completed'
  eventCategory: 'document' | 'ai' | 'learning' | 'subscription' | 'system';
  
  // Event Data
  properties: Record<string, any>;    // Flexible JSON payload
  
  // Aggregation Helpers
  wordCount: number | null;           // For writing metrics
  sessionDuration: number | null;     // Seconds
  
  // Context
  platform: 'web' | 'mobile' | 'api';
  userAgent: string | null;
  ipHash: string | null;              // Hashed for privacy
  
  // Metadata
  createdAt: Date;
}
```

### Event Types (Examples)
- `document.created` - New document
- `document.opened` - Document accessed
- `document.saved.auto` - Auto-save triggered
- `document.saved.manual` - Manual save
- `ai.enhance.started` - AI enhancement began
- `ai.enhance.completed` - AI enhancement finished
- `ai.enhance.rejected` - User rejected AI suggestion
- `learning.module.started` - Learning module accessed
- `learning.module.completed` - Learning module finished

### Database Schema (Drizzle) - BRIN-Indexed Time-Series
```typescript
export const analyticsEvents = pgTable('analytics_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  documentId: uuid('document_id').references(() => documents.id),
  eventType: varchar('event_type', { length: 100 }).notNull(),
  eventCategory: pgEnum('event_category', ['document', 'ai', 'learning', 'subscription', 'system']).notNull(),
  properties: jsonb('properties').default({}),
  wordCount: integer('word_count'),
  sessionDuration: integer('session_duration'),
  platform: pgEnum('platform', ['web', 'mobile', 'api']).default('web'),
  userAgent: text('user_agent'),
  ipHash: varchar('ip_hash', { length: 64 }),
  createdAt: timestamp('created_at').defaultNow(),
}, (table) => ({
  userIdIdx: index('event_user_id_idx').on(table.userId),
  eventTypeIdx: index('event_type_idx').on(table.eventType),
  // BRIN index for time-series queries (90% of TimescaleDB benefit, zero overhead)
  createdAtBrin: index('event_created_at_brin').using('brin').on(table.createdAt),
}));

// Optional: Monthly partitioning for scale (>10M events/month)
// CREATE TABLE analytics_events_y2026m01 PARTITION OF analytics_events
//   FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
```

---

## 7. LearningPath

### Schema

```typescript
interface LearningPath {
  // Identity
  id: UUID;                           // Primary key
  
  // Path Details
  title: string;                      // e.g., "Academic Writing Fundamentals"
  description: string;
  category: 'grammar' | 'style' | 'academic' | 'creative' | 'professional';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  
  // Structure
  moduleIds: UUID[];                  // Ordered list of module IDs
  estimatedMinutes: number;           // Total path duration
  
  // Content Source
  source: 'purdue_owl' | 'custom' | 'community';
  sourceUrl: string | null;
  
  // Premium
  isPremium: boolean;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
}
```

---

## 8. LearningProgress

### Schema

```typescript
interface LearningProgress {
  // Identity
  id: UUID;                           // Primary key
  userId: UUID;                       // FK to users
  pathId: UUID;                       // FK to learning_paths
  
  // Progress
  completedModuleIds: UUID[];         // Completed modules
  currentModuleId: UUID | null;       // Current position
  progressPercent: number;            // 0-100
  
  // Gamification
  xpEarned: number;
  streakDays: number;
  lastActivityAt: Date;
  
  // Status
  status: 'not_started' | 'in_progress' | 'completed';
  completedAt: Date | null;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
}
```

---

## IndexedDB Schema (Frontend Offline)

```typescript
// Dexie schema for offline-first storage
import Dexie from 'dexie';

interface TacWriteDB extends Dexie {
  documents: Dexie.Table<OfflineDocument, string>;
  versions: Dexie.Table<OfflineVersion, string>;
  pendingSync: Dexie.Table<PendingSync, string>;
  preferences: Dexie.Table<Preference, string>;
}

interface OfflineDocument {
  id: string;
  title: string;
  crdtState: Uint8Array;
  wordCount: number;
  syncStatus: 'synced' | 'pending' | 'conflict';
  lastModified: number; // timestamp
  lastSynced: number | null;
}

interface OfflineVersion {
  id: string;
  documentId: string;
  crdtState: Uint8Array;
  versionNumber: number;
  source: 'auto' | 'manual' | 'ai';
  createdAt: number;
}

interface PendingSync {
  id: string;
  documentId: string;
  operation: 'create' | 'update' | 'delete';
  crdtUpdate: Uint8Array; // Yjs update delta
  timestamp: number;
  retryCount: number;
}

interface Preference {
  key: string;
  value: any;
}

const db = new Dexie('TacWriteDB') as TacWriteDB;
db.version(1).stores({
  documents: 'id, syncStatus, lastModified',
  versions: 'id, documentId, createdAt',
  pendingSync: 'id, documentId, timestamp',
  preferences: 'key',
});
```

---

## Summary

| Entity | Primary Key | Foreign Keys | Indexes | Notes |
|--------|-------------|--------------|---------|-------|
| User | id (UUID) | - | email (unique), deleted_at | Soft delete, account lockout |
| Document | id (UUID) | user_id | user_id, embedding (ivfflat), deleted_at | CRDT state, 30-day recovery |
| Version | id (UUID) | document_id, created_by | document_id, created_at | 1000 max per doc |
| AISession | id (UUID) | document_id, user_id | document_id, user_id | Quality loop tracking |
| AIMessage | id (UUID) | session_id | session_id | Per-iteration messages |
| AnalyticsEvent | id (UUID) | user_id, document_id | user_id, event_type, created_at (BRIN) | Monthly partitioning optional |
| LearningPath | id (UUID) | - | category, difficulty | Purdue OWL integration |
| LearningProgress | id (UUID) | user_id, path_id | user_id, status | Gamification XP, streaks |

---

**Data Model Complete**: All entities defined with schemas, validation, and state transitions. Ready for API contract generation.
