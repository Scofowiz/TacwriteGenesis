# TacWrite Genesis

> AI-Powered Writing Assistant with Real-time Collaboration

TacWrite Genesis is a comprehensive writing platform that combines a powerful rich-text editor with AI-assisted writing features, real-time collaboration, and robust data persistence.

## ✨ Features

### Core Writing Experience
- **Rich Text Editor** - TipTap-based editor with full formatting support
- **Real-time Collaboration** - CRDT-based sync with Yjs for conflict-free editing
- **Auto-save** - 50ms debounce with triple-layer persistence (IndexedDB, WebSocket, PostgreSQL)
- **Version History** - Full revision history with one-click restore
- **Offline Support** - Service worker enables full offline functionality

### AI Integration
- **Multi-Provider Support** - OpenAI, Anthropic, and local Ollama integration
- **AI Writing Panel** - Chat interface, suggestions, and writing assistance
- **Smart Auto-Complete** - Context-aware text completion
- **Narrative Modes** - 16 specialized writing modes for different styles
- **Premium Writing Coach** - Style analysis and improvement suggestions

### Analytics & Insights
- **Writing Analytics** - Track words, time, and productivity metrics
- **Goal Tracking** - Set and monitor writing goals
- **Learning System** - Personalized tips based on writing patterns

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18.x or higher
- **Python** 3.11 or higher
- **PostgreSQL** 16.x with pgvector extension
- **Redis** 7.x (for caching and queues)
- **Docker** and **Docker Compose** (recommended)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/tacwrite-genesis.git
   cd tacwrite-genesis
   ```

2. **Start dependencies with Docker**
   ```bash
   docker-compose up -d postgres redis
   ```

3. **Setup backend**
   ```bash
   cd backend
   python -m venv .venv
   source .venv/bin/activate  # Windows: .venv\Scripts\activate
   pip install -r requirements.txt
   cp .env.example .env
   # Edit .env with your configuration
   alembic upgrade head
   ```

4. **Setup frontend**
   ```bash
   cd frontend
   npm install
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

5. **Start development servers**
   ```bash
   # Terminal 1: Backend
   cd backend && uvicorn src.main:app --reload --port 8000

   # Terminal 2: Frontend
   cd frontend && npm run dev
   ```

6. **Open the application**
   - Frontend: http://localhost:5173
   - API Docs: http://localhost:8000/docs
   - GraphQL: http://localhost:8000/graphql

## 📁 Project Structure

```
tacwrite-genesis/
├── frontend/                 # React + TypeScript frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── stores/          # Zustand state stores
│   │   ├── services/        # API and persistence services
│   │   ├── lib/             # Utility libraries
│   │   └── styles/          # CSS and themes
│   ├── public/              # Static assets
│   └── package.json
├── backend/                  # FastAPI + Python backend
│   ├── src/
│   │   ├── api/             # REST and GraphQL endpoints
│   │   ├── models/          # SQLAlchemy models
│   │   ├── services/        # Business logic
│   │   ├── middleware/      # Request middleware
│   │   └── lib/             # Utility libraries
│   ├── alembic/             # Database migrations
│   └── pyproject.toml
├── shared/                   # Shared types and schemas
├── specs/                    # Feature specifications
├── docker-compose.yml
└── README.md
```

## ⚙️ Configuration

### Environment Variables

#### Backend (.env)
```env
# Database
DATABASE_URL=postgresql+asyncpg://user:pass@localhost:5432/tacwrite

# Redis
REDIS_URL=redis://localhost:6379

# Security
JWT_SECRET=your-secret-key
ENCRYPTION_KEY=your-32-byte-encryption-key

# AI Providers (optional)
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
OLLAMA_HOST=http://localhost:11434
```

#### Frontend (.env.local)
```env
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
VITE_ENABLE_ANALYTICS=true
```

## 🛠️ Development

### Running Tests

```bash
# Backend tests
cd backend
pytest

# Frontend tests
cd frontend
npm test
```

### Code Quality

```bash
# Backend linting
cd backend && ruff check .

# Frontend linting
cd frontend && npm run lint

# Type checking
cd frontend && npm run typecheck
```

### Database Migrations

```bash
cd backend

# Create new migration
alembic revision --autogenerate -m "Description"

# Apply migrations
alembic upgrade head

# Rollback
alembic downgrade -1
```

## 📦 Deployment

### Docker Deployment

```bash
# Build images
docker-compose -f docker-compose.prod.yml build

# Deploy
docker-compose -f docker-compose.prod.yml up -d
```

### Manual Deployment

1. Build frontend: `cd frontend && npm run build`
2. Build backend: Configure production settings
3. Set up PostgreSQL with pgvector
4. Set up Redis
5. Configure reverse proxy (nginx/caddy)
6. Run with gunicorn/uvicorn

## 🔒 Security

- All API endpoints require JWT authentication
- Passwords hashed with bcrypt
- API keys encrypted with AES-256-GCM
- Content Security Policy headers
- Rate limiting on all endpoints
- Input sanitization for XSS prevention

## 📚 API Documentation

- **REST API**: http://localhost:8000/docs (Swagger UI)
- **GraphQL**: http://localhost:8000/graphql (GraphiQL)
- **OpenAPI Schema**: http://localhost:8000/openapi.json

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

## 🙏 Acknowledgments

- [TipTap](https://tiptap.dev/) - Rich text editor
- [Yjs](https://yjs.dev/) - CRDT implementation
- [FastAPI](https://fastapi.tiangolo.com/) - Backend framework
- [React](https://react.dev/) - Frontend framework
