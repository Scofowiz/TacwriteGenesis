"""
AI Session Tracking (T099)

Tracks AI sessions, messages, and feedback for analytics and improvement.
Stores session history in the database for user review.
"""

from dataclasses import dataclass, field
from datetime import datetime
from typing import Optional, Any
from enum import Enum
from uuid import uuid4
import logging

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update

from src.models.ai_session import AISession as AISessionModel
from src.models.ai_message import AIMessage as AIMessageModel

logger = logging.getLogger(__name__)


class SessionStatus(str, Enum):
    """Status of an AI session."""
    ACTIVE = "active"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    FAILED = "failed"


class MessageRole(str, Enum):
    """Role of a message in a session."""
    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"


class FeedbackRating(str, Enum):
    """User feedback rating."""
    GOOD = "good"
    OK = "ok"
    POOR = "poor"
    DECLINED = "declined"


@dataclass
class SessionMessage:
    """A message in an AI session."""
    id: str
    role: MessageRole
    content: str
    created_at: datetime
    metadata: dict = field(default_factory=dict)
    
    # For AI responses
    model: Optional[str] = None
    tokens_used: int = 0
    latency_ms: float = 0.0
    quality_score: Optional[float] = None
    
    # Feedback
    feedback: Optional[FeedbackRating] = None
    applied: bool = False


@dataclass
class Session:
    """An AI session tracking conversation and actions."""
    id: str
    user_id: str
    document_id: Optional[str]
    action_type: str
    status: SessionStatus
    created_at: datetime
    updated_at: datetime
    
    # Messages
    messages: list[SessionMessage] = field(default_factory=list)
    
    # Stats
    total_tokens: int = 0
    total_latency_ms: float = 0.0
    iterations_count: int = 0
    
    # Quality
    initial_quality: Optional[float] = None
    final_quality: Optional[float] = None
    
    # Provider info
    provider: Optional[str] = None
    model: Optional[str] = None
    
    def to_dict(self) -> dict:
        """Convert to dictionary."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "document_id": self.document_id,
            "action_type": self.action_type,
            "status": self.status.value,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "messages": [
                {
                    "id": m.id,
                    "role": m.role.value,
                    "content": m.content[:100] + "..." if len(m.content) > 100 else m.content,
                    "created_at": m.created_at.isoformat(),
                    "model": m.model,
                    "quality_score": m.quality_score,
                    "feedback": m.feedback.value if m.feedback else None,
                    "applied": m.applied,
                }
                for m in self.messages
            ],
            "total_tokens": self.total_tokens,
            "total_latency_ms": self.total_latency_ms,
            "iterations_count": self.iterations_count,
            "initial_quality": self.initial_quality,
            "final_quality": self.final_quality,
            "provider": self.provider,
            "model": self.model,
        }


class SessionManager:
    """Manages AI sessions and message tracking."""
    
    def __init__(self):
        self._active_sessions: dict[str, Session] = {}
    
    async def create_session(
        self,
        db: AsyncSession,
        user_id: str,
        action_type: str,
        document_id: Optional[str] = None,
        provider: Optional[str] = None,
        model: Optional[str] = None,
    ) -> Session:
        """Create a new AI session."""
        now = datetime.utcnow()
        session_id = str(uuid4())
        
        # Create database record
        db_session = AISessionModel(
            id=session_id,
            user_id=user_id,
            document_id=document_id,
            action_type=action_type,
            status=SessionStatus.ACTIVE.value,
            provider=provider,
            model=model,
            created_at=now,
            updated_at=now,
        )
        
        db.add(db_session)
        await db.commit()
        
        # Create in-memory session
        session = Session(
            id=session_id,
            user_id=user_id,
            document_id=document_id,
            action_type=action_type,
            status=SessionStatus.ACTIVE,
            created_at=now,
            updated_at=now,
            provider=provider,
            model=model,
        )
        
        self._active_sessions[session_id] = session
        
        logger.info(f"Created AI session {session_id} for user {user_id}")
        return session
    
    async def add_message(
        self,
        db: AsyncSession,
        session_id: str,
        role: MessageRole,
        content: str,
        model: Optional[str] = None,
        tokens_used: int = 0,
        latency_ms: float = 0.0,
        quality_score: Optional[float] = None,
        metadata: Optional[dict] = None,
    ) -> SessionMessage:
        """Add a message to a session."""
        now = datetime.utcnow()
        message_id = str(uuid4())
        
        # Create database record
        db_message = AIMessageModel(
            id=message_id,
            session_id=session_id,
            role=role.value,
            content=content,
            model=model,
            tokens_used=tokens_used,
            latency_ms=latency_ms,
            quality_score=quality_score,
            metadata=metadata or {},
            created_at=now,
        )
        
        db.add(db_message)
        
        # Update session stats
        await db.execute(
            update(AISessionModel)
            .where(AISessionModel.id == session_id)
            .values(
                updated_at=now,
                total_tokens=AISessionModel.total_tokens + tokens_used,
                total_latency_ms=AISessionModel.total_latency_ms + latency_ms,
            )
        )
        
        await db.commit()
        
        # Update in-memory session
        message = SessionMessage(
            id=message_id,
            role=role,
            content=content,
            created_at=now,
            metadata=metadata or {},
            model=model,
            tokens_used=tokens_used,
            latency_ms=latency_ms,
            quality_score=quality_score,
        )
        
        if session_id in self._active_sessions:
            self._active_sessions[session_id].messages.append(message)
            self._active_sessions[session_id].total_tokens += tokens_used
            self._active_sessions[session_id].total_latency_ms += latency_ms
        
        return message
    
    async def record_feedback(
        self,
        db: AsyncSession,
        session_id: str,
        message_id: str,
        feedback: FeedbackRating,
        applied: bool = False,
    ) -> None:
        """Record user feedback for a message."""
        await db.execute(
            update(AIMessageModel)
            .where(AIMessageModel.id == message_id)
            .values(
                feedback=feedback.value,
                applied=applied,
            )
        )
        
        await db.commit()
        
        # Update in-memory
        if session_id in self._active_sessions:
            for msg in self._active_sessions[session_id].messages:
                if msg.id == message_id:
                    msg.feedback = feedback
                    msg.applied = applied
                    break
        
        logger.info(f"Recorded feedback {feedback.value} for message {message_id}")
    
    async def complete_session(
        self,
        db: AsyncSession,
        session_id: str,
        status: SessionStatus = SessionStatus.COMPLETED,
        final_quality: Optional[float] = None,
    ) -> None:
        """Complete an AI session."""
        now = datetime.utcnow()
        
        await db.execute(
            update(AISessionModel)
            .where(AISessionModel.id == session_id)
            .values(
                status=status.value,
                final_quality=final_quality,
                updated_at=now,
            )
        )
        
        await db.commit()
        
        # Remove from active sessions
        if session_id in self._active_sessions:
            self._active_sessions[session_id].status = status
            self._active_sessions[session_id].final_quality = final_quality
            del self._active_sessions[session_id]
        
        logger.info(f"Completed session {session_id} with status {status.value}")
    
    async def get_session(
        self,
        db: AsyncSession,
        session_id: str,
    ) -> Optional[Session]:
        """Get a session by ID."""
        # Check in-memory first
        if session_id in self._active_sessions:
            return self._active_sessions[session_id]
        
        # Load from database
        result = await db.execute(
            select(AISessionModel).where(AISessionModel.id == session_id)
        )
        db_session = result.scalar_one_or_none()
        
        if not db_session:
            return None
        
        # Load messages
        messages_result = await db.execute(
            select(AIMessageModel)
            .where(AIMessageModel.session_id == session_id)
            .order_by(AIMessageModel.created_at)
        )
        db_messages = messages_result.scalars().all()
        
        messages = [
            SessionMessage(
                id=m.id,
                role=MessageRole(m.role),
                content=m.content,
                created_at=m.created_at,
                metadata=m.metadata or {},
                model=m.model,
                tokens_used=m.tokens_used or 0,
                latency_ms=m.latency_ms or 0.0,
                quality_score=m.quality_score,
                feedback=FeedbackRating(m.feedback) if m.feedback else None,
                applied=m.applied or False,
            )
            for m in db_messages
        ]
        
        return Session(
            id=db_session.id,
            user_id=db_session.user_id,
            document_id=db_session.document_id,
            action_type=db_session.action_type,
            status=SessionStatus(db_session.status),
            created_at=db_session.created_at,
            updated_at=db_session.updated_at,
            messages=messages,
            total_tokens=db_session.total_tokens or 0,
            total_latency_ms=db_session.total_latency_ms or 0.0,
            iterations_count=db_session.iterations_count or 0,
            initial_quality=db_session.initial_quality,
            final_quality=db_session.final_quality,
            provider=db_session.provider,
            model=db_session.model,
        )
    
    async def get_user_sessions(
        self,
        db: AsyncSession,
        user_id: str,
        limit: int = 50,
        offset: int = 0,
    ) -> list[Session]:
        """Get sessions for a user."""
        result = await db.execute(
            select(AISessionModel)
            .where(AISessionModel.user_id == user_id)
            .order_by(AISessionModel.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        
        sessions = []
        for db_session in result.scalars().all():
            session = Session(
                id=db_session.id,
                user_id=db_session.user_id,
                document_id=db_session.document_id,
                action_type=db_session.action_type,
                status=SessionStatus(db_session.status),
                created_at=db_session.created_at,
                updated_at=db_session.updated_at,
                total_tokens=db_session.total_tokens or 0,
                total_latency_ms=db_session.total_latency_ms or 0.0,
                initial_quality=db_session.initial_quality,
                final_quality=db_session.final_quality,
                provider=db_session.provider,
                model=db_session.model,
            )
            sessions.append(session)
        
        return sessions
    
    async def get_session_stats(
        self,
        db: AsyncSession,
        user_id: str,
    ) -> dict:
        """Get aggregate stats for a user's AI sessions."""
        from sqlalchemy import func
        
        result = await db.execute(
            select(
                func.count(AISessionModel.id).label("total_sessions"),
                func.sum(AISessionModel.total_tokens).label("total_tokens"),
                func.avg(AISessionModel.final_quality).label("avg_quality"),
            )
            .where(AISessionModel.user_id == user_id)
        )
        
        row = result.one()
        
        # Get feedback counts
        feedback_result = await db.execute(
            select(
                AIMessageModel.feedback,
                func.count(AIMessageModel.id).label("count"),
            )
            .join(AISessionModel)
            .where(AISessionModel.user_id == user_id)
            .where(AIMessageModel.feedback.isnot(None))
            .group_by(AIMessageModel.feedback)
        )
        
        feedback_counts = {r.feedback: r.count for r in feedback_result.all()}
        
        return {
            "total_sessions": row.total_sessions or 0,
            "total_tokens": row.total_tokens or 0,
            "avg_quality": float(row.avg_quality or 0),
            "feedback": feedback_counts,
        }


# Global session manager
session_manager = SessionManager()
