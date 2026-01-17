"""Document model for writing documents with metadata."""

from datetime import datetime
from enum import Enum
from typing import TYPE_CHECKING
from uuid import uuid4

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from ..db.config import Base

if TYPE_CHECKING:
    from .user import User
    from .version import DocumentVersion
    from .ai_session import AISession


class DocumentStatus(str, Enum):
    """Document status."""
    DRAFT = "draft"
    ACTIVE = "active"
    ARCHIVED = "archived"
    DELETED = "deleted"


class DocumentVisibility(str, Enum):
    """Document visibility/sharing level."""
    PRIVATE = "private"
    SHARED = "shared"
    PUBLIC = "public"


class DocumentType(str, Enum):
    """Document type/category."""
    DOCUMENT = "document"
    TEMPLATE = "template"
    NOTE = "note"


class Document(Base):
    """Writing document with metadata and content."""

    __tablename__ = "documents"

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

    # Metadata
    title: Mapped[str] = mapped_column(String(500), nullable=False, default="Untitled")
    status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default=DocumentStatus.ACTIVE.value,
        index=True,
    )
    visibility: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default=DocumentVisibility.PRIVATE.value,
    )
    doc_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default=DocumentType.DOCUMENT.value,
    )

    # Organization
    project_id: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)
    tags: Mapped[list[str]] = mapped_column(
        ARRAY(String(100)),
        nullable=False,
        default=list,
        server_default="{}",
    )

    # Content (TipTap JSON format)
    content_json: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
        server_default="{}",
    )

    # HTML export cache
    content_html: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        default="",
        server_default="",
    )

    # CRDT state (Yjs encoded, stored as hex for JSON compatibility)
    crdt_state: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Statistics
    word_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    character_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Version tracking
    current_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    # Sync tracking
    last_synced_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Timestamps with BRIN index support (replaces TimescaleDB)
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
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="documents")
    versions: Mapped[list["DocumentVersion"]] = relationship(
        "DocumentVersion",
        back_populates="document",
        lazy="selectin",
        order_by="desc(DocumentVersion.version_number)",
    )
    ai_sessions: Mapped[list["AISession"]] = relationship(
        "AISession",
        back_populates="document",
        lazy="selectin",
    )

    # Indexes including BRIN for time-series queries
    __table_args__ = (
        Index("ix_documents_user_status", "user_id", "status"),
        Index("ix_documents_user_updated", "user_id", "updated_at"),
        Index("ix_documents_project", "project_id", postgresql_where="project_id IS NOT NULL"),
        Index("ix_documents_tags", "tags", postgresql_using="gin"),
        # BRIN index for time-range queries (replaces TimescaleDB hypertable)
        Index("brin_documents_created_at", "created_at", postgresql_using="brin"),
        Index("brin_documents_updated_at", "updated_at", postgresql_using="brin"),
    )

    def __repr__(self) -> str:
        return f"<Document id={self.id} title={self.title[:30]}>"

    @property
    def is_active(self) -> bool:
        """Check if document is active (not deleted or archived)."""
        return self.status == DocumentStatus.ACTIVE.value

    @property
    def is_deleted(self) -> bool:
        """Check if document is soft-deleted."""
        return self.status == DocumentStatus.DELETED.value or self.deleted_at is not None

    def soft_delete(self) -> None:
        """Soft delete the document (30-day retention)."""
        self.status = DocumentStatus.DELETED.value
        self.deleted_at = datetime.now()

    def restore(self) -> None:
        """Restore a soft-deleted document."""
        self.status = DocumentStatus.ACTIVE.value
        self.deleted_at = None
