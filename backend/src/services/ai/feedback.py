"""
Feedback Service (T112)

Service for storing and analyzing AI feedback.
"""

from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Optional
from enum import Enum
import logging

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_

from src.models.ai_session import AISession
from src.models.ai_message import AIMessage
from .session import FeedbackRating

logger = logging.getLogger(__name__)


@dataclass
class FeedbackSummary:
    """Summary of feedback for a period."""
    total_responses: int
    good_count: int
    ok_count: int
    poor_count: int
    declined_count: int
    applied_count: int
    
    @property
    def satisfaction_rate(self) -> float:
        """Calculate satisfaction rate (good + ok) / total."""
        if self.total_responses == 0:
            return 0.0
        return (self.good_count + self.ok_count) / self.total_responses
    
    @property
    def acceptance_rate(self) -> float:
        """Calculate acceptance rate (applied / total)."""
        if self.total_responses == 0:
            return 0.0
        return self.applied_count / self.total_responses
    
    def to_dict(self) -> dict:
        return {
            "total_responses": self.total_responses,
            "good_count": self.good_count,
            "ok_count": self.ok_count,
            "poor_count": self.poor_count,
            "declined_count": self.declined_count,
            "applied_count": self.applied_count,
            "satisfaction_rate": round(self.satisfaction_rate, 3),
            "acceptance_rate": round(self.acceptance_rate, 3),
        }


@dataclass
class ActionFeedbackStats:
    """Feedback stats for a specific action type."""
    action_type: str
    total_uses: int
    avg_quality: float
    satisfaction_rate: float
    feedback_breakdown: dict


class FeedbackService:
    """Service for managing and analyzing AI feedback."""
    
    async def get_user_feedback_summary(
        self,
        db: AsyncSession,
        user_id: str,
        days: int = 30,
    ) -> FeedbackSummary:
        """Get feedback summary for a user over a period."""
        since = datetime.utcnow() - timedelta(days=days)
        
        result = await db.execute(
            select(
                func.count(AIMessage.id).label("total"),
                func.sum(
                    func.case((AIMessage.feedback == "good", 1), else_=0)
                ).label("good"),
                func.sum(
                    func.case((AIMessage.feedback == "ok", 1), else_=0)
                ).label("ok"),
                func.sum(
                    func.case((AIMessage.feedback == "poor", 1), else_=0)
                ).label("poor"),
                func.sum(
                    func.case((AIMessage.feedback == "declined", 1), else_=0)
                ).label("declined"),
                func.sum(
                    func.case((AIMessage.applied == True, 1), else_=0)
                ).label("applied"),
            )
            .join(AISession)
            .where(
                and_(
                    AISession.user_id == user_id,
                    AIMessage.role == "assistant",
                    AIMessage.feedback.isnot(None),
                    AIMessage.created_at >= since,
                )
            )
        )
        
        row = result.one()
        
        return FeedbackSummary(
            total_responses=row.total or 0,
            good_count=row.good or 0,
            ok_count=row.ok or 0,
            poor_count=row.poor or 0,
            declined_count=row.declined or 0,
            applied_count=row.applied or 0,
        )
    
    async def get_action_stats(
        self,
        db: AsyncSession,
        user_id: str,
        days: int = 30,
    ) -> list[ActionFeedbackStats]:
        """Get feedback stats broken down by action type."""
        since = datetime.utcnow() - timedelta(days=days)
        
        result = await db.execute(
            select(
                AISession.action_type,
                func.count(AISession.id).label("total_uses"),
                func.avg(AISession.final_quality).label("avg_quality"),
                func.sum(
                    func.case((AIMessage.feedback == "good", 1), else_=0)
                ).label("good"),
                func.sum(
                    func.case((AIMessage.feedback == "ok", 1), else_=0)
                ).label("ok"),
                func.sum(
                    func.case((AIMessage.feedback == "poor", 1), else_=0)
                ).label("poor"),
                func.count(AIMessage.feedback).label("total_feedback"),
            )
            .join(AIMessage)
            .where(
                and_(
                    AISession.user_id == user_id,
                    AIMessage.role == "assistant",
                    AISession.created_at >= since,
                )
            )
            .group_by(AISession.action_type)
        )
        
        stats = []
        for row in result.all():
            total_feedback = row.total_feedback or 0
            good = row.good or 0
            ok = row.ok or 0
            
            satisfaction_rate = (
                (good + ok) / total_feedback
                if total_feedback > 0
                else 0.0
            )
            
            stats.append(ActionFeedbackStats(
                action_type=row.action_type,
                total_uses=row.total_uses,
                avg_quality=float(row.avg_quality or 0),
                satisfaction_rate=satisfaction_rate,
                feedback_breakdown={
                    "good": good,
                    "ok": ok,
                    "poor": row.poor or 0,
                },
            ))
        
        return stats
    
    async def get_quality_trend(
        self,
        db: AsyncSession,
        user_id: str,
        days: int = 30,
    ) -> list[dict]:
        """Get quality score trend over time."""
        since = datetime.utcnow() - timedelta(days=days)
        
        result = await db.execute(
            select(
                func.date(AISession.created_at).label("date"),
                func.avg(AISession.final_quality).label("avg_quality"),
                func.count(AISession.id).label("session_count"),
            )
            .where(
                and_(
                    AISession.user_id == user_id,
                    AISession.final_quality.isnot(None),
                    AISession.created_at >= since,
                )
            )
            .group_by(func.date(AISession.created_at))
            .order_by(func.date(AISession.created_at))
        )
        
        return [
            {
                "date": row.date.isoformat(),
                "avg_quality": float(row.avg_quality),
                "session_count": row.session_count,
            }
            for row in result.all()
        ]
    
    async def get_provider_performance(
        self,
        db: AsyncSession,
        user_id: str,
        days: int = 30,
    ) -> dict:
        """Get performance stats by provider."""
        since = datetime.utcnow() - timedelta(days=days)
        
        result = await db.execute(
            select(
                AISession.provider,
                func.count(AISession.id).label("session_count"),
                func.avg(AISession.final_quality).label("avg_quality"),
                func.avg(AISession.total_latency_ms).label("avg_latency"),
                func.sum(AISession.total_tokens).label("total_tokens"),
            )
            .where(
                and_(
                    AISession.user_id == user_id,
                    AISession.provider.isnot(None),
                    AISession.created_at >= since,
                )
            )
            .group_by(AISession.provider)
        )
        
        providers = {}
        for row in result.all():
            providers[row.provider] = {
                "session_count": row.session_count,
                "avg_quality": float(row.avg_quality or 0),
                "avg_latency_ms": float(row.avg_latency or 0),
                "total_tokens": row.total_tokens or 0,
            }
        
        return providers
    
    async def identify_improvement_areas(
        self,
        db: AsyncSession,
        user_id: str,
    ) -> list[dict]:
        """Identify areas where AI performance could improve."""
        # Get recent poor feedback
        result = await db.execute(
            select(
                AISession.action_type,
                func.count(AIMessage.id).label("poor_count"),
            )
            .join(AIMessage)
            .where(
                and_(
                    AISession.user_id == user_id,
                    AIMessage.feedback == "poor",
                    AIMessage.created_at >= datetime.utcnow() - timedelta(days=14),
                )
            )
            .group_by(AISession.action_type)
            .having(func.count(AIMessage.id) >= 2)
            .order_by(func.count(AIMessage.id).desc())
            .limit(5)
        )
        
        return [
            {
                "action_type": row.action_type,
                "poor_feedback_count": row.poor_count,
                "recommendation": f"Consider adjusting prompts for '{row.action_type}' action",
            }
            for row in result.all()
        ]


# Global feedback service instance
feedback_service = FeedbackService()
