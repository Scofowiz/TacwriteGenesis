"""AI Session model for chat sessions with AI providers."""

from datetime import datetime
from typing import TYPE_CHECKING
from uuid import uuid4

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from ..db.config import Base

if TYPE_CHECKING:
    from .user import User
    from .document import Document
    from .ai_message import AIMessage


class AISession(Base):
    """AI chat session for document-aware conversations."""

    __tablename__ = "ai_sessions"

    # Primary key
    id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        primary_key=True,
        default=lambda: str(uuid4()),
    )

    # Owner
    user_id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Associated document (optional)
    document_id: Mapped[str | None] = mapped_column(
        UUID(as_uuid=False),
        ForeignKey("documents.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # Provider info (BYoK - user's configured provider)
    provider_id: Mapped[str] = mapped_column(String(100), nullable=False)
    provider_type: Mapped[str] = mapped_column(String(50), nullable=False)  # openai, anthropic, etc.
    model_id: Mapped[str] = mapped_column(String(100), nullable=False)

    # Session metadata
    title: Mapped[str] = mapped_column(String(200), nullable=False, default="New Chat")

    # Context for document-aware AI
    context: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
        server_default="{}",
    )

    # Usage tracking
    message_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_tokens_in: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_tokens_out: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="ai_sessions")
    document: Mapped["Document | None"] = relationship("Document", back_populates="ai_sessions")
    messages: Mapped[list["AIMessage"]] = relationship(
        "AIMessage",
        back_populates="session",
        lazy="selectin",
        order_by="AIMessage.created_at",
    )

    # Indexes
    __table_args__ = (
        Index("ix_ai_sessions_user_updated", "user_id", "updated_at"),
        Index("ix_ai_sessions_document", "document_id", postgresql_where="document_id IS NOT NULL"),
    )

    def __repr__(self) -> str:
        return f"<AISession id={self.id} user={self.user_id} provider={self.provider_type}>"

    @property
    def total_tokens(self) -> int:
        """Total tokens used in this session."""
        return self.total_tokens_in + self.total_tokens_out

    def add_usage(self, tokens_in: int, tokens_out: int) -> None:
        """Add token usage to session totals."""
        self.total_tokens_in += tokens_in
        self.total_tokens_out += tokens_out
        self.message_count += 1
