"""
AI GraphQL Resolver (T111)

GraphQL resolvers for AI feedback and session management.
"""

import strawberry
from strawberry.types import Info
from typing import Optional, List
from datetime import datetime
from enum import Enum

from src.middleware.auth import get_current_user_from_info
from src.services.ai.session import (
    session_manager,
    FeedbackRating as SessionFeedbackRating,
    SessionStatus,
)


@strawberry.enum
class FeedbackRating(Enum):
    GOOD = "good"
    OK = "ok"
    POOR = "poor"
    DECLINED = "declined"


@strawberry.type
class AIMessage:
    id: str
    role: str
    content: str
    model: Optional[str]
    tokens_used: int
    latency_ms: float
    quality_score: Optional[float]
    feedback: Optional[str]
    applied: bool
    created_at: datetime


@strawberry.type
class AISession:
    id: str
    user_id: str
    document_id: Optional[str]
    action_type: str
    status: str
    total_tokens: int
    total_latency_ms: float
    initial_quality: Optional[float]
    final_quality: Optional[float]
    provider: Optional[str]
    model: Optional[str]
    created_at: datetime
    updated_at: datetime
    messages: List[AIMessage]


@strawberry.type
class AIStats:
    total_sessions: int
    total_tokens: int
    avg_quality: float
    feedback_good: int
    feedback_ok: int
    feedback_poor: int
    feedback_declined: int


@strawberry.type
class FeedbackResult:
    success: bool
    message: str


@strawberry.type
class AIQuery:
    @strawberry.field
    async def ai_session(self, info: Info, session_id: str) -> Optional[AISession]:
        """Get a specific AI session with messages."""
        user = await get_current_user_from_info(info)
        db = info.context["db"]
        
        session = await session_manager.get_session(db, session_id)
        
        if not session or session.user_id != user.id:
            return None
        
        return AISession(
            id=session.id,
            user_id=session.user_id,
            document_id=session.document_id,
            action_type=session.action_type,
            status=session.status.value,
            total_tokens=session.total_tokens,
            total_latency_ms=session.total_latency_ms,
            initial_quality=session.initial_quality,
            final_quality=session.final_quality,
            provider=session.provider,
            model=session.model,
            created_at=session.created_at,
            updated_at=session.updated_at,
            messages=[
                AIMessage(
                    id=m.id,
                    role=m.role.value,
                    content=m.content,
                    model=m.model,
                    tokens_used=m.tokens_used,
                    latency_ms=m.latency_ms,
                    quality_score=m.quality_score,
                    feedback=m.feedback.value if m.feedback else None,
                    applied=m.applied,
                    created_at=m.created_at,
                )
                for m in session.messages
            ],
        )
    
    @strawberry.field
    async def ai_sessions(
        self,
        info: Info,
        limit: int = 20,
        offset: int = 0,
    ) -> List[AISession]:
        """Get user's AI session history."""
        user = await get_current_user_from_info(info)
        db = info.context["db"]
        
        sessions = await session_manager.get_user_sessions(
            db=db,
            user_id=user.id,
            limit=limit,
            offset=offset,
        )
        
        return [
            AISession(
                id=s.id,
                user_id=s.user_id,
                document_id=s.document_id,
                action_type=s.action_type,
                status=s.status.value,
                total_tokens=s.total_tokens,
                total_latency_ms=s.total_latency_ms,
                initial_quality=s.initial_quality,
                final_quality=s.final_quality,
                provider=s.provider,
                model=s.model,
                created_at=s.created_at,
                updated_at=s.updated_at,
                messages=[],  # Don't include messages in list view
            )
            for s in sessions
        ]
    
    @strawberry.field
    async def ai_stats(self, info: Info) -> AIStats:
        """Get user's AI usage statistics."""
        user = await get_current_user_from_info(info)
        db = info.context["db"]
        
        stats = await session_manager.get_session_stats(db, user.id)
        
        return AIStats(
            total_sessions=stats["total_sessions"],
            total_tokens=stats["total_tokens"],
            avg_quality=stats["avg_quality"],
            feedback_good=stats["feedback"].get("good", 0),
            feedback_ok=stats["feedback"].get("ok", 0),
            feedback_poor=stats["feedback"].get("poor", 0),
            feedback_declined=stats["feedback"].get("declined", 0),
        )


@strawberry.type
class AIMutation:
    @strawberry.mutation
    async def submit_ai_feedback(
        self,
        info: Info,
        session_id: str,
        message_id: str,
        rating: FeedbackRating,
        applied: bool = False,
    ) -> FeedbackResult:
        """Submit feedback for an AI message."""
        user = await get_current_user_from_info(info)
        db = info.context["db"]
        
        # Verify session belongs to user
        session = await session_manager.get_session(db, session_id)
        
        if not session:
            return FeedbackResult(success=False, message="Session not found")
        
        if session.user_id != user.id:
            return FeedbackResult(success=False, message="Unauthorized")
        
        # Convert rating
        feedback_rating = SessionFeedbackRating(rating.value)
        
        await session_manager.record_feedback(
            db=db,
            session_id=session_id,
            message_id=message_id,
            feedback=feedback_rating,
            applied=applied,
        )
        
        return FeedbackResult(success=True, message="Feedback recorded")
    
    @strawberry.mutation
    async def cancel_ai_session(
        self,
        info: Info,
        session_id: str,
    ) -> FeedbackResult:
        """Cancel an active AI session."""
        user = await get_current_user_from_info(info)
        db = info.context["db"]
        
        session = await session_manager.get_session(db, session_id)
        
        if not session:
            return FeedbackResult(success=False, message="Session not found")
        
        if session.user_id != user.id:
            return FeedbackResult(success=False, message="Unauthorized")
        
        await session_manager.complete_session(
            db=db,
            session_id=session_id,
            status=SessionStatus.CANCELLED,
        )
        
        return FeedbackResult(success=True, message="Session cancelled")


# Export for schema
ai_query = AIQuery
ai_mutation = AIMutation
