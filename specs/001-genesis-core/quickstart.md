# TacWrite Genesis Core - Quickstart Guide

**Branch**: `001-genesis-core` | **Date**: 2026-01-17

Get the TacWrite development environment running in 15 minutes.

---

## Prerequisites

- **Node.js** 20+ (use `nvm install 20`)
- **Python** 3.11+ (use `pyenv install 3.11`)
- **Docker** & Docker Compose (for local services)
- **pnpm** 8+ (`npm install -g pnpm`)
- **uv** (Python package manager: `curl -LsSf https://astral.sh/uv/install.sh | sh`)

---

## 1. Clone and Install

```bash
# Clone the repository
git clone https://github.com/tacwrite/tacwrite-genesis.git
cd tacwrite-genesis

# Install frontend dependencies
cd frontend
pnpm install

# Install backend dependencies
cd ../backend
uv sync
```

---

## 2. Environment Setup

```bash
# Copy environment templates
cp frontend/.env.example frontend/.env.local
cp backend/.env.example backend/.env

# Edit backend/.env with your API keys:
# - DATABASE_URL (Neon connection string)
# - REDIS_URL (local or hosted)
# - OPENAI_API_KEY (for AI features)
# - ANTHROPIC_API_KEY (optional, for Claude)
```

### Minimal `.env` for local development:

```env
# backend/.env
DATABASE_URL=postgresql://localhost:5432/tacwrite
REDIS_URL=redis://localhost:6379
SECRET_KEY=dev-secret-key-change-in-production
OPENAI_API_KEY=sk-your-key-here

# frontend/.env.local
VITE_API_URL=http://localhost:8000
VITE_GRAPHQL_URL=http://localhost:8000/graphql
VITE_WS_URL=ws://localhost:8000/ws
```

---

## 3. Start Local Services

```bash
# Start PostgreSQL and Redis
docker compose up -d

# Verify services are running
docker compose ps
```

### docker-compose.yml (local services)

```yaml
version: '3.8'
services:
  postgres:
    image: pgvector/pgvector:pg16
    ports:
      - "5432:5432"
    environment:
      POSTGRES_DB: tacwrite
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

---

## 4. Database Setup

```bash
cd backend

# Run migrations
uv run alembic upgrade head

# Seed development data (optional)
uv run python -m scripts.seed_dev_data
```

---

## 5. Start Development Servers

### Terminal 1: Backend API

```bash
cd backend
uv run uvicorn src.main:app --reload --port 8000
```

### Terminal 2: ARQ Worker (background tasks)

```bash
cd backend
uv run arq src.workers.WorkerSettings
```

### Terminal 3: Frontend

```bash
cd frontend
pnpm dev
```

---

## 6. Access the App

- **Frontend**: http://localhost:5173
- **GraphQL Playground**: http://localhost:8000/graphql
- **API Docs (OpenAPI)**: http://localhost:8000/docs

---

## Common Development Tasks

### Run Tests

```bash
# Frontend unit tests
cd frontend && pnpm test

# Frontend E2E tests
cd frontend && pnpm test:e2e

# Backend tests
cd backend && uv run pytest

# Backend with coverage
cd backend && uv run pytest --cov=src
```

### Linting & Formatting

```bash
# Frontend
cd frontend
pnpm lint        # ESLint
pnpm format      # Prettier

# Backend
cd backend
uv run ruff check src  # Linting
uv run ruff format src # Formatting
```

### Generate Types from GraphQL

```bash
cd frontend
pnpm codegen  # Generates TypeScript types from schema
```

### Database Migrations

```bash
cd backend

# Create a new migration
uv run alembic revision --autogenerate -m "add_new_table"

# Apply migrations
uv run alembic upgrade head

# Rollback one migration
uv run alembic downgrade -1
```

### Reset Local Database

```bash
docker compose down -v  # Remove volumes
docker compose up -d    # Recreate containers
cd backend && uv run alembic upgrade head
```

---

## Project Structure Overview

```
tacwrite-genesis/
├── frontend/                 # React + Vite + TypeScript
│   ├── src/
│   │   ├── components/       # UI components
│   │   ├── hooks/            # Custom React hooks
│   │   ├── services/         # API clients, IndexedDB
│   │   ├── stores/           # Zustand state
│   │   └── lib/              # Utilities
│   └── tests/
├── backend/                  # FastAPI + Python
│   ├── src/
│   │   ├── api/              # GraphQL + REST endpoints
│   │   ├── models/           # Drizzle ORM models
│   │   ├── services/         # Business logic
│   │   └── workers/          # ARQ background workers
│   └── tests/
├── shared/                   # Shared types and schemas
├── specs/                    # Feature specifications
│   └── 001-genesis-core/
│       ├── spec.md
│       ├── plan.md
│       ├── research.md
│       ├── data-model.md
│       ├── quickstart.md     # This file
│       └── contracts/
└── docker-compose.yml
```

---

## IDE Setup

### VS Code Extensions

Install these extensions for the best development experience:

- **ESLint** (`dbaeumer.vscode-eslint`)
- **Prettier** (`esbenp.prettier-vscode`)
- **Python** (`ms-python.python`)
- **Pylance** (`ms-python.vscode-pylance`)
- **GraphQL** (`GraphQL.vscode-graphql`)
- **Tailwind CSS IntelliSense** (`bradlc.vscode-tailwindcss`)

### Recommended Settings

Add to `.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "[python]": {
    "editor.defaultFormatter": "charliermarsh.ruff"
  },
  "python.analysis.typeCheckingMode": "basic",
  "typescript.preferences.importModuleSpecifier": "relative"
}
```

---

## Troubleshooting

### "Connection refused" to PostgreSQL

Ensure Docker is running and the container is up:
```bash
docker compose ps
docker compose logs postgres
```

### Python package issues

Reset the virtual environment:
```bash
cd backend
rm -rf .venv
uv sync
```

### Frontend build errors

Clear caches and reinstall:
```bash
cd frontend
rm -rf node_modules .vite
pnpm install
```

### WebSocket connection fails

Check that the backend is running and CORS is configured:
```python
# backend/src/main.py
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## Next Steps

1. Read the [spec.md](./spec.md) to understand feature requirements
2. Review [data-model.md](./data-model.md) for database schema
3. Check [contracts/](./contracts/) for API specifications
4. Pick a task from [tasks.md](./tasks.md) (after Phase 2 generation)

---

**Happy coding!** 🚀
