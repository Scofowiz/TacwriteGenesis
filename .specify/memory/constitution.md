<!--
SYNC IMPACT REPORT
==================
Version Change: 1.0.0 → 2.0.0
Change Type: MAJOR - Added user sovereignty and ORACLE principles
Modified Principles:
  - Added VI. User Sovereignty & Data Safety (zero data loss mandate)
  - Added VII. Intelligent Infrastructure (hidden complexity, superior service)
  - Added VIII. Contextual Intelligence & ORACLE (pattern recognition, empathetic assistance)
Added Sections:
  - Core Principles (8 principles total, 3 new)
  - Technical Standards (enhanced with data safety requirements)
  - Development Workflow (enhanced with new compliance gates)
  - Governance (unchanged)
Templates Requiring Updates:
  ✅ plan-template.md - Add data safety and ORACLE capability gates
  ✅ spec-template.md - Include data persistence and pattern tracking requirements
  ✅ tasks-template.md - Add data safety verification tasks
Follow-up TODOs:
  - Design ORACLE pattern recognition system
  - Implement comprehensive auto-save and versioning
  - Create empathetic intervention framework
-->

# TacWrite Constitution

## Core Principles

### I. Quality-First Development (NON-NEGOTIABLE)

Every AI interaction MUST pass through a mandatory quality iteration loop:
1. **Generate**: Initial LLM response
2. **Evaluate**: Score against quality metrics (readability, coherence, task completion)
3. **Iterate**: If score < threshold, regenerate with feedback (max 3 iterations)
4. **Deliver**: Return best result with improvement metadata

**Rationale**: TacWrite's core value proposition is delivering superior AI-generated content. Quality iteration ensures consistency and measurable improvement over raw LLM outputs, distinguishing TacWrite from basic AI writing tools.

### II. User-Centric Design

All features MUST be designed with explicit user scenarios and acceptance criteria:
- User stories with prioritization (P1/P2/P3) defining independent, testable journeys
- Each story MUST deliver standalone value (MVP slicing)
- Clear acceptance scenarios using Given-When-Then format
- Edge cases explicitly documented and handled

**Rationale**: User-centric design ensures features solve real problems and can be validated through testing. This prevents feature creep and maintains focus on delivering measurable user value.

### III. LLM Provider Independence

The system MUST support multiple LLM providers through a unified abstraction layer:
- Pluggable provider interface (OpenAI, Anthropic, Groq, local models)
- Consistent request/response format across providers
- Provider-specific configuration isolated from business logic
- Graceful degradation when providers unavailable

**Rationale**: Provider lock-in creates technical debt and limits flexibility. Independence allows cost optimization, feature comparison, and resilience against provider outages or policy changes.

### IV. Modular Architecture

Code MUST be organized into self-contained, independently testable modules:
- Clear separation between frontend (React/Vite) and backend (FastAPI/Python)
- Feature-based organization with explicit contracts between modules
- Shared types and schemas prevent interface mismatches
- Database layer abstraction (Drizzle ORM) isolates persistence logic

**Rationale**: Modular architecture enables parallel development, easier testing, and maintainability. Changes to one module should not cascade to unrelated modules, reducing regression risk.

### V. Incremental Development & Testing

Features MUST be developed incrementally with continuous validation:
- Foundation phase MUST complete before user story implementation
- Each user story implemented and tested independently
- Test-driven approach: write tests, ensure failure, implement, verify success
- Progress tracked through structured task lists with explicit dependencies

**Rationale**: Incremental development reduces integration risk and provides early feedback. Independent story implementation enables faster delivery of MVP features and easier rollback of problematic changes.

### VI. User Sovereignty & Data Safety (NON-NEGOTIABLE)

The user's work is sacred and MUST be protected with absolute certainty:
- **Zero Data Loss Mandate**: Not a single character may be lost under any circumstances
- **Continuous Auto-Save**: Every keystroke tracked, saved, and versioned immediately
- **Complete Version History**: Full revision history with ability to restore any previous state
- **Offline Resilience**: Work continues and is preserved even without network connectivity
- **User Ownership**: Users retain complete control and ownership of all their content
- **Privacy by Design**: User data never used for training or shared without explicit consent

**Rationale**: Writers invest tremendous emotional and intellectual energy into their work. Loss of even a single sentence can be devastating. TacWrite must be the most trustworthy writing tool ever created, where writers never fear losing their work. User sovereignty means the user is always in control, always protected, always respected.

### VII. Intelligent Infrastructure (NON-NEGOTIABLE)

Backend sophistication MUST remain invisible while delivering flawless service:
- **Hidden Complexity**: All infrastructure complexity serves simplicity—users see none of it
- **"It Just Works"**: The only acceptable user experience; no excuses, no compromises
- **Invisible Operations**: Data persistence, syncing, backup, optimization happen transparently
- **Self-Healing Systems**: Automatic recovery from any failure without user awareness or intervention
- **Proactive Excellence**: System monitors itself, predicts problems, fixes issues before users notice
- **Performance Optimization**: Continuous background tuning of storage, retrieval, and operations
- **Seamless Experience**: Users think only about their writing, never about technology

**Philosophy**: Infrastructure excellence is measured by its invisibility. Like electricity powering a home, or water flowing from a tap—superior infrastructure is infrastructure you never think about. When technology demands attention, it has failed. TacWrite's backend must be so sophisticated, so reliable, so proactive that it becomes completely transparent. Writers should feel supported by magic, not burdened by machinery.

**Rationale**: Writers are artists, not system administrators. Every moment spent thinking about technical details is a moment stolen from creative work. True service excellence means the user never encounters the complexity required to deliver it.

### VIII. Contextual Intelligence & ORACLE (NON-NEGOTIABLE)

The AI MUST have deep contextual awareness to provide truly helpful assistance:
- **Complete Context Access**: AI has read-only access to all document history, patterns, and behavior
- **Pattern Recognition**: Detects writing patterns, struggles, repeated attempts, deletions
- **Behavioral Analysis**: Recognizes when a writer is stuck, frustrated, or in flow state
- **ORACLE Mode**: Empathetic writing assistant that observes, understands, and offers help
- **Non-Intrusive Intervention**: Suggestions offered gently, never forced or judgmental
- **Privacy Respect**: All analysis happens locally; patterns never leave user's control

**ORACLE Capabilities**:
- Recognizes repeated page starts/deletions (e.g., "page 45 started 316 times")
- Detects friction points (same 3 paragraphs written and deleted repeatedly)
- Offers empathetic support: "May I assist in exploring the ideas you're having about this page? I see friction and would be happy to explore what that friction is—no judgment, just here to help."
- Understands context: genre, tone, character arcs, plot threads, thematic elements
- Provides intelligent suggestions based on writer's history and goals

**Rationale**: The best writing assistance comes from understanding the full context of a writer's journey. ORACLE isn't just an AI tool—it's a compassionate, observant companion that recognizes struggle and offers help without judgment. By having access to all data (with user consent and control), ORACLE can provide insights no other tool can match.

## Technical Standards

### Performance Requirements
- Page load: < 3 seconds
- API response (non-LLM): < 200ms
- LLM streaming start: < 500ms
- Concurrent users supported: 100+
- Auto-save latency: < 50ms (imperceptible to user)

### Reliability Requirements
- Uptime target: 99.9%
- Auto-save: continuous (every keystroke captured with intelligent debouncing)
- Version snapshots: every 30 seconds with full revision history
- Data persistence: zero data loss tolerance (NON-NEGOTIABLE)
- Multiple backup layers: local storage, cloud sync, version control
- Offline mode: full functionality without network connectivity
- Error handling: graceful degradation with user-friendly messages
- Recovery mechanisms: automatic crash recovery with complete work preservation

### Security Requirements
- HTTPS only for all connections
- Password hashing with bcrypt (minimum 10 rounds)
- Rate limiting on AI endpoints to prevent abuse
- Input sanitization for all user-provided content
- Environment variables for all secrets (never committed to repository)
- End-to-end encryption for user data at rest and in transit
- User data isolation: complete separation between user accounts
- Privacy controls: granular user control over data access and AI features
- No unauthorized data usage: user content never used for training without explicit opt-in

### Code Quality Standards
- TypeScript strict mode enabled
- Consistent code formatting (Prettier/ESLint)
- Comprehensive error handling with typed exceptions
- Logging at appropriate levels (debug, info, warn, error)
- Documentation for all public APIs and complex logic

## Development Workflow

### Feature Development Process
1. **Specification**: Create detailed spec with user stories and acceptance criteria
2. **Planning**: Technical design with constitution compliance check
3. **Research**: Investigation phase for unknowns or technical decisions
4. **Implementation**: Incremental development following task list
5. **Testing**: Contract, integration, and user acceptance testing
6. **Review**: Code review verifying constitution compliance
7. **Deployment**: Staged rollout with monitoring

### Constitution Compliance Gates
All features MUST pass these gates:
- **Quality Gate**: Does it include quality iteration loop?
- **Testability Gate**: Are user stories independently testable?
- **Modularity Gate**: Does it maintain clear module boundaries?
- **Security Gate**: Are security requirements addressed?
- **Performance Gate**: Will it meet performance targets?
- **Data Safety Gate**: Does it guarantee zero data loss and continuous preservation?
- **Privacy Gate**: Does it respect user sovereignty and data ownership?
- **Context Gate**: Does it provide AI with necessary context while respecting privacy?
- **ORACLE Gate**: Does it enable empathetic, pattern-aware assistance?

### Version Control Standards
- Feature branches named: `###-feature-name` (e.g., `001-genesis-core`)
- Atomic commits with clear messages
- Pull requests include: spec reference, testing evidence, constitution compliance statement
- Main branch always deployable

## Governance

This constitution supersedes all other development practices and guidelines. All team members, AI agents, and contributors MUST adhere to these principles.

### Amendment Process
1. Propose amendment with rationale and impact analysis
2. Review against project goals and existing features
3. Update constitution with version bump:
   - **MAJOR**: Backward incompatible changes, principle removal/redefinition
   - **MINOR**: New principles or materially expanded guidance
   - **PATCH**: Clarifications, wording improvements, non-semantic fixes
4. Update all dependent templates and documentation
5. Communicate changes to all stakeholders

### Compliance Review
- All pull requests MUST include constitution compliance verification
- Complexity or deviations MUST be explicitly justified
- Periodic audits to ensure ongoing compliance
- Constitution violations MUST be addressed before merge

### Living Document
This constitution is a living document that evolves with project needs. Regular reviews ensure it remains relevant and practical while maintaining core principles.

**Version**: 2.0.0 | **Ratified**: 2026-01-16 | **Last Amended**: 2026-01-17
