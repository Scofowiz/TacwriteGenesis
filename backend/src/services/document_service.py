"""
Document service for document operations.

Handles:
- Document CRUD operations
- Access control
- Version management
"""

import logging
from typing import Optional, List, Dict, Any
from datetime import datetime
from uuid import uuid4

from sqlalchemy import select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession

from ..db.config import get_session
from ..models.document import Document, DocumentStatus
from ..models.version import Version, VersionSource

logger = logging.getLogger(__name__)


class DocumentService:
    """Service for document operations."""
    
    async def check_access(
        self,
        document_id: str,
        user_id: str,
    ) -> bool:
        """Check if a user has access to a document."""
        async with get_session() as session:
            result = await session.execute(
                select(Document).where(
                    and_(
                        Document.id == document_id,
                        Document.owner_id == user_id,
                    )
                )
            )
            document = result.scalar_one_or_none()
            
            # For now, only owner has access
            # TODO: Add sharing/collaboration support
            return document is not None
    
    async def get_document(
        self,
        document_id: str,
        user_id: str,
    ) -> Optional[Document]:
        """Get a document by ID."""
        async with get_session() as session:
            result = await session.execute(
                select(Document).where(
                    and_(
                        Document.id == document_id,
                        Document.owner_id == user_id,
                    )
                )
            )
            return result.scalar_one_or_none()
    
    async def create_document(
        self,
        user_id: str,
        title: str = "Untitled",
        content: Optional[Dict[str, Any]] = None,
    ) -> Document:
        """Create a new document."""
        async with get_session() as session:
            document = Document(
                id=str(uuid4()),
                owner_id=user_id,
                title=title,
                status=DocumentStatus.DRAFT,
                word_count=0,
                character_count=0,
            )
            
            session.add(document)
            
            # Create initial version
            version = Version(
                document_id=document.id,
                version_number=1,
                content=content or {"type": "doc", "content": []},
                source=VersionSource.MANUAL,
                change_description="Initial version",
                word_count=0,
                created_by=user_id,
            )
            
            session.add(version)
            await session.commit()
            await session.refresh(document)
            
            logger.info(f"Created document {document.id} for user {user_id}")
            return document
    
    async def update_document(
        self,
        document_id: str,
        user_id: str,
        updates: Dict[str, Any],
    ) -> Optional[Document]:
        """Update a document."""
        async with get_session() as session:
            result = await session.execute(
                select(Document).where(
                    and_(
                        Document.id == document_id,
                        Document.owner_id == user_id,
                    )
                )
            )
            document = result.scalar_one_or_none()
            
            if not document:
                return None
            
            # Update allowed fields
            allowed_fields = {"title", "word_count", "character_count", "status"}
            for field, value in updates.items():
                if field in allowed_fields:
                    setattr(document, field, value)
            
            document.updated_at = datetime.utcnow()
            await session.commit()
            await session.refresh(document)
            
            return document
    
    async def delete_document(
        self,
        document_id: str,
        user_id: str,
    ) -> bool:
        """Delete a document (soft delete)."""
        async with get_session() as session:
            result = await session.execute(
                select(Document).where(
                    and_(
                        Document.id == document_id,
                        Document.owner_id == user_id,
                    )
                )
            )
            document = result.scalar_one_or_none()
            
            if not document:
                return False
            
            # Soft delete by changing status
            document.status = DocumentStatus.ARCHIVED
            document.updated_at = datetime.utcnow()
            await session.commit()
            
            logger.info(f"Deleted document {document_id}")
            return True
    
    async def list_documents(
        self,
        user_id: str,
        status: Optional[DocumentStatus] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> List[Document]:
        """List documents for a user."""
        async with get_session() as session:
            query = select(Document).where(Document.owner_id == user_id)
            
            if status:
                query = query.where(Document.status == status)
            else:
                # Exclude archived by default
                query = query.where(Document.status != DocumentStatus.ARCHIVED)
            
            query = query.order_by(Document.updated_at.desc())
            query = query.limit(limit).offset(offset)
            
            result = await session.execute(query)
            return list(result.scalars().all())
    
    async def get_document_versions(
        self,
        document_id: str,
        user_id: str,
        limit: int = 50,
    ) -> List[Version]:
        """Get versions for a document."""
        # Check access first
        if not await self.check_access(document_id, user_id):
            return []
        
        async with get_session() as session:
            result = await session.execute(
                select(Version)
                .where(Version.document_id == document_id)
                .order_by(Version.version_number.desc())
                .limit(limit)
            )
            return list(result.scalars().all())
    
    async def get_version(
        self,
        document_id: str,
        version_number: int,
        user_id: str,
    ) -> Optional[Version]:
        """Get a specific version of a document."""
        if not await self.check_access(document_id, user_id):
            return None
        
        async with get_session() as session:
            result = await session.execute(
                select(Version).where(
                    and_(
                        Version.document_id == document_id,
                        Version.version_number == version_number,
                    )
                )
            )
            return result.scalar_one_or_none()
    
    async def restore_version(
        self,
        document_id: str,
        version_number: int,
        user_id: str,
    ) -> Optional[Version]:
        """Restore a document to a specific version."""
        version = await self.get_version(document_id, version_number, user_id)
        
        if not version:
            return None
        
        async with get_session() as session:
            # Get latest version number
            result = await session.execute(
                select(Version.version_number)
                .where(Version.document_id == document_id)
                .order_by(Version.version_number.desc())
                .limit(1)
            )
            latest_number = result.scalar_one_or_none() or 0
            
            # Create new version from the restored content
            new_version = Version(
                document_id=document_id,
                version_number=latest_number + 1,
                content=version.content,
                source=VersionSource.RESTORE,
                change_description=f"Restored from version {version_number}",
                word_count=version.word_count,
                created_by=user_id,
            )
            
            session.add(new_version)
            await session.commit()
            await session.refresh(new_version)
            
            logger.info(
                f"Restored document {document_id} to version {version_number} "
                f"(new version: {new_version.version_number})"
            )
            
            return new_version
