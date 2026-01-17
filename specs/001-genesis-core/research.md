# Phase 0: Research - Genesis Core

**Branch**: `001-genesis-core` | **Date**: 2026-01-17 | **Status**: Complete

This document resolves all NEEDS CLARIFICATION items from the Technical Context and documents technology decisions with rationale.

---

## 1. CRDT Library Selection

### Decision: Yjs

### Rationale
- **Maturity**: 5+ years, battle-tested in production (Notion, Linear, many others)
- **Performance**: Sub-millisecond operations on 100k+ node documents
- **Offline Support**: Built-in awareness protocol, seamless reconnection
- **Documentation**: Excellent guides, active Discord community
- **TypeScript**: First-class support with `@types/yjs`

### Alternatives Considered

| Library | Pros | Cons | Why Not |
|---------|------|------|---------|
| **Automerge** | Rust core, JSON-native | Larger bundle, newer | Less production usage |
| **diamond-types** | Fastest benchmarks | Very new, sparse docs | Stability risk |
| **Y-Sweet (Jamsocket)** | Hosted infrastructure | Vendor lock-in | Want self-hostable |
| **SyncedStore** | Easy React bindings | Built on Yjs anyway | Just use Yjs directly |

### Integration Notes
- Use `y-indexeddb` for local persistence
- Use `y-websocket` for server sync
- TipTap has native Yjs integration via `@tiptap/extension-collaboration`

---

## 2. Rich Text Editor Selection

### Decision: TipTap (ProseMirror)

### Rationale
- **Extensibility**: Plugin architecture for custom AI features
- **Collaboration**: Native Yjs integration via official extension
- **API Quality**: Programmatic content manipulation for AI insertions
- **Bundle Size**: ~150KB gzipped (acceptable for feature set)
- **Community**: Active maintenance, Vue and React versions

### Alternatives Considered

| Editor | Pros | Cons | Why Not |
|--------|------|------|---------|
| **Slate** | React-native | Breaking changes history | Stability concerns |
| **Lexical** | Meta-backed, fast | Younger ecosystem | Less extensions |
| **Quill** | Simple, popular | Limited extensibility | Can't support AI panel |
| **CKEditor 5** | Enterprise-ready | Commercial license | Cost + complexity |
| **Draft.js** | Meta-backed | Deprecated in favor of Lexical | End of life |

### Integration Notes
- Use `@tiptap/starter-kit` for base functionality
- Add `@tiptap/extension-collaboration` + `@tiptap/extension-collaboration-cursor`
- Custom extensions for AI floating panel, text selection context

---

## 3. Offline Storage Strategy

### Decision: IndexedDB via Dexie.js

### Rationale
- **Capacity**: 100MB+ per origin (far exceeds 5MB localStorage limit)
- **Structured Data**: Indexes, transactions, complex queries
- **Dexie Benefits**: Promise-based, TypeScript, live queries
- **Yjs Compatibility**: `y-indexeddb` uses native IndexedDB

### Alternatives Considered

| Storage | Pros | Cons | Why Not |
|---------|------|------|---------|
| **localStorage** | Simple API | 5MB limit, sync only | Too small |
| **OPFS (Origin Private FS)** | File-system API | Limited browser support | Safari gaps |
| **SQLite (WASM)** | Full SQL | Complex setup, 10MB bundle | Overkill |
| **localForage** | Simple wrapper | No live queries | Dexie better |

### Data Structure
```typescript
// IndexedDB Schema via Dexie
interface TacWriteDB {
  documents: {
    id: string;
    title: string;
    content: Uint8Array; // Yjs binary state
    metadata: DocumentMetadata;
    localVersions: Version[];
    syncStatus: 'synced' | 'pending' | 'conflict';
    updatedAt: number;
  };
  
  versions: {
    id: string;
    documentId: string;
    content: Uint8Array;
    timestamp: number;
    source: 'auto' | 'manual' | 'ai';
  };
  
  preferences: {
    key: string;
    value: any;
  };
  
  offlineQueue: {
    id: string;
    action: 'create' | 'update' | 'delete';
    payload: any;
    timestamp: number;
  };
}
```

---

## 4. AI Provider Gateway

### Decision: BYoK (Bring Your Own Key) Provider Abstraction

### Rationale
- **User Control**: Users configure their own API keys—no billing middleman
- **Unified Interface**: Same abstraction for OpenAI, Anthropic, Groq, Ollama, etc.
- **Cost Transparency**: Users see their actual provider costs
- **Privacy**: API calls go directly to user's chosen provider
- **Self-Hosted Option**: Full support for local models via Ollama

### Alternatives Considered

| Gateway | Pros | Cons | Why Not |
|---------|------|------|---------|
| **LiteLLM** | Unified API, cost tracking | Adds middleware, billing complexity | User should own billing |
| **Direct SDK per provider** | No middleware | Code duplication | Maintenance burden |
| **LangChain** | Full framework | Overkill, abstractions | Too heavy |
| **Portkey** | Good fallback | SaaS pricing | Third-party dependency |
| **OpenRouter** | Simple API | Third-party dependency | Want direct provider access |

### Integration Architecture
```python
# BYoK Provider Configuration
from app.services.ai.providers import ProviderRegistry

registry = ProviderRegistry()

# User configures their own keys
user_config = {
    "primary": {"provider": "openai", "api_key": "sk-...", "model": "gpt-4o"},
    "fallback": {"provider": "anthropic", "api_key": "sk-ant-...", "model": "claude-3-5-sonnet"},
    "local": {"provider": "ollama", "base_url": "http://localhost:11434", "model": "llama3.2"},
}

# Unified interface regardless of provider
async def enhance(text: str, user_config: dict) -> AsyncIterator[str]:
    provider = registry.get(user_config["primary"]["provider"])
    async for chunk in provider.stream(text, user_config["primary"]):
        yield chunk
```

---

## 5. Quality Iteration Loop

### Decision: Heuristic Pre-Filter + Local Embeddings (gte-small)

### Rationale
- **Quality Gate**: Prevents poor AI output from reaching users
- **Local First**: gte-small embeddings (~30MB, 384 dims) run locally—no API calls for coherence scoring
- **Heuristic Pre-Filter**: Fast checks (Flesch-Kincaid, repetition, sentence variance) before expensive LLM-as-judge
- **Precomputed Embeddings**: Document embeddings stored in pgvector on save, not computed on-demand
- **User-Triggered Iteration**: Initial result streams immediately; user clicks "Improve" for iteration (not automatic)

### Scoring Algorithm
```python
import numpy as np
from sentence_transformers import SentenceTransformer

# Local embedding model (~30MB, fast inference)
embedder = SentenceTransformer('thenlper/gte-small')

def evaluate_quality(original: str, enhanced: str, prompt: str) -> float:
    """Score AI output on 1-10 scale using local embeddings."""
    
    # Stage 1: Fast heuristic pre-filter (~5ms)
    heuristics = {
        'readability': calculate_flesch_kincaid(enhanced),  # Target: grade 8-12
        'repetition': detect_word_repetition(enhanced),      # Penalty for overuse
        'length_ratio': len(enhanced) / max(len(original), 1),
    }
    
    # Early exit if heuristics fail badly
    if heuristics['readability'] < 4 or heuristics['repetition'] > 0.3:
        return 4.0  # Below threshold, needs iteration
    
    # Stage 2: Local embedding coherence (~50ms on CPU)
    orig_emb = embedder.encode(original)
    enh_emb = embedder.encode(enhanced)
    coherence = float(np.dot(orig_emb, enh_emb) / 
                     (np.linalg.norm(orig_emb) * np.linalg.norm(enh_emb)))
    
    # Stage 3: Weighted score
    weights = {'readability': 0.25, 'coherence': 0.35, 'task_match': 0.30, 'length': 0.10}
    score = (
        heuristics['readability'] * weights['readability'] +
        coherence * 10 * weights['coherence'] +  # Scale 0-1 to 0-10
        evaluate_prompt_adherence(prompt, enhanced) * weights['task_match'] +
        min(10, heuristics['length_ratio'] * 5) * weights['length']
    )
    
    return min(10.0, max(1.0, score))

QUALITY_THRESHOLD = 7.0  # Minimum score to deliver without iteration prompt
```

### Embedding Storage
```sql
-- Document embeddings precomputed on save, stored in pgvector
ALTER TABLE documents ADD COLUMN embedding vector(384);  -- gte-small dimension

-- Index for similarity search
CREATE INDEX documents_embedding_idx ON documents 
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
```

---

## 6. Database Selection

### Decision: Neon PostgreSQL with BRIN Indexes

### Rationale
- **Serverless**: Auto-scaling, no idle costs
- **Branching**: Dev/staging branches from production data
- **pgvector**: Native embedding storage for semantic search
- **BRIN Indexes**: Efficient time-series queries on `created_at` columns without TimescaleDB overhead
- **Familiar**: Standard PostgreSQL, Drizzle ORM works natively

> **Note**: TimescaleDB was considered but rejected—Neon doesn't support the extension, and at MVP scale (<10M events/month), BRIN indexes provide 90% of the benefit with zero operational overhead. Revisit if event volume exceeds 10M/month.

### Alternatives Considered

| Database | Pros | Cons | Why Not |
|----------|------|------|---------|
| **Supabase** | Full platform | More opinionated | Want flexibility |
| **PlanetScale** | MySQL scaling | No pgvector | Need embeddings |
| **CockroachDB** | Distributed | Complex ops | Overkill |
| **MongoDB** | Document model | Schema flexibility risk | Prefer relational |

### Schema Design Principles
- User data isolation via `user_id` foreign keys (never cross-tenant queries)
- Soft deletes with `deleted_at` for recovery
- CRDT state stored as binary (Yjs update format)
- Embeddings in `vector(1536)` column for OpenAI ada-002

---

## 7. State Management

### Decision: Zustand + React Query

### Rationale
- **Zustand**: Minimal boilerplate, TypeScript-first, no providers needed
- **React Query**: Server state caching, background refetch, optimistic updates
- **Separation**: Client state (Zustand) vs Server state (React Query)

### Alternatives Considered

| Library | Pros | Cons | Why Not |
|---------|------|------|---------|
| **Redux Toolkit** | Full-featured | Boilerplate heavy | Over-engineered |
| **Jotai** | Atomic model | Learning curve | Zustand simpler |
| **Recoil** | Facebook-backed | Large bundle | Meta-specific |
| **MobX** | Reactive | Magic proxies | Prefer explicit |

### Store Structure
```typescript
// stores/editor.ts
interface EditorStore {
  activeDocumentId: string | null;
  selection: TextSelection | null;
  aiPanelOpen: boolean;
  aiMode: 'enhance' | 'grammar' | 'style' | 'generate' | null;
  
  setActiveDocument: (id: string) => void;
  setSelection: (selection: TextSelection) => void;
  toggleAIPanel: () => void;
}

// stores/sync.ts
interface SyncStore {
  status: 'online' | 'offline' | 'syncing';
  pendingChanges: number;
  lastSyncAt: number | null;
  
  setOnline: (online: boolean) => void;
  incrementPending: () => void;
  markSynced: () => void;
}
```

---

## 8. Testing Strategy

### Decision: Vitest (unit) + Playwright (E2E) + pytest (backend)

### Rationale
- **Vitest**: Vite-native, fast, Jest-compatible API
- **Playwright**: Cross-browser, reliable, great debugging
- **pytest**: Python standard, FastAPI test client integration

### Coverage Targets
- Unit tests: 80% line coverage
- Integration tests: All API endpoints
- E2E tests: All P1 user stories

### Test Structure
```text
frontend/tests/
├── unit/
│   ├── hooks/          # useAI, useSync, useOffline
│   ├── stores/         # Zustand store tests
│   └── utils/          # Helper function tests
├── integration/
│   ├── editor/         # TipTap + AI panel
│   └── sync/           # Yjs + IndexedDB
└── e2e/
    ├── data-safety.spec.ts    # US-001
    ├── core-editor.spec.ts    # US-002
    ├── ai-enhance.spec.ts     # US-003
    └── floating-panel.spec.ts # US-004

backend/tests/
├── unit/
│   ├── services/
│   └── lib/
├── integration/
│   ├── api/
│   └── db/
└── contract/
    └── graphql/
```

---

## 9. Security Implementation

### Decision: Defense in Depth with Zero-Trust Model

### Key Implementations
1. **Authentication**: JWT with short expiry (15min) + refresh tokens (7 days)
2. **Password Hashing**: bcrypt with cost factor 12
3. **API Security**: Rate limiting (100/min general, 20/min AI)
4. **Input Validation**: Pydantic models, strict typing
5. **Transport**: HTTPS everywhere, HSTS headers
6. **Content Security**: CSP headers, XSS prevention

### Rate Limiting Strategy
```python
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

# General API: 100 requests per minute
@app.get("/api/documents")
@limiter.limit("100/minute")
async def list_documents(): ...

# AI endpoints: 20 requests per minute (cost control)
@app.post("/api/ai/enhance")
@limiter.limit("20/minute")
async def enhance_text(): ...
```

---

## 10. Performance Optimization

### Decision: Edge-First with Strategic Caching

### Frontend Optimizations
- **Code Splitting**: Route-based with React.lazy()
- **Bundle Size**: < 500KB initial JS (target)
- **Images**: WebP with lazy loading
- **Service Worker**: Cache-first for static assets

### Backend Optimizations
- **Upstash Redis**: Serverless cache, 5-minute TTL for AI responses
- **Connection Pooling**: asyncpg with pool size 20
- **Query Optimization**: Drizzle with select projections
- **Background Tasks**: ARQ workers for analytics aggregation (async-native, Redis-backed)

> **Note**: ARQ chosen over Celery+RabbitMQ—one fewer service to manage, async-native with FastAPI, and @arq.cron handles scheduled jobs elegantly.

### Monitoring Stack
- **Sentry**: Error tracking, performance traces
- **Prometheus**: Metrics collection
- **Grafana**: Dashboards and alerting

---

## Summary: Technology Stack

| Layer | Technology | Version |
|-------|------------|---------|
| **Frontend Framework** | React + Vite | 18.x, 5.x |
| **Language (Frontend)** | TypeScript | 5.3+ |
| **Rich Text Editor** | TipTap | 2.x |
| **CRDT Sync** | Yjs | 13.x |
| **Offline Storage** | IndexedDB via Dexie | 4.x |
| **State Management** | Zustand + React Query | 4.x, 5.x |
| **Backend Framework** | FastAPI | 0.110+ |
| **GraphQL** | Strawberry | 0.220+ |
| **ORM** | Drizzle | 0.30+ |
| **Database** | Neon PostgreSQL | 16 |
| **Vector Store** | pgvector | 0.6+ |
| **Local Embeddings** | gte-small (sentence-transformers) | - |
| **Cache/Queue** | Upstash Redis | - |
| **Task Queue** | ARQ | 0.25+ |
| **AI Gateway** | BYoK Provider Abstraction | - |
| **Testing (FE)** | Vitest + Playwright | 1.x, 1.40+ |
| **Testing (BE)** | pytest | 8.x |
| **Monitoring** | Sentry + Prometheus | - |

---

**Research Complete**: All NEEDS CLARIFICATION items resolved. Ready for Phase 1 Design.
