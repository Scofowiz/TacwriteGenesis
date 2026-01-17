"""Document version model for version history tracking."""

from datetime import datetime
from typing import TYPE_CHECKING
from uuid import uuid4

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from ..db.config import Base

if TYPE_CHECKING:
    from .document import Document


class DocumentVersion(Base):
    """Version snapshot for document history."""

    __tablename__ = "document_versions"

    # Primary key
    id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        primary_key=True,
        default=lambda: str(uuid4()),
    )

    # Parent document
    document_id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        ForeignKey("documents.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Version info
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)

    # Content snapshot
    content_json: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
    )
    content_html: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        default="",
    )

    # CRDT state snapshot (hex encoded)
    crdt_state: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Statistics at this version
    word_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    character_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Metadata
    change_description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_by: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Auto-save vs manual snapshot
    is_auto_save: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    # Size tracking for storage management
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Timestamp with BRIN index for time-range queries
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    # Relationships
    document: Mapped["Document"] = relationship("Document", back_populates="versions")

    # Indexes
    __table_args__ = (
        Index("ix_versions_document_number", "document_id", "version_number", unique=True),
        Index("ix_versions_document_created", "document_id", "created_at"),
        # BRIN index for time-range queries
        Index("brin_versions_created_at", "created_at", postgresql_using="brin"),
    )

    def __repr__(self) -> str:
        return f"<DocumentVersion id={self.id} doc={self.document_id} v={self.version_number}>"

    @classmethod
    def create_from_document(
        cls,
        document: "Document",
        created_by: str,
        change_description: str | None = None,
        is_auto_save: bool = True,
    ) -> "DocumentVersion":
        """Create a new version from current document state.

        Args:
            document: The document to snapshot.
            created_by: User ID who created this version.
            change_description: Optional description of changes.
            is_auto_save: Whether this is an auto-save snapshot.

        Returns:
            New DocumentVersion instance (not yet persisted).
        """
        import json

        content_str = json.dumps(document.content_json)
        size = len(content_str.encode("utf-8"))

        return cls(
            document_id=document.id,
            version_number=document.current_version,
            content_json=document.content_json,
            content_html=document.content_html,
            crdt_state=document.crdt_state,
            word_count=document.word_count,
            character_count=document.character_count,
            change_description=change_description,
            created_by=created_by,
            is_auto_save=is_auto_save,
            size_bytes=size,
        )
