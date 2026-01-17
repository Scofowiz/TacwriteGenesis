"""AI Message model for individual messages in AI sessions."""

from datetime import datetime
from enum import Enum
from typing import TYPE_CHECKING
from uuid import uuid4

from sqlalchemy import DateTime, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from ..db.config import Base

if TYPE_CHECKING:
    from .ai_session import AISession


class AIMessageRole(str, Enum):
    """Message role in conversation."""
    SYSTEM = "system"
    USER = "user"
    ASSISTANT = "assistant"


class AIInteractionType(str, Enum):
    """Type of AI interaction."""
    CHAT = "chat"
    INLINE_SUGGESTION = "inline_suggestion"
    REWRITE = "rewrite"
    EXPAND = "expand"
    SUMMARIZE = "summarize"
    GRAMMAR_CHECK = "grammar_check"
    TONE_CHANGE = "tone_change"
    TRANSLATION = "translation"


class SuggestionStatus(str, Enum):
    """Status of AI suggestion."""
    PENDING = "pending"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    MODIFIED = "modified"
    EXPIRED = "expired"


class AIMessage(Base):
    """Individual message in an AI chat session."""

    __tablename__ = "ai_messages"

    # Primary key
    id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        primary_key=True,
        default=lambda: str(uuid4()),
    )

    # Parent session
    session_id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        ForeignKey("ai_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Message content
    role: Mapped[str] = mapped_column(String(50), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)

    # Token usage
    tokens_in: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    tokens_out: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Model info
    model_id: Mapped[str] = mapped_column(String(100), nullable=False)

    # Interaction metadata
    interaction_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default=AIInteractionType.CHAT.value,
    )

    # For inline suggestions
    selected_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    suggestion_status: Mapped[str | None] = mapped_column(String(50), nullable=True)
    applied_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Quality evaluation (from local gte-small embeddings)
    quality_score: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Performance metrics
    latency_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    finish_reason: Mapped[str | None] = mapped_column(String(50), nullable=True)

    # Extended metadata (JSONB for flexibility)
    metadata: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
        server_default="{}",
    )

    # Timestamp with BRIN index
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    # Relationships
    session: Mapped["AISession"] = relationship("AISession", back_populates="messages")

    # Indexes
    __table_args__ = (
        Index("ix_ai_messages_session_created", "session_id", "created_at"),
        Index("ix_ai_messages_interaction_type", "interaction_type"),
        Index("ix_ai_messages_suggestion_status", "suggestion_status",
              postgresql_where="suggestion_status IS NOT NULL"),
        # BRIN index for time-range queries
        Index("brin_ai_messages_created_at", "created_at", postgresql_using="brin"),
    )

    def __repr__(self) -> str:
        return f"<AIMessage id={self.id} role={self.role} session={self.session_id}>"

    @property
    def is_user_message(self) -> bool:
        """Check if this is a user message."""
        return self.role == AIMessageRole.USER.value

    @property
    def is_assistant_message(self) -> bool:
        """Check if this is an assistant message."""
        return self.role == AIMessageRole.ASSISTANT.value

    @property
    def is_suggestion(self) -> bool:
        """Check if this message contains a suggestion."""
        return self.suggestion_status is not None

    @property
    def was_accepted(self) -> bool:
        """Check if suggestion was accepted."""
        return self.suggestion_status in (
            SuggestionStatus.ACCEPTED.value,
            SuggestionStatus.MODIFIED.value,
        )

    def mark_accepted(self) -> None:
        """Mark suggestion as accepted."""
        self.suggestion_status = SuggestionStatus.ACCEPTED.value
        self.applied_at = datetime.now()

    def mark_rejected(self) -> None:
        """Mark suggestion as rejected."""
        self.suggestion_status = SuggestionStatus.REJECTED.value

    def mark_modified(self) -> None:
        """Mark suggestion as accepted with modifications."""
        self.suggestion_status = SuggestionStatus.MODIFIED.value
        self.applied_at = datetime.now()
