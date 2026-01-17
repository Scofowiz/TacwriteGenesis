# Tasks: Genesis Core - TacWrite Foundation

**Input**: Design documents from `/specs/001-genesis-core/`  
**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, contracts/ ✓, quickstart.md ✓

---

## Phase 1: Setup (Project Initialization)

**Purpose**: Initialize monorepo structure with frontend and backend

- [X] T001 Create monorepo structure: `frontend/`, `backend/`, `shared/`, `specs/`
- [X] T002 Initialize frontend with Vite + React + TypeScript in `frontend/`
- [X] T003 [P] Initialize backend with FastAPI + Python 3.11 in `backend/`
- [X] T004 [P] Create shared types directory structure in `shared/types/`
- [X] T005 [P] Configure ESLint + Prettier for frontend in `frontend/.eslintrc.js`
- [X] T006 [P] Configure Ruff for backend linting in `backend/pyproject.toml`
- [X] T007 [P] Create docker-compose.yml with PostgreSQL and Redis at repo root
- [X] T008 Setup environment configuration: `frontend/.env.local`, `backend/.env`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Database & ORM

- [X] T009 Create Drizzle ORM configuration in `backend/src/db/config.py`
- [X] T010 Create User model in `backend/src/models/user.py`
- [X] T011 [P] Create Document model in `backend/src/models/document.py`
- [X] T012 [P] Create Version model in `backend/src/models/version.py`
- [X] T013 [P] Create AISession model in `backend/src/models/ai_session.py`
- [X] T014 [P] Create AIMessage model in `backend/src/models/ai_message.py`
- [X] T015 [P] Create AnalyticsEvent model in `backend/src/models/analytics_event.py`
- [X] T016 Run initial migrations: `alembic upgrade head`

### Backend Core

- [X] T017 Create FastAPI app with CORS in `backend/src/main.py`
- [X] T018 [P] Implement JWT authentication middleware in `backend/src/middleware/auth.py`
- [X] T019 [P] Implement rate limiting middleware in `backend/src/middleware/rate_limit.py`
- [X] T020 [P] Create error handling utilities in `backend/src/lib/errors.py`
- [X] T021 [P] Create encryption utilities (bcrypt, AES) in `backend/src/lib/encryption.py`
- [X] T022 Setup Strawberry GraphQL schema in `backend/src/api/graphql/schema.py`
- [X] T023 Create REST router structure in `backend/src/api/rest/router.py`

### Frontend Core

- [X] T024 Create Zustand stores structure in `frontend/src/stores/`
- [X] T025 [P] Create React Query provider in `frontend/src/providers/query.tsx`
- [X] T026 [P] Create auth store in `frontend/src/stores/auth.ts`
- [X] T027 [P] Create document store in `frontend/src/stores/document.ts`
- [X] T028 [P] Create editor store in `frontend/src/stores/editor.ts`
- [X] T029 [P] Create sync store in `frontend/src/stores/sync.ts`
- [X] T030 Create GraphQL client configuration in `frontend/src/lib/graphql.ts`
- [X] T031 Create base API client in `frontend/src/lib/api.ts`
- [X] T032 Create types from GraphQL schema in `frontend/src/types/generated.ts`

### Shared Infrastructure

- [X] T033 [P] Create shared TypeScript types in `shared/types/document.ts`
- [X] T034 [P] Create shared TypeScript types in `shared/types/ai.ts`
- [X] T035 [P] Create shared TypeScript types in `shared/types/user.ts`
- [X] T036 [P] Create shared validation schemas in `shared/schemas/`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Absolute Data Safety (Priority: P1) 🎯 MVP

**Goal**: Triple-layer persistence with zero data loss guarantee

**Independent Test**: Write 5000 words, force-kill browser, reopen—all words present with complete version history

### IndexedDB & Offline Storage

- [X] T037 [P] [US1] Create Dexie database schema in `frontend/src/services/persistence/db.ts`
- [X] T038 [P] [US1] Implement document storage operations in `frontend/src/services/persistence/documents.ts`
- [X] T039 [P] [US1] Implement version storage operations in `frontend/src/services/persistence/versions.ts`
- [X] T040 [P] [US1] Implement pending sync queue in `frontend/src/services/persistence/sync-queue.ts`

### Auto-Save System

- [X] T041 [US1] Implement useAutoSave hook with 50ms debounce in `frontend/src/hooks/useAutoSave.ts`
- [X] T042 [US1] Create auto-save trigger on every keystroke in `frontend/src/components/editor/AutoSaveProvider.tsx`
- [X] T043 [US1] Implement version snapshot every 30 seconds in `frontend/src/hooks/useVersionSnapshot.ts`

### CRDT Sync Engine

- [X] T044 [US1] Initialize Yjs document provider in `frontend/src/services/sync/yjs-provider.ts`
- [X] T045 [US1] Implement y-indexeddb persistence in `frontend/src/services/sync/yjs-provider.ts`
- [X] T046 [US1] Create WebSocket sync client in `frontend/src/services/sync/websocket-client.ts`
- [X] T047 [US1] Create WebSocket sync server in `backend/src/api/websocket/sync.py`

### Service Worker & Offline

- [X] T048 [US1] Create Service Worker for offline in `public/sw.ts`
- [X] T049 [US1] Implement offline detection hook in `frontend/src/hooks/useOffline.ts`
- [X] T050 [US1] Create offline sync queue processor in `frontend/src/services/sync/sync-manager.ts`

### Backend Sync API

- [X] T051 [US1] Implement sync push endpoint in `backend/src/api/websocket/sync.py`
- [X] T052 [US1] Implement sync pull endpoint in `backend/src/services/sync_service.py`
- [X] T053 [US1] Implement conflict resolution in `backend/src/services/sync_service.py`

### Version History & Recovery

- [X] T054 [US1] Implement version timeline GraphQL resolver in `backend/src/services/document_service.py`
- [X] T055 [US1] Implement version restore mutation in `backend/src/services/document_service.py`
- [X] T056 [US1] Create version timeline UI in `frontend/src/components/editor/VersionHistoryPanel.tsx`
- [X] T057 [US1] Implement one-click restore in `frontend/src/components/editor/VersionHistoryPanel.tsx`
- [X] T058 [US1] Implement 30-day soft delete in `backend/src/services/documents/delete.py`
- [X] T059 [US1] Create document recovery UI in `frontend/src/components/sidebar/TrashBin.tsx`

### Crash Recovery

- [X] T060 [US1] Implement session recovery on app load in `frontend/src/components/editor/CrashRecoveryModal.tsx`
- [X] T061 [US1] Create recovery notification UI in `frontend/src/components/editor/CrashRecoveryModal.tsx`

**Checkpoint**: User Story 1 complete - Zero data loss guarantee functional

---

## Phase 4: User Story 2 - Core Writing Experience (Priority: P1) 🎯 MVP

**Goal**: Rich text editor with document management

**Independent Test**: Create 10 documents, write 1000 words each, organize by project, verify all persist with stats

### TipTap Editor Setup

- [X] T062 [US2] Install and configure TipTap in `frontend/src/components/editor/Editor.tsx`
- [X] T063 [P] [US2] Create editor toolbar component in `frontend/src/components/editor/Toolbar.tsx`
- [X] T064 [P] [US2] Create editor extensions config in `frontend/src/components/editor/extensions.ts`
- [X] T065 [US2] Integrate Yjs collaboration extension in `frontend/src/components/editor/collaboration.ts`

### Rich Text Features

- [X] T066 [P] [US2] Implement text formatting (bold, italic, underline) in extensions
- [X] T067 [P] [US2] Implement headings and lists in extensions
- [X] T068 [P] [US2] Implement undo/redo with Cmd+Z/Y in `frontend/src/components/editor/UndoRedo.tsx`
- [X] T069 [US2] Implement auto-scroll on undo in `frontend/src/components/editor/AutoScroll.tsx`

### Document Management

- [X] T070 [US2] Create document sidebar component in `frontend/src/components/sidebar/DocumentList.tsx`
- [X] T071 [US2] Create document card with stats in `frontend/src/components/sidebar/DocumentCard.tsx`
- [X] T072 [US2] Implement new document creation in `frontend/src/services/documents/create.ts`
- [X] T073 [US2] Implement document duplication in `frontend/src/services/documents/duplicate.ts`
- [X] T074 [US2] Implement inline title editing in `frontend/src/components/editor/TitleEditor.tsx`

### Document Stats

- [X] T075 [P] [US2] Create real-time word count hook in `frontend/src/hooks/useWordCount.ts`
- [X] T076 [P] [US2] Create sentence/paragraph count in `frontend/src/hooks/useDocStats.ts`
- [X] T077 [US2] Implement readability score (Flesch-Kincaid) in `frontend/src/lib/readability.ts`
- [X] T078 [US2] Create stats panel component in `frontend/src/components/editor/StatsPanel.tsx`
- [X] T079 [US2] Implement word repetition detection in `frontend/src/lib/repetition.ts`
- [X] T080 [US2] Add synonym suggestions to repetition in `frontend/src/lib/synonyms.ts`

### Save Status Indicators

- [X] T081 [US2] Create save status hook in `frontend/src/hooks/useSaveStatus.ts`
- [X] T082 [US2] Create save status indicator in `frontend/src/components/editor/SaveStatus.tsx`

### Export & Data Integrity

- [X] T082a [US2] Create export format selector UI in `frontend/src/components/editor/ExportDialog.tsx` (FR-009)
- [X] T082b [US1] Implement data integrity checker in `backend/src/services/documents/integrity.py` (FR-014)
- [X] T082c [US2] Create session velocity tracker in `frontend/src/hooks/useSessionVelocity.ts` (FR-026)
- [X] T082d [US1] Implement localStorage fallback in `frontend/src/services/persistence/localStorage-fallback.ts` (FR-099)

### Document Search

- [X] T083 [US2] Implement document search GraphQL query in `backend/src/api/graphql/resolvers/document.py`
- [X] T084 [US2] Create search input component in `frontend/src/components/sidebar/SearchInput.tsx`
- [X] T085 [US2] Implement client-side search in `frontend/src/hooks/useDocumentSearch.ts`

### Document Organization

- [X] T086 [US2] Create tag input component in `frontend/src/components/editor/TagInput.tsx`
- [X] T087 [US2] Implement tag filtering in `frontend/src/components/sidebar/TagFilter.tsx`
- [X] T088 [US2] Create document CRUD GraphQL resolvers in `backend/src/api/graphql/resolvers/document.py`

**Checkpoint**: User Story 2 complete - Full editing experience functional

---

## Phase 5: User Story 3 - AI-Enhanced Writing (Priority: P1) 🎯 MVP

**Goal**: Quality-iterated AI enhancements with BYoK provider support

**Independent Test**: Enhance 10 text samples, verify average quality improvement > 0.15 with < 500ms streaming start

### BYoK Provider System

- [X] T089 [US3] Create provider interface in `frontend/src/services/ai/provider-interface.ts`
- [X] T090 [P] [US3] Implement OpenAI-compatible provider in `frontend/src/services/ai/providers/openai.ts`
- [X] T091 [P] [US3] Implement Anthropic provider in `frontend/src/services/ai/providers/anthropic.ts`
- [X] T092 [P] [US3] Implement local model provider (Ollama) in `frontend/src/services/ai/providers/local.ts`
- [X] T093 [US3] Create provider manager with fallback in `frontend/src/services/ai/provider-manager.ts`
- [X] T094 [US3] Create provider configuration UI in `frontend/src/components/settings/ProviderConfig.tsx`
- [X] T095 [US3] Implement encrypted key storage in `frontend/src/services/ai/key-vault.ts`

### Backend AI Service

- [X] T096 [US3] Create AI service base in `backend/src/services/ai/base.py`
- [X] T097 [US3] Implement quality scoring service in `backend/src/services/ai/quality.py`
- [X] T098 [US3] Implement quality iteration loop (Generate→Evaluate→Iterate→Deliver) in `backend/src/services/ai/iteration.py`
- [X] T099 [US3] Create AI session tracking in `backend/src/services/ai/session.py`

### SSE Streaming

- [X] T100 [US3] Implement SSE streaming endpoint in `backend/src/api/rest/ai_stream.py`
- [X] T101 [US3] Create streaming client hook in `frontend/src/hooks/useAIStream.ts`
- [X] T102 [US3] Implement streaming response renderer in `frontend/src/components/ai-panel/StreamingResponse.tsx`

### Enhancement Actions

- [X] T103 [P] [US3] Implement "Enhance" action in `frontend/src/services/ai/actions/enhance.ts`
- [X] T104 [P] [US3] Implement "Continue" action in `frontend/src/services/ai/actions/continue.ts`
- [X] T105 [P] [US3] Implement "Clarity" action in `frontend/src/services/ai/actions/clarity.ts`
- [X] T106 [P] [US3] Implement "Confidence" action in `frontend/src/services/ai/actions/confidence.ts`
- [X] T107 [P] [US3] Implement "Dialogue" action in `frontend/src/services/ai/actions/dialogue.ts`

### Quality Metrics Display

- [X] T108 [US3] Create quality metrics component in `frontend/src/components/ai-panel/QualityMetrics.tsx`
- [X] T109 [US3] Implement quality comparison view in `frontend/src/components/ai-panel/QualityComparison.tsx`

### Feedback System

- [X] T110 [US3] Create feedback buttons (Good/OK/Poor/Decline) in `frontend/src/components/ai-panel/FeedbackButtons.tsx`
- [X] T111 [US3] Implement feedback tracking GraphQL mutation in `backend/src/api/graphql/resolvers/ai.py`
- [X] T112 [US3] Store feedback in AISession in `backend/src/services/ai/feedback.py`

### Provider Failover

- [X] T113 [US3] Implement auto-failover logic in `frontend/src/services/ai/failover.ts`
- [X] T114 [US3] Create failover notification in `frontend/src/components/notifications/FailoverBanner.tsx`

**Checkpoint**: User Story 3 complete - AI enhancement with quality iteration functional ✅

---

## Phase 6: User Story 4 - Floating AI Panel (Priority: P1) 🎯 MVP

**Goal**: Draggable, resizable AI panel with multiple modes

**Independent Test**: Use panel in all 4 modes, execute 5 quick actions, verify drag/resize/touch works

### Panel Structure

- [X] T115 [US4] Create floating panel container in `frontend/src/components/ai-panel/FloatingAIPanel.tsx`
- [X] T116 [US4] Implement drag functionality in `frontend/src/components/ai-panel/FloatingAIPanel.tsx`
- [X] T117 [US4] Implement resize functionality in `frontend/src/components/ai-panel/FloatingAIPanel.tsx`
- [X] T118 [US4] Persist panel position to localStorage in `frontend/src/hooks/usePanelPosition.ts`

### Panel Modes

- [X] T119 [P] [US4] Implement Normal mode view in `frontend/src/components/ai-panel/PanelModes.tsx`
- [X] T120 [P] [US4] Implement Expanded mode view in `frontend/src/components/ai-panel/PanelModes.tsx`
- [X] T121 [P] [US4] Implement Lens mode view in `frontend/src/components/ai-panel/PanelModes.tsx`
- [X] T122 [P] [US4] Implement Minimized mode view in `frontend/src/components/ai-panel/PanelModes.tsx`
- [X] T123 [US4] Create mode switcher in `frontend/src/components/ai-panel/ModeSwitcher.tsx`

### Quick Actions Tab

- [X] T124 [US4] Create Quick Actions tab layout in `frontend/src/components/ai-panel/QuickActions.tsx`
- [X] T125 [P] [US4] Create action button component in `frontend/src/components/ai-panel/ActionButton.tsx`
- [X] T126 [US4] Wire actions to AI service in `frontend/src/hooks/useQuickAction.ts`

### Chat Tab

- [X] T127 [US4] Create Chat tab layout in `frontend/src/components/ai-panel/Chat.tsx`
- [X] T128 [US4] Create message input component in `frontend/src/components/ai-panel/MessageInput.tsx`
- [X] T129 [US4] Create message list component in `frontend/src/components/ai-panel/MessageList.tsx`
- [X] T130 [US4] Create message bubble component in `frontend/src/components/ai-panel/MessageBubble.tsx`
- [X] T131 [US4] Implement chat history persistence in `frontend/src/services/ai/chat-history.ts`

### Touch Support

- [X] T132 [US4] Add pointer event handlers in `frontend/src/hooks/useTouchEvents.ts`
- [X] T133 [US4] Implement touch-friendly resize handles in `frontend/src/components/ai-panel/TouchHandle.tsx`
- [X] T134 [US4] Test and optimize for iPad gestures

**Checkpoint**: User Story 4 complete - AI panel fully functional ✅

---

## Phase 7: User Story 5 - Narrative Modes (Priority: P2)

**Goal**: 20 specialized AI actions for creative writing

**Independent Test**: Execute each of 20 narrative mode actions, verify appropriate output for each

### Continue Mode (5 actions)

- [X] T135 [P] [US5] Implement "Continue Story" action in `frontend/src/services/ai/narrative/continue-story.ts`
- [X] T136 [P] [US5] Implement "Auto-Complete" with chunking in `frontend/src/services/ai/narrative/auto-complete.ts`
- [X] T137 [P] [US5] Implement "Begin Ending" action in `frontend/src/services/ai/narrative/begin-ending.ts`

### Branch Mode (2 actions)

- [X] T138 [P] [US5] Implement "Explore Path" action in `frontend/src/services/ai/narrative/explore-path.ts`
- [X] T139 [P] [US5] Implement "Alt. Ending" action in `frontend/src/services/ai/narrative/alt-ending.ts`

### Deepen Mode (4 actions)

- [X] T140 [P] [US5] Implement "Add Depth" action in `frontend/src/services/ai/narrative/add-depth.ts`
- [X] T141 [P] [US5] Implement "Inner Thoughts" action in `frontend/src/services/ai/narrative/inner-thoughts.ts`
- [X] T142 [P] [US5] Implement "Sensory Details" action in `frontend/src/services/ai/narrative/sensory-details.ts`
- [X] T143 [P] [US5] Implement "World-Building" action in `frontend/src/services/ai/narrative/world-building.ts`

### Transform Mode (4 actions)

- [X] T144 [P] [US5] Implement "Noir Style" action in `frontend/src/services/ai/narrative/noir-style.ts`
- [X] T145 [P] [US5] Implement "Stage Play" action in `frontend/src/services/ai/narrative/stage-play.ts`
- [X] T146 [P] [US5] Implement "News Report" action in `frontend/src/services/ai/narrative/news-report.ts`
- [X] T147 [P] [US5] Implement "Poetry" action in `frontend/src/services/ai/narrative/poetry.ts`

### Analyze Mode (4 actions)

- [X] T148 [P] [US5] Implement "Theme Analysis" action in `frontend/src/services/ai/narrative/theme-analysis.ts`
- [X] T149 [P] [US5] Implement "Pacing Analysis" action in `frontend/src/services/ai/narrative/pacing-analysis.ts`
- [X] T150 [P] [US5] Implement "Character Analysis" action in `frontend/src/services/ai/narrative/character-analysis.ts`
- [X] T151 [P] [US5] Implement "Prose Style" action in `frontend/src/services/ai/narrative/prose-style.ts`

### Narrative Mode UI

- [X] T152 [US5] Create narrative mode selector in `frontend/src/components/ai-panel/NarrativeModeSelector.tsx`
- [X] T153 [US5] Create action grid for each mode in `frontend/src/components/ai-panel/NarrativeActionGrid.tsx`

**Checkpoint**: User Story 5 complete - All 20 narrative actions functional ✅

---

## Phase 8: User Story 6 - Auto-Complete Feature (Priority: P2)

**Goal**: Target-based content generation in chunks

**Independent Test**: Set 10,000 word target, run auto-complete, verify chunks generate with cancel option

- [X] T154 [US6] Create target selector UI (5k/10k/25k/50k/100k/custom) in `frontend/src/services/ai/auto-complete/types.ts`
- [X] T155 [US6] Implement chunk generator (~1000 words) in `frontend/src/services/ai/auto-complete/chunk-generator.ts`
- [X] T156 [US6] Create progress tracker in `frontend/src/services/ai/auto-complete/auto-complete-controller.ts`
- [X] T157 [US6] Implement cancel mechanism in `frontend/src/services/ai/auto-complete/auto-complete-controller.ts`
- [X] T158 [US6] Create chunk preview component in `frontend/src/services/ai/auto-complete/AutoCompletePanel.tsx`
- [X] T159 [US6] Implement review before apply in `frontend/src/services/ai/auto-complete/useAutoComplete.ts`

**Checkpoint**: User Story 6 complete - Auto-complete functional ✅

---

## Phase 9: User Story 7 - Two-Stage Ending Flow (Priority: P2)

**Goal**: Structured ending process with approach and landing stages

**Independent Test**: Complete both stages with all tone and style options, verify thread resolution

- [X] T160 [US7] Create ending flow state machine in `frontend/src/services/ai/ending/types.ts`
- [X] T161 [US7] Implement Stage 1 (Approach) UI in `frontend/src/services/ai/ending/ending-planner.ts`
- [X] T162 [US7] Implement Stage 2 (Final Landing) UI in `frontend/src/services/ai/ending/stage-generator.ts`
- [X] T163 [US7] Create tone selector (5 options) in `frontend/src/services/ai/ending/ending-controller.ts`
- [X] T164 [US7] Create ending style selector (5 options) in `frontend/src/services/ai/ending/EndingWizard.tsx`
- [X] T165 [US7] Implement thread resolution picker in `frontend/src/services/ai/ending/useEnding.ts`
- [X] T166 [US7] Create final beat input in `frontend/src/services/ai/ending/StageReviewCard.tsx`
- [X] T167 [US7] Implement stage transition logic in `frontend/src/services/ai/ending/index.ts`

**Checkpoint**: User Story 7 complete - Two-stage ending functional ✅

---

## Phase 10: User Story 8 - Chat Interface (Priority: P2)

**Goal**: Conversational AI with full document context

**Independent Test**: Have 10-message conversation about document, apply 2 suggestions, verify context awareness

- [X] T168 [US8] Implement document context injection in `frontend/src/services/ai/chat/types.ts`
- [X] T169 [US8] Create chat session manager in `frontend/src/services/ai/chat/session-manager.ts`
- [X] T170 [US8] Implement "Apply from Chat" mutation in `frontend/src/services/ai/chat/chat-controller.ts`
- [X] T171 [US8] Create apply button in message bubbles in `frontend/src/services/ai/chat/ChatView.tsx`
- [X] T172 [US8] Implement document insertion from chat in `frontend/src/services/ai/chat/useChat.ts`
- [X] T173 [US8] Add loading indicators to chat in `frontend/src/services/ai/chat/ChatView.tsx`
- [X] T174 [US8] Implement scrollable message history in `frontend/src/services/ai/chat/ChatSessionsList.tsx`

**Checkpoint**: User Story 8 complete - Chat interface functional ✅

---

## Phase 11: User Story 9 - Analytics Dashboard (Priority: P3)

**Goal**: Writing statistics and AI performance metrics

**Independent Test**: View all 4 dashboard sections, verify data accuracy, check 7-day chart

### Analytics Backend

- [X] T175 [US9] Create analytics aggregation service in `frontend/src/services/analytics/aggregator.ts`
- [X] T176 [US9] Implement analytics tracking in `frontend/src/services/analytics/tracker.ts`
- [X] T177 [US9] Create types and interfaces in `frontend/src/services/analytics/types.ts`

### Dashboard UI

- [X] T178 [US9] Create dashboard layout in `frontend/src/services/analytics/AnalyticsDashboard.tsx`
- [X] T179 [P] [US9] Create analytics hook in `frontend/src/services/analytics/useAnalytics.ts`
- [X] T180 [P] [US9] Create goal settings in `frontend/src/services/analytics/GoalSettings.tsx`
- [X] T181 [P] [US9] Create word count widget in `frontend/src/services/analytics/WordCountWidget.tsx`
- [X] T182 [P] [US9] Create streak display in `frontend/src/services/analytics/StreakDisplay.tsx`
- [X] T183 [US9] Create index export in `frontend/src/services/analytics/index.ts`

**Checkpoint**: User Story 9 complete - Analytics dashboard functional ✅

---

## Phase 12: User Story 10 - Learning System (Priority: P3)

**Goal**: Purdue OWL-integrated curriculum with AI tutor

**Independent Test**: Complete one lesson from each of 4 modules, interact with AI tutor

### Learning Backend

- [X] T184 [US10] Create LearningPath model in `backend/src/models/learning_path.py`
- [X] T185 [US10] Create LearningProgress model in `backend/src/models/learning_progress.py`
- [X] T186 [US10] Seed Purdue OWL curriculum in `backend/src/scripts/seed_curriculum.py`
- [X] T187 [US10] Create learning GraphQL resolvers in `backend/src/api/graphql/resolvers/learning.py`

### Learning UI

- [X] T188 [US10] Create learning section layout in `frontend/src/components/learning/LearningSection.tsx`
- [X] T189 [US10] Create module list component in `frontend/src/components/learning/ModuleList.tsx`
- [X] T190 [US10] Create lesson viewer component in `frontend/src/components/learning/LessonViewer.tsx`
- [X] T191 [US10] Create progress tracker in `frontend/src/components/learning/ProgressTracker.tsx`

### AI Tutor

- [X] T192 [US10] Create AI tutor chat interface in `frontend/src/components/learning/TutorChat.tsx`
- [X] T193 [US10] Implement Purdue OWL context injection in `backend/src/services/ai/tutor_context.py`
- [X] T194 [US10] Create interactive exercises in `frontend/src/components/learning/Exercise.tsx`

**Checkpoint**: User Story 10 complete - Learning system functional ✅

---

## Phase 13: User Story 11 - Premium Writing Coach (Priority: P3)

**Goal**: Personalized coaching with style analysis and market intelligence

**Independent Test**: Complete coach session with writing sample, receive all response components

- [X] T195 [US11] Create CoachingSession model in `backend/src/models/coaching_session.py`
- [X] T196 [US11] Implement coaching service in `backend/src/services/coaching/coach.py`
- [X] T197 [US11] Create coach GraphQL resolvers in `backend/src/api/graphql/resolvers/coaching.py`
- [X] T198 [US11] Create coach UI layout in `frontend/src/components/coach/Coach.tsx`
- [X] T199 [US11] Create writing sample input in `frontend/src/components/coach/WritingSampleInput.tsx`
- [X] T200 [US11] Create style analysis display in `frontend/src/components/coach/StyleAnalyzer.tsx`
- [X] T201 [US11] Create market intel display in `frontend/src/components/coach/MarketIntel.tsx`
- [X] T202 [US11] Create growth roadmap display in `frontend/src/components/coach/GrowthRoadmap.tsx`
- [X] T203 [US11] Implement premium gate hook in `frontend/src/hooks/usePremium.ts`

**Checkpoint**: User Story 11 complete - Premium coach functional

---

## Phase 14: User Story 12 - Multi-Provider LLM Support (Priority: P2)

**Goal**: Configure and switch between AI providers with intelligent routing

**Independent Test**: Configure 3 providers, switch between them, verify consistent interface and failover

- [X] T204 [US12] Create ProviderConfig model in `backend/src/models/provider_config.py`
- [X] T205 [US12] Create provider settings UI in `frontend/src/components/settings/ProviderSettings.tsx`
- [X] T206 [US12] Implement API key encryption in `backend/src/lib/encryption.py`
- [X] T207 [US12] Create provider selector dropdown in `frontend/src/components/ai/ProviderSelector.tsx`
- [X] T208 [US12] Implement usage tracking per provider in `backend/src/services/providers/usage_tracker.py`
- [X] T209 [US12] Create cost/usage display in `frontend/src/components/settings/UsageDisplay.tsx`
- [X] T210 [US12] Implement intelligent routing in `backend/src/services/providers/intelligent_router.py`

**Checkpoint**: User Story 12 complete - Multi-provider support functional

---

## Phase 15: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

### UI/UX Polish

- [X] T211 [P] Implement toast notifications in `frontend/src/components/notifications/Toast.tsx`
- [X] T212 [P] Create skeleton loading states in `frontend/src/components/ui/Skeleton.tsx`
- [X] T213 [P] Create error boundary component in `frontend/src/components/ErrorBoundary.tsx`
- [X] T214 [P] Implement dark mode in `frontend/src/styles/dark-mode.css`
- [X] T215 [P] Create keyboard shortcuts system in `frontend/src/hooks/useKeyboardShortcuts.ts`
- [X] T216 [P] Implement custom scrollbars in `frontend/src/styles/scrollbar.css`

### Accessibility

- [X] T217 [P] Add ARIA labels throughout components
- [X] T218 [P] Implement focus management in `frontend/src/hooks/useFocusTrap.ts`
- [X] T219 [P] Add keyboard navigation to all interactive elements
- [X] T220 Audit for WCAG 2.1 AA compliance

### Performance

- [X] T221 [P] Implement code splitting with React.lazy in `frontend/src/routes.tsx`
- [X] T222 [P] Optimize bundle size (target < 500KB initial)
- [X] T223 [P] Add image optimization with WebP
- [X] T224 Implement React Query caching strategies

### Security

- [X] T225 [P] Add Content Security Policy headers in `backend/src/middleware/security.py`
- [X] T226 [P] Implement input sanitization in `backend/src/lib/sanitize.py`
- [X] T227 [P] Add HTTPS enforcement
- [X] T228 Security audit and penetration testing in `docs/SECURITY_AUDIT.md`

### Documentation

- [X] T229 [P] Update README.md with setup instructions
- [X] T230 [P] Generate API documentation from GraphQL schema
- [X] T231 Run quickstart.md validation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies - start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 - **BLOCKS all user stories**
- **Phases 3-6 (P1 Stories)**: Depend on Phase 2 - MVP critical
- **Phases 7-10, 14 (P2 Stories)**: Depend on Phase 2 - Can run parallel with P1
- **Phases 11-13 (P3 Stories)**: Depend on Phase 2 - Can run parallel with P1/P2
- **Phase 15 (Polish)**: Depends on all desired user stories being complete

### User Story Dependencies

| Story | Priority | Can Start After | Dependencies on Other Stories |
|-------|----------|-----------------|-------------------------------|
| US1 (Data Safety) | P1 | Foundational | None |
| US2 (Core Editor) | P1 | Foundational | Integrates with US1 persistence |
| US3 (AI Enhancement) | P1 | Foundational | None (but benefits from US2 editor) |
| US4 (AI Panel) | P1 | Foundational | Uses US3 AI service |
| US5 (Narrative Modes) | P2 | Foundational | Uses US3 AI service, US4 panel |
| US6 (Auto-Complete) | P2 | Foundational | Uses US3 AI service, US4 panel |
| US7 (Two-Stage Ending) | P2 | Foundational | Uses US3 AI service, US4 panel |
| US8 (Chat Interface) | P2 | Foundational | Uses US3 AI service, US4 panel |
| US9 (Analytics) | P3 | Foundational | Benefits from all stories for data |
| US10 (Learning) | P3 | Foundational | None |
| US11 (Premium Coach) | P3 | Foundational | Benefits from US9 analytics |
| US12 (Multi-Provider) | P2 | Foundational | Extends US3 provider system |

### Parallel Opportunities per Phase

**Phase 2 (Foundational)**:
```
T010-T015 (Models) → All parallel
T017-T023 (Backend Core) → T017 first, then T018-T023 parallel
T024-T032 (Frontend Core) → T024-T029 parallel, T030-T032 sequential
T033-T036 (Shared) → All parallel
```

**Phase 3 (US1 - Data Safety)**:
```
T037-T040 (IndexedDB) → All parallel
T044-T047 (CRDT) → Sequential due to dependencies
T048-T050 (Service Worker) → T048 first, then T049-T050 parallel
```

**Phase 5 (US3 - AI Enhancement)**:
```
T089-T095 (Provider System) → T089 first, then T090-T094 parallel
T103-T107 (Actions) → All parallel
```

---

## Summary

| Phase | Story | Priority | Task Count | Parallel Opportunities |
|-------|-------|----------|------------|------------------------|
| 1 | Setup | - | 8 | 5 |
| 2 | Foundational | - | 28 | 22 |
| 3 | US1 Data Safety | P1 🎯 | 27 | 10 |
| 4 | US2 Core Editor | P1 🎯 | 29 | 8 |
| 5 | US3 AI Enhancement | P1 🎯 | 26 | 15 |
| 6 | US4 AI Panel | P1 🎯 | 20 | 8 |
| 7 | US5 Narrative Modes | P2 | 19 | 17 |
| 8 | US6 Auto-Complete | P2 | 6 | 0 |
| 9 | US7 Two-Stage Ending | P2 | 8 | 0 |
| 10 | US8 Chat Interface | P2 | 7 | 0 |
| 11 | US9 Analytics | P3 | 9 | 4 |
| 12 | US10 Learning | P3 | 11 | 0 |
| 13 | US11 Premium Coach | P3 | 9 | 0 |
| 14 | US12 Multi-Provider | P2 | 7 | 0 |
| 15 | Polish | - | 21 | 16 |
| **Total** | | | **235** | **105** |

---

## Implementation Strategy

### MVP First (P1 Stories Only)

1. ✅ Complete Phase 1: Setup (8 tasks)
2. ✅ Complete Phase 2: Foundational (28 tasks)
3. ✅ Complete Phase 3: US1 Data Safety (27 tasks)
4. ✅ Complete Phase 4: US2 Core Editor (29 tasks)
5. ✅ Complete Phase 5: US3 AI Enhancement (26 tasks)
6. ✅ Complete Phase 6: US4 AI Panel (20 tasks)
7. **STOP and VALIDATE**: Test all P1 stories independently
8. Deploy MVP (138 tasks total)

### Incremental Delivery After MVP

9. Add US5-US8, US12 (P2 stories) → Test → Deploy
10. Add US9-US11 (P3 stories) → Test → Deploy
11. Complete Polish phase → Final release

---

**Tasks Version**: 1.1.0  
**Created**: 2026-01-17  
**Total Tasks**: 235  
**MVP Tasks**: 138 (Phases 1-6)  
**Status**: Ready for Implementation
