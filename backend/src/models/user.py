"""User model for authentication and profile management."""

from datetime import datetime
from enum import Enum
from typing import TYPE_CHECKING
from uuid import uuid4

from sqlalchemy import DateTime, Index, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from ..db.config import Base

if TYPE_CHECKING:
    from .document import Document
    from .ai_session import AISession


class UserStatus(str, Enum):
    """User account status."""
    ACTIVE = "active"
    PENDING = "pending"
    SUSPENDED = "suspended"
    DELETED = "deleted"


class UserRole(str, Enum):
    """User role for authorization."""
    USER = "user"
    ADMIN = "admin"


class AuthProvider(str, Enum):
    """Authentication provider."""
    EMAIL = "email"
    GOOGLE = "google"
    GITHUB = "github"
    APPLE = "apple"


class User(Base):
    """User account model."""

    __tablename__ = "users"

    # Primary key
    id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        primary_key=True,
        default=lambda: str(uuid4()),
    )

    # Authentication
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    auth_provider: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default=AuthProvider.EMAIL.value,
    )
    auth_provider_id: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Profile
    display_name: Mapped[str] = mapped_column(String(100), nullable=False)
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Status
    status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default=UserStatus.ACTIVE.value,
        index=True,
    )
    role: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default=UserRole.USER.value,
    )

    # Preferences (JSONB for flexibility)
    preferences: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
        server_default="{}",
    )

    # Statistics (JSONB for flexibility)
    stats: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
        server_default="{}",
    )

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
    last_active_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    # Relationships
    documents: Mapped[list["Document"]] = relationship(
        "Document",
        back_populates="user",
        lazy="selectin",
    )
    ai_sessions: Mapped[list["AISession"]] = relationship(
        "AISession",
        back_populates="user",
        lazy="selectin",
    )

    # Indexes
    __table_args__ = (
        Index("ix_users_email_status", "email", "status"),
        Index("ix_users_auth_provider", "auth_provider", "auth_provider_id"),
    )

    def __repr__(self) -> str:
        return f"<User id={self.id} email={self.email}>"

    @property
    def is_active(self) -> bool:
        """Check if user account is active."""
        return self.status == UserStatus.ACTIVE.value

    @property
    def is_admin(self) -> bool:
        """Check if user has admin role."""
        return self.role == UserRole.ADMIN.value

    def get_preference(self, key: str, default=None):
        """Get a user preference value."""
        return self.preferences.get(key, default)

    def set_preference(self, key: str, value):
        """Set a user preference value."""
        self.preferences = {**self.preferences, key: value}

    def get_stat(self, key: str, default=0):
        """Get a user statistic value."""
        return self.stats.get(key, default)

    def increment_stat(self, key: str, amount: int = 1):
        """Increment a user statistic."""
        current = self.get_stat(key, 0)
        self.stats = {**self.stats, key: current + amount}
