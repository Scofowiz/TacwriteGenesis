# Feature Specification: Genesis Core - TacWrite Foundation

**Feature Branch**: `001-genesis-core`  
**Created**: 2026-01-17  
**Status**: Draft  
**Input**: Establish foundational platform for TacWrite Sovereign Release v2.0 with 233 features across User Sovereignty, Intelligent Infrastructure, Core Editor, AI Assistant, Analytics, Learning, and Premium capabilities. ORACLE deferred to future release.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Absolute Data Safety (Priority: P1) 🎯 MVP

A writer opens TacWrite and writes for hours without ever thinking about saving. Browser crashes, power fails, network drops—their work is always there.

**Why this priority**: Without absolute data safety, nothing else matters. This is the foundation of trust.

**Independent Test**: User writes 5000 words, force-kills browser, reopens—all words present with complete version history.

**Acceptance Scenarios**:

1. **Given** an active document, **When** user types any character, **Then** content is persisted within 50ms (imperceptible)
2. **Given** continuous writing, **When** 30 seconds elapse, **Then** a version snapshot is created with full revision history
3. **Given** a browser crash mid-sentence, **When** user reopens TacWrite, **Then** all content including the partial sentence is recovered
4. **Given** no network connectivity, **When** user continues writing offline, **Then** all work is saved locally and syncs when online
5. **Given** a document with 100+ versions, **When** user opens version timeline, **Then** any previous state can be restored with one click
6. **Given** a deleted document, **When** within 30 days, **Then** document is recoverable from soft-delete

---

### User Story 2 - Core Writing Experience (Priority: P1) 🎯 MVP

A writer creates documents, edits with full rich-text capabilities, and manages their document library effortlessly.

**Why this priority**: The editor is the foundation—everything else builds on this.

**Independent Test**: Create 10 documents, write 1000 words each, organize by project, verify all persist with stats.

**Acceptance Scenarios**:

1. **Given** app interface, **When** user creates new document, **Then** document appears in sidebar with auto-generated title and timestamp
2. **Given** text in editor, **When** user selects text and applies formatting, **Then** rich text formatting is applied and persisted
3. **Given** any edit state, **When** user presses Cmd+Z/Ctrl+Z, **Then** unlimited undo is available with auto-scroll to change
4. **Given** document sidebar, **When** user views documents, **Then** each shows word count, last modified, and save status
5. **Given** active editing, **When** checking stats panel, **Then** real-time word count, sentence count, paragraph count, reading level, and readability score displayed
6. **Given** repeated word usage, **When** stats analyzed, **Then** repetition detection identifies overused words with synonym suggestions

---

### User Story 3 - AI-Enhanced Writing (Priority: P1) 🎯 MVP

A writer selects text and receives AI-enhanced content that is measurably better, with quality verified through iteration.

**Why this priority**: Core differentiation—AI that demonstrably improves writing quality.

**Independent Test**: Enhance 10 text samples, verify average quality improvement > 0.15 with < 500ms streaming start.

**Acceptance Scenarios**:

1. **Given** selected text, **When** user requests enhancement, **Then** AI generates improved version with streaming starting < 500ms
2. **Given** AI-generated content, **When** quality score < threshold, **Then** system iterates up to 3 times with feedback (Generate → Evaluate → Iterate → Deliver)
3. **Given** enhancement complete, **When** reviewing result, **Then** quality metrics (readability, coherence, task completion) are displayed
4. **Given** any enhancement, **When** user provides feedback (Good/OK/Poor/Decline), **Then** feedback is tracked for learning
5. **Given** multiple LLM providers configured, **When** switching provider, **Then** interface remains consistent with same quality loop
6. **Given** provider failure, **When** request fails, **Then** system auto-fails over to backup provider seamlessly

---

### User Story 4 - Floating AI Panel (Priority: P1) 🎯 MVP

A writer interacts with AI through a floating, draggable panel with multiple modes and quick actions.

**Why this priority**: The AI panel is the primary interaction surface for all AI features.

**Independent Test**: Use panel in all 4 modes, execute 5 quick actions, verify drag/resize/touch works.

**Acceptance Scenarios**:

1. **Given** AI panel visible, **When** user drags panel, **Then** panel moves freely and remembers position
2. **Given** AI panel, **When** user resizes, **Then** panel resizes with content reflowing appropriately
3. **Given** panel modes, **When** switching between Normal/Expanded/Lens/Minimized, **Then** each mode displays appropriate content
4. **Given** Quick Actions tab, **When** user clicks action (Enhance/Continue/Clarity/Confidence/Dialogue), **Then** action executes immediately
5. **Given** touch device (iPad), **When** using pointer events, **Then** panel is fully touch-friendly
6. **Given** Chat tab, **When** user types message, **Then** streaming response appears with full document context

---

### User Story 5 - Narrative Modes (Priority: P2)

A writer uses specialized AI actions for creative writing: continuing stories, branching plots, deepening content, transforming style, and analyzing prose.

**Why this priority**: Differentiates TacWrite for creative writers with purpose-built tools.

**Independent Test**: Execute each of 20 narrative mode actions, verify appropriate output for each.

**Acceptance Scenarios**:

**Continue Mode (5 actions)**:
1. **Given** story in progress, **When** user selects "Continue Story", **Then** AI generates next logical scene
2. **Given** target word count, **When** user selects "Auto-Complete", **Then** content generates in ~1000 word chunks with progress tracking
3. **Given** story approaching end, **When** user selects "Begin Ending", **Then** two-stage ending flow initiates (Approach → Final Landing)

**Branch Mode (2 actions)**:
4. **Given** current narrative, **When** user selects "Explore Path", **Then** AI generates alternate direction
5. **Given** story, **When** user selects "Alt. Ending", **Then** AI generates alternate ending

**Deepen Mode (4 actions)**:
6. **Given** shallow content, **When** user selects "Add Depth", **Then** AI layers additional content
7. **Given** character scene, **When** user selects "Inner Thoughts", **Then** AI generates character monologue
8. **Given** description, **When** user selects "Sensory Details", **Then** AI enhances with sensory language
9. **Given** setting, **When** user selects "World-Building", **Then** AI expands lore and context

**Transform Mode (4 actions)**:
10. **Given** text, **When** user selects "Noir Style", **Then** AI converts to detective style
11. **Given** narrative, **When** user selects "Stage Play", **Then** AI converts to theatrical format
12. **Given** story, **When** user selects "News Report", **Then** AI converts to journalistic format
13. **Given** prose, **When** user selects "Poetry", **Then** AI converts to poetic format

**Analyze Mode (4 actions)**:
14. **Given** manuscript, **When** user selects "Theme Analysis", **Then** AI identifies thematic elements
15. **Given** story, **When** user selects "Pacing Analysis", **Then** AI evaluates narrative pacing
16. **Given** characters, **When** user selects "Character Analysis", **Then** AI checks consistency
17. **Given** writing, **When** user selects "Prose Style", **Then** AI provides writing critique

---

### User Story 6 - Auto-Complete Feature (Priority: P2)

A writer sets a target word count and AI generates content in chunks until target is reached.

**Why this priority**: Enables rapid content generation for drafting.

**Independent Test**: Set 10,000 word target, run auto-complete, verify chunks generate with cancel option.

**Acceptance Scenarios**:

1. **Given** auto-complete initiated, **When** user selects target (5k/10k/25k/50k/100k or custom), **Then** target is set
2. **Given** target set, **When** generation starts, **Then** content generates in ~1000 word chunks
3. **Given** active generation, **When** chunk completes, **Then** chunk counter displays and streaming preview shows
4. **Given** any point during generation, **When** user clicks cancel, **Then** generation stops immediately
5. **Given** generation complete, **When** reviewing content, **Then** user can review before applying to document
6. **Given** progress, **When** tracking real-time, **Then** word progress displays accurately

---

### User Story 7 - Two-Stage Ending Flow (Priority: P2)

A writer uses a structured two-stage process to end their story: first approaching the ending, then landing it.

**Why this priority**: Structured endings improve story quality.

**Independent Test**: Complete both stages with all tone and style options, verify thread resolution.

**Acceptance Scenarios**:

1. **Given** story in progress, **When** initiating ending flow, **Then** Stage 1 (Approach) activates
2. **Given** Stage 1, **When** selecting approach, **Then** AI wraps up threads without introducing new plots
3. **Given** Stage 1 complete, **When** progressing, **Then** Stage 2 (Final Landing) activates with visual indicator
4. **Given** Stage 2, **When** selecting options, **Then** 5 tone options and 5 ending style options available
5. **Given** ending flow, **When** specifying final beat, **Then** AI incorporates specified ending moment
6. **Given** multiple threads, **When** selecting resolution, **Then** user can choose which to resolve vs. leave open

---

### User Story 8 - Chat Interface (Priority: P2)

A writer has conversational AI assistance with full document context, message history, and ability to apply suggestions.

**Why this priority**: Natural conversation is intuitive for complex requests.

**Independent Test**: Have 10-message conversation about document, apply 2 suggestions, verify context awareness.

**Acceptance Scenarios**:

1. **Given** chat tab open, **When** user types message and presses Enter, **Then** message sends immediately
2. **Given** message sent, **When** AI responds, **Then** streaming response appears with loading indicator
3. **Given** conversation, **When** reviewing history, **Then** user/AI messages visually distinct with session history
4. **Given** AI suggestion, **When** user clicks "Apply", **Then** suggestion is applied to document
5. **Given** any request, **When** AI responds, **Then** full document context + version history + patterns are considered
6. **Given** long conversation, **When** scrolling, **Then** message history is scrollable with preserved formatting

---

### User Story 9 - Analytics Dashboard (Priority: P3)

A writer views their writing statistics, AI agent performance, and activity history.

**Why this priority**: Insights drive improvement.

**Independent Test**: View all 4 dashboard sections, verify data accuracy, check 7-day chart.

**Acceptance Scenarios**:

1. **Given** dashboard, **When** viewing metrics, **Then** total documents, total words, total AI interactions, average quality displayed
2. **Given** progress section, **When** viewing chart, **Then** 7-day word count chart with date labels and per-day counts
3. **Given** agent section, **When** viewing stats, **Then** per-agent (Writing/Contextual/Auto) quality scores, usage count, response time
4. **Given** activity feed, **When** viewing history, **Then** recent interactions with type, timestamps, and user feedback shown
5. **Given** system section, **When** checking health, **Then** total interactions, quality rating, learning systems status, memory utilization displayed

---

### User Story 10 - Learning System (Priority: P3)

A writer learns academic writing through Purdue OWL-integrated curriculum with AI tutor.

**Why this priority**: Educational value expands market.

**Independent Test**: Complete one lesson from each of 4 modules, interact with AI tutor.

**Acceptance Scenarios**:

1. **Given** learning section, **When** viewing modules, **Then** 4 modules displayed: Research & Citation, Academic Writing, Grammar & Style, Writing Process
2. **Given** module, **When** viewing lessons, **Then** 3 lessons per module (12 total) with progress tracking
3. **Given** lesson, **When** completing, **Then** completion percentage updates
4. **Given** any point, **When** opening AI tutor chat, **Then** conversational interface with current lesson context
5. **Given** AI tutor, **When** asking questions, **Then** Purdue OWL-trained responses with curriculum awareness

---

### User Story 11 - Premium Writing Coach (Priority: P3)

A premium user receives personalized coaching with style analysis, market intelligence, and growth planning.

**Why this priority**: Premium monetization.

**Independent Test**: Complete coach session with writing sample, receive all response components.

**Acceptance Scenarios**:

1. **Given** premium account, **When** accessing coach, **Then** daily check-in available
2. **Given** coach session, **When** optionally pasting writing sample, **Then** style analysis provided
3. **Given** session, **When** asking specific questions, **Then** personalized response with analytics integration
4. **Given** response, **When** viewing components, **Then** personalized message, style insights, market intel, actionable advice, market relevance stars displayed
5. **Given** coach, **When** requesting growth planning, **Then** skill development roadmap provided

---

### User Story 12 - Multi-Provider LLM Support (Priority: P2)

A writer configures and switches between multiple AI providers based on cost, speed, or privacy preferences.

**Why this priority**: Provider independence prevents lock-in.

**Independent Test**: Configure 3 providers, switch between them, verify consistent interface and failover.

**Acceptance Scenarios**:

1. **Given** settings, **When** configuring API keys for providers (OpenAI, Anthropic, Gemini, Groq, LM Studio, Cloudflare), **Then** keys stored encrypted
2. **Given** multiple providers, **When** selecting active provider, **Then** next AI request uses selected provider
3. **Given** active request, **When** provider fails, **Then** auto-failover to backup provider without user action
4. **Given** any provider, **When** making request, **Then** quality iteration loop (Generate → Evaluate → Iterate → Deliver) applies consistently
5. **Given** BYoK provider abstraction, **When** routing requests, **Then** user-configured priority order applied

---

### Edge Cases

- What happens when IndexedDB quota exceeded on user's device? (Fallback to cloud-only with warning)
- How does system handle 100,000+ word documents with frequent auto-saves? (Chunked persistence, differential sync)
- What if multiple devices edit same document simultaneously? (CRDT conflict-free merge via Yjs)
- How does chat maintain context with 50+ message history? (Context windowing with summary)
- What happens during provider API key expiration? (Failover + user notification)
- How system performs with slow network (< 1 Mbps)? (Offline-first, background sync)
- What if user attempts to restore version from 6 months ago? (Full history preserved, instant restore)

---

## Requirements *(mandatory)*

### Functional Requirements - Data Safety (FR-001 to FR-015)

- **FR-001**: System MUST save every keystroke with 50ms debounce (imperceptible)
- **FR-002**: System MUST create version snapshots every 30 seconds with full revision history
- **FR-003**: System MUST support offline mode with full editing functionality (IndexedDB + Service Workers)
- **FR-004**: System MUST sync local changes to cloud when connectivity restored (Yjs CRDT)
- **FR-005**: System MUST maintain triple-layer persistence (IndexedDB + Neon Cloud + Version Control)
- **FR-006**: System MUST recover from crash with zero data loss (automatic session recovery)
- **FR-007**: System MUST encrypt user data end-to-end (AES-256 at rest, TLS 1.3 in transit)
- **FR-008**: System MUST support 30-day soft delete with recovery
- **FR-009**: System MUST export all user data in open formats (DOCX, MD, TXT, JSON)
- **FR-010**: System MUST isolate user data completely between accounts
- **FR-011**: System MUST never use user content for training without explicit opt-in
- **FR-012**: System MUST provide version timeline with visual restore points
- **FR-013**: System MUST support multi-device sync with conflict resolution
- **FR-014**: System MUST detect and repair data corruption automatically
- **FR-015**: System MUST allow one-click rollback to any previous version

### Functional Requirements - Core Editor (FR-016 to FR-030)

- **FR-016**: System MUST provide rich text editing with full formatting support
- **FR-017**: System MUST display real-time word count, sentence count, paragraph count
- **FR-018**: System MUST calculate and display reading level and readability score
- **FR-019**: System MUST provide infinite undo/redo with keyboard shortcuts (Cmd+Z/Y)
- **FR-020**: System MUST auto-scroll viewport on undo to show changed content
- **FR-021**: System MUST support inline document title editing with auto-save
- **FR-022**: System MUST display save status indicators (Saved/Saving/Syncing/Offline)
- **FR-023**: System MUST provide document sidebar with word counts and timestamps
- **FR-024**: System MUST support document duplication with "(Copy)" suffix
- **FR-025**: System MUST detect word repetition and suggest synonyms
- **FR-026**: System MUST track session word count and velocity (words per hour)
- **FR-027**: System MUST support document search by title and content (< 200ms)
- **FR-028**: System MUST provide document organization by project/tag
- **FR-029**: System MUST clear content without deleting structure
- **FR-030**: System MUST preserve content through any operation

### Functional Requirements - AI Assistant (FR-031 to FR-060)

- **FR-031**: System MUST provide floating AI panel (draggable, resizable)
- **FR-032**: System MUST support 4 panel modes (Normal, Expanded, Lens, Minimized)
- **FR-033**: System MUST provide Quick Actions tab with one-click enhancements
- **FR-034**: System MUST provide Chat tab with conversational interface
- **FR-035**: System MUST implement quality iteration loop (Generate → Evaluate → Iterate → Deliver, max 3)
- **FR-036**: System MUST score quality on 1-10 scale using LLM-as-judge
- **FR-037**: System MUST track user feedback (Good/OK/Poor/Decline)
- **FR-038**: System MUST support all 6 text enhancement actions (Enhance, Continue, Auto-Complete, Clarity, Confidence, Dialogue)
- **FR-039**: System MUST support all 20 narrative mode actions (Continue 5, Branch 2, Deepen 4, Transform 4, Analyze 4)
- **FR-040**: System MUST provide auto-complete with target selection (5k-100k or custom)
- **FR-041**: System MUST generate auto-complete in ~1000 word chunks with progress tracking
- **FR-042**: System MUST allow cancel generation at any point
- **FR-043**: System MUST provide review before apply for generated content
- **FR-044**: System MUST implement two-stage ending flow (Approach → Final Landing)
- **FR-045**: System MUST provide 5 tone options and 5 ending style options
- **FR-046**: System MUST support thread selection for resolution/leave open
- **FR-047**: System MUST provide streaming chat with message history
- **FR-048**: System MUST visually distinguish user/AI messages
- **FR-049**: System MUST support "Apply from Chat" to insert AI suggestions
- **FR-050**: System MUST inject full document context + history + patterns into AI requests
- **FR-051**: System MUST support OpenAI, Anthropic, Gemini, Groq, LM Studio, Cloudflare providers
- **FR-052**: System MUST implement BYoK (Bring Your Own Key) provider abstraction layer
- **FR-053**: System MUST auto-failover between providers on error
- **FR-054**: System MUST implement user-configurable provider priority and routing
- **FR-055**: System MUST track per-provider usage and cost
- **FR-056**: System MUST begin LLM streaming < 500ms from request
- **FR-057**: *(Post-MVP)* System SHOULD provide A/B testing for enhancement variations
- **FR-058**: System MUST maintain bidirectional context (before + after cursor)
- **FR-059**: System MUST implement smart cursor-aware insertion
- **FR-060**: *(Post-MVP)* System SHOULD display process notes (AI reasoning) in separate view

### Functional Requirements - Analytics (FR-061 to FR-070)

- **FR-061**: System MUST display total documents, words, AI interactions, average quality
- **FR-062**: System MUST provide 7-day word count chart with date labels
- **FR-063**: System MUST display per-day word counts
- **FR-064**: System MUST track per-agent stats (Writing, Contextual, Auto)
- **FR-065**: System MUST display quality scores (0-10) per agent
- **FR-066**: System MUST track usage count and response time per agent
- **FR-067**: System MUST display recent interactions with timestamps
- **FR-068**: System MUST show enhancement type and user feedback in feed
- **FR-069**: System MUST display system health (total interactions, quality rating, learning systems, memory)
- **FR-070**: System MUST adapt dashboard to responsive design

### Functional Requirements - Learning (FR-071 to FR-080)

- **FR-071**: System MUST provide Purdue OWL-integrated curriculum
- **FR-072**: System MUST organize content into 4 modules (Research, Academic, Grammar, Process)
- **FR-073**: System MUST provide 12 lessons across modules
- **FR-074**: System MUST track completion percentage per lesson
- **FR-075**: System MUST provide AI tutor chat interface
- **FR-076**: System MUST inject Purdue OWL curriculum context into AI tutor via RAG/prompt engineering
- **FR-077**: System MUST maintain current lesson context in tutor
- **FR-078**: System MUST support persistent chat history in tutor
- **FR-079**: System MUST support free-form questions on any topic
- **FR-080**: System MUST provide interactive exercises with feedback

### Functional Requirements - Premium (FR-081 to FR-090)

- **FR-081**: System MUST provide Writing Coach feature for premium users
- **FR-082**: System MUST support daily check-in with coach
- **FR-083**: System MUST accept optional writing sample for analysis
- **FR-084**: System MUST provide style analysis based on writing patterns
- **FR-085**: System MUST integrate analytics for personalized coaching
- **FR-086**: System MUST provide market intelligence and trends
- **FR-087**: System MUST create growth planning roadmaps
- **FR-088**: System MUST display market relevance stars (visual rating)
- **FR-089**: System MUST provide actionable advice structure
- **FR-090**: System MUST track coaching session history

### Functional Requirements - Infrastructure (FR-091 to FR-110)

- **FR-091**: System MUST implement React Query for data fetching/caching
- **FR-092**: System MUST use IndexedDB for 100MB+ local storage
- **FR-093**: System MUST implement Service Workers for offline-first architecture
- **FR-094**: System MUST use Yjs CRDT engine for conflict-free replication
- **FR-095**: System MUST provide 8+ custom hooks (ai, mobile, premium, toast, offline, sync)
- **FR-096**: System MUST implement SSE streaming for real-time AI responses
- **FR-097**: System MUST implement WebSocket sync for live multi-device updates
- **FR-098**: System MUST optimize for touch/pointer events (iPad)
- **FR-099**: System MUST provide local storage fallback for redundancy
- **FR-100**: System MUST implement FastAPI backend framework
- **FR-101**: System MUST provide GraphQL gateway for flexible queries
- **FR-102**: System MUST use Drizzle ORM for type-safe database operations
- **FR-103**: System MUST use Neon PostgreSQL with serverless scaling
- **FR-104**: System MUST implement pgvector for semantic similarity
- **FR-105**: System MUST use BRIN indexes on created_at columns for efficient time-series queries
- **FR-106**: System MUST use Upstash Redis for session management, rate limiting, and task queues
- **FR-107**: System MUST implement ARQ workers for async background tasks
- **FR-108**: *(Removed)* ~~RabbitMQ~~ — ARQ uses Redis as message broker
- **FR-109**: System MUST implement Sentry for error tracking
- **FR-110**: System MUST implement Prometheus/Grafana for monitoring

### Functional Requirements - UI/UX (FR-111 to FR-125)

- **FR-111**: *(Consolidated with FR-022)* System MUST display save status indicators (Saved/Saving/Syncing/Offline)
- **FR-112**: System MUST provide toast notifications with auto-dismiss
- **FR-113**: System MUST display loading states (skeleton screens, progress bars)
- **FR-114**: System MUST provide clear, actionable error messages
- **FR-115**: System MUST show success confirmations
- **FR-116**: System MUST implement smooth animations and micro-interactions
- **FR-117**: System MUST provide custom styled scrollbars
- **FR-118**: System MUST support keyboard shortcuts for power users
- **FR-119**: System MUST optimize for touch support (iPad-native gestures)
- **FR-120**: System MUST support drag & drop for panel repositioning
- **FR-121**: System MUST implement responsive layout (mobile through desktop)
- **FR-122**: System MUST use semantic color-coding (red/yellow/green/blue)
- **FR-123**: System MUST provide icon system for clarity (FontAwesome)
- **FR-124**: System MUST support dark mode
- **FR-125**: System MUST comply with WCAG 2.1 AA accessibility standards

### Key Entities

- **User**: id, email, passwordHash, displayName, tier (free/premium/enterprise), aiTrainingConsent, mfaEnabled, createdAt, updatedAt
- **Document**: id, userId, title, crdtState, plainTextCache, wordCount, format, tags[], syncStatus, isShared, createdAt, updatedAt, deletedAt
- **Version**: id, documentId, crdtState, versionNumber, label, source (auto/manual/ai/collaboration), wordCountDelta, createdAt, createdBy
- **AISession**: id, documentId, userId, mode, provider, model, iterationCount, qualityScores[], finalScore, inputTokens, outputTokens, status, createdAt
- **AIMessage**: id, sessionId, role (user/assistant/system), content, iterationNumber, tokenCount, createdAt
- **AnalyticsEvent**: id, userId, documentId, eventType, eventCategory, properties, wordCount, sessionDuration, createdAt
- **LearningPath**: id, title, description, category, difficulty, moduleIds[], estimatedMinutes, isPremium
- **LearningProgress**: id, userId, pathId, completedModuleIds[], progressPercent, xpEarned, streakDays, status, completedAt
- **ProviderConfig**: id, userId, providerName, apiKeyEncrypted, isActive, usageCount, totalCost

### ORACLE - Deferred to Future Release

> **Note**: ORACLE Intelligence (26 features) is intentionally deferred to a future release to allow focus on core platform stability. This includes:
> - Behavioral Pattern Recognition (restart counter, deletion patterns, friction detection, flow state)
> - Deep Contextual Understanding (genre, tone, character arcs, plot threads, themes)
> - Empathetic Intervention System (permission-based assistance, friction exploration)
> - ORACLE Insights Panel (writing patterns, friction alerts, progress visualization)
> - Privacy-Preserving Intelligence (local-first processing, vector similarity)
>
> ORACLE will be tracked as feature `002-oracle-intelligence` in a future branch.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Zero data loss across 1000+ hours of beta testing with 100+ users
- **SC-002**: 98%+ users report feeling "completely confident" in work preservation
- **SC-003**: Auto-save latency < 50ms (imperceptible) in 99th percentile
- **SC-004**: Version restore completes < 2 seconds for any historical state
- **SC-005**: Offline mode works seamlessly with sync completing < 10 seconds on reconnect
- **SC-006**: AI enhancements show average quality improvement > 1.5 points on 0-10 scale (readability + coherence combined)
- **SC-007**: LLM streaming starts < 500ms in 95th percentile
- **SC-008**: Quality iteration produces better output than single-pass in 80%+ of cases
- **SC-009**: Users successfully use 10+ narrative mode actions without confusion
- **SC-010**: Auto-complete reaches target word count within 5% accuracy
- **SC-011**: Page load time < 3 seconds on 4G mobile connection
- **SC-012**: API response (non-LLM) < 200ms in 95th percentile
- **SC-013**: System handles 100,000+ word documents without performance degradation
- **SC-014**: Provider failover completes < 2 seconds with user unaware
- **SC-015**: Learning system completion rate > 60% for started modules
- **SC-016**: Premium coach sessions rated 4+ stars by 80%+ users
- **SC-017**: All WCAG 2.1 AA accessibility criteria met
- **SC-018**: 99.9% uptime over 30-day measurement period

---

## Assumptions

- Users have modern browsers (Chrome 90+, Firefox 90+, Safari 14+, Edge 90+)
- IndexedDB storage of 100MB+ is available on user devices
- Users are willing to configure at least one LLM provider API key
- Neon PostgreSQL provides sufficient performance for 100+ concurrent users
- BYoK provider abstraction supports all major providers (OpenAI-compatible, Anthropic, local models)
- Yjs CRDT library handles conflict resolution reliably
- Users accept 30-day soft delete policy before permanent deletion
- Premium features justify subscription pricing

---

**Specification Version**: 1.0.0  
**Created**: 2026-01-17  
**Status**: Ready for Planning Phase  
**Feature Count**: 207 features (233 total minus 26 ORACLE deferred)
