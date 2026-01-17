# Implementation Plan: Genesis Core - TacWrite Foundation

**Branch**: `001-genesis-core` | **Date**: 2026-01-17 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-genesis-core/spec.md`

## Summary

Establish the foundational platform for TacWrite Sovereign Release v2.0 with 207 features (ORACLE deferred) across User Sovereignty, Intelligent Infrastructure, Core Editor, AI Assistant, Analytics, Learning, and Premium capabilities. The core architecture prioritizes **zero data loss** through triple-layer persistence (IndexedDB + Neon Cloud + CRDT sync), **invisible infrastructure** via self-healing systems and automatic failover, and **quality-first AI** with mandatory iteration loops. Tech stack: React/Vite/TypeScript frontend, FastAPI/GraphQL backend, Neon PostgreSQL with pgvector, BYoK (Bring Your Own Key) for multi-provider AI, Yjs for CRDT sync.

## Technical Context

**Language/Version**: TypeScript 5.3+ (frontend), Python 3.11+ (backend)  
**Primary Dependencies**: React 18, Vite 5, FastAPI, Strawberry GraphQL, Drizzle ORM, Yjs, ARQ  
**Storage**: Neon PostgreSQL (primary with BRIN indexes), IndexedDB (offline), Redis/Upstash (cache/sessions/queues)  
**Testing**: Vitest (frontend), pytest (backend), Playwright (E2E)  
**Deployment**: Vercel (frontend), Fly.io (backend), Neon (database), Upstash (Redis), Tigris (file storage)  
**Target Platform**: Web (Chrome 90+, Firefox 90+, Safari 14+, Edge 90+), iPad-optimized  
**Project Type**: Web application (frontend + backend separation)  
**Performance Goals**: Page load < 3s, API < 200ms, LLM stream start < 500ms, auto-save < 50ms  
**Constraints**: Offline-capable, zero data loss, 100+ concurrent users, 100k+ word documents  
**Scale/Scope**: 100+ concurrent users, 207 features, 12 user stories, 125 functional requirements

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Quality Gate**: Quality iteration loop specified (FR-035, FR-036) - Generate → Evaluate → Iterate → Deliver with max 3 iterations
- [x] **Testability Gate**: 12 user stories with Given-When-Then acceptance criteria, independently testable
- [x] **Modularity Gate**: Clear frontend/backend separation, feature-based organization, GraphQL contracts
- [x] **Security Gate**: HTTPS, bcrypt (FR-007), rate limiting, input sanitization, E2E encryption specified
- [x] **Performance Gate**: All targets specified in Technical Context with measurable SCs
- [x] **Data Safety Gate**: Zero data loss mandate (FR-001-015), triple-layer persistence, 50ms auto-save
- [x] **Privacy Gate**: User data isolation (FR-010), no training without consent (FR-011), granular controls
- [x] **Context Gate**: Full document context + history for AI (FR-050), privacy-respecting local processing
- [x] **ORACLE Gate**: Deferred to `002-oracle-intelligence` - not blocking for this release

*All gates passed. Proceeding with Phase 0 research.*

## Project Structure

### Documentation (this feature)

```text
specs/001-genesis-core/
├── spec.md              # Feature specification (complete)
├── plan.md              # This file
├── research.md          # Phase 0 output - technical decisions
├── data-model.md        # Phase 1 output - entity schemas
├── quickstart.md        # Phase 1 output - developer onboarding
├── contracts/           # Phase 1 output - API contracts
│   ├── graphql-schema.graphql
│   └── rest-endpoints.yaml
├── checklists/
│   └── requirements.md  # Quality validation (complete)
└── tasks.md             # Phase 2 output - implementation tasks
```

### Source Code (repository root)

```text
# Web application structure (frontend + backend)

frontend/
├── src/
│   ├── components/
│   │   ├── editor/           # Rich text editor, document canvas
│   │   ├── ai-panel/         # Floating AI panel, modes, actions
│   │   ├── sidebar/          # Document list, navigation
│   │   ├── analytics/        # Dashboard, charts, metrics
│   │   ├── learning/         # Purdue OWL modules, tutor
│   │   └── premium/          # Writing coach, premium features
│   ├── hooks/
│   │   ├── useAI.ts          # AI provider abstraction
│   │   ├── useOffline.ts     # Offline detection, sync
│   │   ├── useSync.ts        # CRDT sync via Yjs
│   │   ├── useAutoSave.ts    # Keystroke persistence
│   │   └── usePremium.ts     # Subscription state
│   ├── services/
│   │   ├── persistence/      # IndexedDB, version history
│   │   ├── sync/             # Yjs CRDT engine
│   │   ├── ai/               # LLM provider clients
│   │   └── analytics/        # Tracking, metrics
│   ├── stores/               # Zustand state management
│   ├── types/                # Shared TypeScript types
│   └── lib/                  # Utilities, helpers
├── public/
│   └── sw.js                 # Service worker for offline
└── tests/
    ├── unit/
    ├── integration/
    └── e2e/

backend/
├── src/
│   ├── api/
│   │   ├── graphql/          # Strawberry GraphQL resolvers
│   │   └── rest/             # FastAPI REST endpoints
│   ├── models/               # Drizzle ORM models
│   ├── services/
│   │   ├── ai/               # BYoK provider abstraction, quality loop
│   │   ├── documents/        # CRUD, versioning, sync
│   │   ├── analytics/        # Metrics aggregation
│   │   └── learning/         # Curriculum, progress
│   ├── workers/              # ARQ async workers
│   └── lib/                  # Utilities, encryption
└── tests/
    ├── unit/
    ├── integration/
    └── contract/

shared/
├── types/                    # Shared TypeScript/Python types
└── schemas/                  # JSON schemas, validation
```

**Structure Decision**: Web application with clear frontend/backend separation. Frontend handles offline-first experience with IndexedDB and Service Workers. Backend provides GraphQL API with FastAPI, PostgreSQL persistence, and BYoK AI provider abstraction.

## Complexity Tracking

> No constitution violations requiring justification. All gates passed.

---

## Phase 0: Research (Complete)

See [research.md](./research.md) for detailed findings.

### Key Decisions Made

| Decision | Choice | Rationale |
|----------|--------|-----------|
| CRDT Library | Yjs | Most mature, best documentation, proven at scale |
| Offline Storage | IndexedDB via Dexie | 100MB+ capacity, structured queries, excellent browser support |
| Backend Framework | FastAPI + Strawberry | Async Python, type-safe GraphQL, excellent performance |
| Database | Neon PostgreSQL | Serverless scaling, branching for dev, pgvector for embeddings |
| AI Gateway | BYoK (Bring Your Own Key) | User-configured providers, no vendor lock-in, full control |
| State Management | Zustand | Lightweight, TypeScript-first, works well with React Query |
| Rich Text Editor | TipTap (ProseMirror) | Extensible, collaborative editing support, excellent API |
| Testing | Vitest + Playwright | Fast unit tests, reliable E2E, good DX |

---

## Phase 1: Design (Complete)

See [data-model.md](./data-model.md) and [contracts/](./contracts/) for detailed schemas.

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                 │
│  React + Vite + TypeScript                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │
│  │   Editor    │  │  AI Panel   │  │  Analytics  │             │
│  │  (TipTap)   │  │  (Floating) │  │ (Dashboard) │             │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘             │
│         │                │                │                      │
│  ┌──────┴────────────────┴────────────────┴──────┐              │
│  │              Zustand + React Query             │              │
│  └──────────────────────┬────────────────────────┘              │
│                         │                                        │
│  ┌──────────────────────┴────────────────────────┐              │
│  │     IndexedDB (Dexie) + Service Worker        │              │
│  │     ← Offline-First, Triple Persistence →     │              │
│  └──────────────────────┬────────────────────────┘              │
│                         │                                        │
│  ┌──────────────────────┴────────────────────────┐              │
│  │           Yjs CRDT Sync Engine                │              │
│  └──────────────────────┬────────────────────────┘              │
└─────────────────────────┼───────────────────────────────────────┘
                          │ WebSocket / SSE
┌─────────────────────────┼───────────────────────────────────────┐
│                         │         BACKEND                        │
│  ┌──────────────────────┴────────────────────────┐              │
│  │         FastAPI + Strawberry GraphQL           │              │
│  └──────┬──────────────────────────────┬─────────┘              │
│         │                              │                         │
│  ┌──────┴──────┐              ┌───────┴───────┐                 │
│  │   Drizzle   │              │  BYoK AI      │                 │
│  │     ORM     │              │  Gateway      │                 │
│  └──────┬──────┘              └───────┬───────┘                 │
│         │                             │                          │
│  ┌──────┴──────┐    ┌─────────┐ ┌────┴────┐                     │
│  │    Neon     │    │ Upstash │ │   ARQ   │                     │
│  │ PostgreSQL  │    │ (Redis) │ │(workers)│                     │
│  │ + pgvector  │    └────┬────┘ └────┬────┘                     │
│  │ + gte-small │         └─────┬─────┘                          │
│  └─────────────┘               │                                 │
│                         ┌──────┴──────┐                          │
│                         │   Tigris    │                          │
│                         │(S3 storage) │                          │
│                         └─────────────┘                          │
│                                                                  │
│  ┌───────────────────────────────────────────────┐              │
│  │  Sentry + Prometheus + Grafana (Monitoring)   │              │
│  └───────────────────────────────────────────────┘              │
└──────────────────────────────────────────────────────────────────┘
```

### Data Flow: Auto-Save (Zero Data Loss)

```
User Types Character
        │
        ├─────────────────────────────────────┐
        │                                     │
        ▼                                     ▼
┌───────────────────┐               ┌───────────────────┐
│  Debounce (50ms)  │               │ Debounce (150ms)  │
│   [SAFETY PATH]   │               │   [SYNC PATH]     │
└─────────┬─────────┘               └─────────┬─────────┘
          │                                   │
          ▼                                   │
┌───────────────────┐     ┌───────────────────┐
│    IndexedDB      │────▶│   Version Store   │
│ (Fire-and-Forget) │     │   (Local History) │
└───────────────────┘     └───────────────────┘
                                              │
                                              ▼
                                    ┌───────────────────┐
                                    │   Yjs CRDT Doc    │
                                    │  (Conflict-Free)  │
                                    └─────────┬─────────┘
          │ (When Online)
          ▼
┌───────────────────┐
│  WebSocket Sync   │
│   to Backend      │
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│  Neon PostgreSQL  │
│  (Cloud Backup)   │
└───────────────────┘
```

### Data Flow: AI Enhancement (Quality Iteration)

```
User Selects Text + Clicks "Enhance"
        │
        ▼
┌───────────────────────────────────────┐
│  Build Context (doc + history + meta) │
└─────────────────┬─────────────────────┘
                  │
                  ▼
┌───────────────────────────────────────┐
│  BYoK Gateway (User's Provider)       │
└─────────────────┬─────────────────────┘
                  │
                  ▼
┌───────────────────────────────────────┐
│      GENERATE: LLM Enhancement        │
│           (Streaming SSE)             │
└─────────────────┬─────────────────────┘
                  │
                  ▼
┌───────────────────────────────────────┐
│  EVALUATE: Quality Scoring (1-10)     │
│  - Readability (Flesch-Kincaid)       │
│  - Coherence (semantic similarity)    │
│  - Task Completion (prompt match)     │
└─────────────────┬─────────────────────┘
                  │
          ┌───────┴───────┐
          │ Score < 7?    │
          └───────┬───────┘
           Yes    │    No
            │     │     │
            ▼     │     ▼
┌───────────────┐ │ ┌───────────────────┐
│   ITERATE     │ │ │     DELIVER       │
│ (max 3 times) │ │ │  (Show to User)   │
└───────┬───────┘ │ └───────────────────┘
        │         │
        └─────────┘
```

---

## Deployment & Operations

### Deployment Stack

| Component | Service | Notes |
|-----------|---------|-------|
| Frontend | Vercel | Edge caching, Vite-native |
| Backend | Fly.io | WebSocket support, horizontal scaling |
| Database | Neon | Serverless PostgreSQL with pgvector |
| Cache/Queue | Upstash | Serverless Redis for ARQ workers |
| File Storage | Tigris | S3-compatible on Fly.io for exports |
| Monitoring | Sentry + Grafana Cloud | Error tracking + metrics |

### Migration Strategy

```bash
# Drizzle migrations workflow
drizzle-kit generate:pg   # Generate SQL from schema changes
drizzle-kit push:pg       # Apply to Neon dev branch
# Production: migrations run in CI/CD before deploy
```

### Alerting Thresholds

| Metric | Warning | Critical |
|--------|---------|----------|
| API p95 latency | > 150ms | > 200ms |
| Error rate | > 1% | > 5% |
| Auto-save failure rate | > 0.1% | > 1% |
| WebSocket disconnect rate | > 5% | > 15% |
| LLM stream start p95 | > 400ms | > 500ms |
| IndexedDB quota usage | > 70% | > 90% |
| Sync reconciliation failures | > 0 | > 0 |

> **Note**: Sync reconciliation failures should always be 0. Any non-zero value indicates CRDT merge issues requiring immediate investigation.

---

## Next Steps

1. **Phase 2 - Tasks**: Run `/speckit.tasks` to generate implementation task list
2. **Review**: Validate research.md and data-model.md with team
3. **Setup**: Initialize project structure per this plan
4. **Implement**: Follow task list from Phase 2

---

**Plan Version**: 1.1.0  
**Created**: 2026-01-17  
**Status**: Ready for Implementation
