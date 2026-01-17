"""Database models package.

This package contains SQLAlchemy ORM models for:
- User: User accounts and authentication
- Document: Writing documents with metadata
- DocumentVersion: Version history with CRDT states
- AISession: AI conversation sessions (BYoK)
- AIMessage: AI messages and suggestions
- AnalyticsEvent: User behavior and system metrics
"""

from .user import User, UserStatus, UserRole, AuthProvider
from .document import Document, DocumentStatus, DocumentVisibility, DocumentType
from .version import DocumentVersion
from .ai_session import AISession
from .ai_message import AIMessage, AIMessageRole, AIInteractionType, SuggestionStatus
from .analytics_event import AnalyticsEvent, EventCategory

__all__ = [
    # User
    "User",
    "UserStatus",
    "UserRole",
    "AuthProvider",
    # Document
    "Document",
    "DocumentStatus",
    "DocumentVisibility",
    "DocumentType",
    # Version
    "DocumentVersion",
    # AI Session
    "AISession",
    # AI Message
    "AIMessage",
    "AIMessageRole",
    "AIInteractionType",
    "SuggestionStatus",
    # Analytics
    "AnalyticsEvent",
    "EventCategory",
]
