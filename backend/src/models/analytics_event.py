"""Analytics event model for user behavior tracking."""

from datetime import datetime
from enum import Enum
from typing import TYPE_CHECKING
from uuid import uuid4

from sqlalchemy import DateTime, Float, Index, Integer, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from ..db.config import Base


class EventCategory(str, Enum):
    """Analytics event category."""
    EDITOR = "editor"
    DOCUMENT = "document"
    AI = "ai"
    SYNC = "sync"
    AUTH = "auth"
    NAVIGATION = "navigation"
    ERROR = "error"
    PERFORMANCE = "performance"


class AnalyticsEvent(Base):
    """Analytics event for user behavior and system metrics tracking."""

    __tablename__ = "analytics_events"

    # Primary key
    id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        primary_key=True,
        default=lambda: str(uuid4()),
    )

    # User association (nullable for anonymous events)
    user_id: Mapped[str | None] = mapped_column(
        UUID(as_uuid=False),
        nullable=True,
        index=True,
    )

    # Session tracking
    session_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    device_id: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Event classification
    category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    action: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    label: Mapped[str | None] = mapped_column(String(200), nullable=True)

    # Event value (for numeric metrics)
    value: Mapped[float | None] = mapped_column(Float, nullable=True)
    value_int: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # Context
    document_id: Mapped[str | None] = mapped_column(
        UUID(as_uuid=False),
        nullable=True,
        index=True,
    )

    # Extended properties (JSONB for flexibility)
    properties: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
        server_default="{}",
    )

    # Device/browser info
    user_agent: Mapped[str | None] = mapped_column(String(500), nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)  # IPv6 compatible

    # Performance metrics
    duration_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # Timestamp with BRIN index for efficient time-range queries
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        index=True,
    )

    # Indexes optimized for analytics queries
    __table_args__ = (
        Index("ix_analytics_user_category", "user_id", "category"),
        Index("ix_analytics_category_action", "category", "action"),
        Index("ix_analytics_session", "session_id", postgresql_where="session_id IS NOT NULL"),
        # BRIN index for time-range queries (replaces TimescaleDB)
        Index("brin_analytics_created_at", "created_at", postgresql_using="brin"),
        # GIN index for JSONB properties queries
        Index("ix_analytics_properties", "properties", postgresql_using="gin"),
    )

    def __repr__(self) -> str:
        return f"<AnalyticsEvent id={self.id} category={self.category} action={self.action}>"

    @classmethod
    def track(
        cls,
        category: str | EventCategory,
        action: str,
        user_id: str | None = None,
        document_id: str | None = None,
        label: str | None = None,
        value: float | None = None,
        properties: dict | None = None,
        session_id: str | None = None,
        device_id: str | None = None,
        duration_ms: int | None = None,
    ) -> "AnalyticsEvent":
        """Create a new analytics event.

        Args:
            category: Event category (editor, document, ai, etc.)
            action: Specific action (click, save, generate, etc.)
            user_id: Optional user ID
            document_id: Optional document context
            label: Optional additional label
            value: Optional numeric value
            properties: Optional extended properties
            session_id: Optional browser session ID
            device_id: Optional device identifier
            duration_ms: Optional duration in milliseconds

        Returns:
            New AnalyticsEvent instance (not yet persisted).
        """
        if isinstance(category, EventCategory):
            category = category.value

        return cls(
            category=category,
            action=action,
            user_id=user_id,
            document_id=document_id,
            label=label,
            value=value,
            properties=properties or {},
            session_id=session_id,
            device_id=device_id,
            duration_ms=duration_ms,
        )

    # Common event factory methods
    @classmethod
    def editor_event(
        cls,
        action: str,
        user_id: str,
        document_id: str,
        **kwargs,
    ) -> "AnalyticsEvent":
        """Create an editor-related event."""
        return cls.track(
            category=EventCategory.EDITOR,
            action=action,
            user_id=user_id,
            document_id=document_id,
            **kwargs,
        )

    @classmethod
    def ai_event(
        cls,
        action: str,
        user_id: str,
        provider: str,
        model: str,
        tokens_used: int | None = None,
        **kwargs,
    ) -> "AnalyticsEvent":
        """Create an AI-related event."""
        properties = kwargs.pop("properties", {})
        properties.update({
            "provider": provider,
            "model": model,
            "tokens_used": tokens_used,
        })
        return cls.track(
            category=EventCategory.AI,
            action=action,
            user_id=user_id,
            value=tokens_used,
            properties=properties,
            **kwargs,
        )

    @classmethod
    def sync_event(
        cls,
        action: str,
        user_id: str,
        document_id: str | None = None,
        success: bool = True,
        **kwargs,
    ) -> "AnalyticsEvent":
        """Create a sync-related event."""
        properties = kwargs.pop("properties", {})
        properties["success"] = success
        return cls.track(
            category=EventCategory.SYNC,
            action=action,
            user_id=user_id,
            document_id=document_id,
            properties=properties,
            **kwargs,
        )

    @classmethod
    def error_event(
        cls,
        error_type: str,
        error_message: str,
        user_id: str | None = None,
        **kwargs,
    ) -> "AnalyticsEvent":
        """Create an error event."""
        properties = kwargs.pop("properties", {})
        properties.update({
            "error_type": error_type,
            "error_message": error_message,
        })
        return cls.track(
            category=EventCategory.ERROR,
            action=error_type,
            user_id=user_id,
            label=error_message[:200] if error_message else None,
            properties=properties,
            **kwargs,
        )
