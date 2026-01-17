"""
Document delete service - implements 30-day soft delete.

Handles:
- Soft deletion (archiving)
- Permanent deletion after 30 days
- Document recovery
"""

import logging
from typing import Optional, List
from datetime import datetime, timedelta

from sqlalchemy import select, and_, delete
from sqlalchemy.ext.asyncio import AsyncSession

from ...db.config import get_session
from ...models.document import Document, DocumentStatus
from ...models.version import Version

logger = logging.getLogger(__name__)


class DeleteService:
    """Service for document deletion and recovery."""
    
    # Number of days to keep deleted documents
    RETENTION_DAYS = 30
    
    async def soft_delete(
        self,
        document_id: str,
        user_id: str,
    ) -> bool:
        """
        Soft delete a document (move to trash).
        
        Document remains recoverable for 30 days.
        """
        async with get_session() as session:
            result = await session.execute(
                select(Document).where(
                    and_(
                        Document.id == document_id,
                        Document.owner_id == user_id,
                        Document.status != DocumentStatus.ARCHIVED,
                    )
                )
            )
            document = result.scalar_one_or_none()
            
            if not document:
                return False
            
            # Mark as archived with deletion timestamp
            document.status = DocumentStatus.ARCHIVED
            document.updated_at = datetime.utcnow()
            
            # Store deletion time in metadata (or a separate column)
            # For now we use updated_at as the deletion time
            
            await session.commit()
            
            logger.info(f"Soft deleted document {document_id}")
            return True
    
    async def restore(
        self,
        document_id: str,
        user_id: str,
    ) -> bool:
        """
        Restore a soft-deleted document from trash.
        """
        async with get_session() as session:
            result = await session.execute(
                select(Document).where(
                    and_(
                        Document.id == document_id,
                        Document.owner_id == user_id,
                        Document.status == DocumentStatus.ARCHIVED,
                    )
                )
            )
            document = result.scalar_one_or_none()
            
            if not document:
                return False
            
            # Check if still within retention period
            deletion_time = document.updated_at
            if deletion_time and datetime.utcnow() - deletion_time > timedelta(days=self.RETENTION_DAYS):
                logger.warning(f"Document {document_id} past retention period")
                return False
            
            # Restore to draft status
            document.status = DocumentStatus.DRAFT
            document.updated_at = datetime.utcnow()
            
            await session.commit()
            
            logger.info(f"Restored document {document_id}")
            return True
    
    async def permanent_delete(
        self,
        document_id: str,
        user_id: str,
        force: bool = False,
    ) -> bool:
        """
        Permanently delete a document and all its versions.
        
        Only allowed for archived documents unless force=True.
        """
        async with get_session() as session:
            # Find the document
            query = select(Document).where(
                and_(
                    Document.id == document_id,
                    Document.owner_id == user_id,
                )
            )
            
            if not force:
                query = query.where(Document.status == DocumentStatus.ARCHIVED)
            
            result = await session.execute(query)
            document = result.scalar_one_or_none()
            
            if not document:
                return False
            
            # Delete all versions first
            await session.execute(
                delete(Version).where(Version.document_id == document_id)
            )
            
            # Delete the document
            await session.delete(document)
            await session.commit()
            
            logger.info(f"Permanently deleted document {document_id}")
            return True
    
    async def get_trash(
        self,
        user_id: str,
        limit: int = 50,
    ) -> List[Document]:
        """
        Get all documents in trash for a user.
        
        Only returns documents within the retention period.
        """
        cutoff_date = datetime.utcnow() - timedelta(days=self.RETENTION_DAYS)
        
        async with get_session() as session:
            result = await session.execute(
                select(Document).where(
                    and_(
                        Document.owner_id == user_id,
                        Document.status == DocumentStatus.ARCHIVED,
                        Document.updated_at >= cutoff_date,
                    )
                )
                .order_by(Document.updated_at.desc())
                .limit(limit)
            )
            return list(result.scalars().all())
    
    async def get_trash_count(
        self,
        user_id: str,
    ) -> int:
        """Get the number of documents in trash."""
        documents = await self.get_trash(user_id, limit=1000)
        return len(documents)
    
    async def empty_trash(
        self,
        user_id: str,
    ) -> int:
        """
        Permanently delete all documents in trash.
        
        Returns the number of documents deleted.
        """
        trash_documents = await self.get_trash(user_id)
        deleted_count = 0
        
        for document in trash_documents:
            if await self.permanent_delete(document.id, user_id, force=True):
                deleted_count += 1
        
        logger.info(f"Emptied trash for user {user_id}: {deleted_count} documents")
        return deleted_count
    
    async def cleanup_expired(self) -> int:
        """
        Permanently delete all documents past the retention period.
        
        This should be run as a scheduled task.
        Returns the number of documents deleted.
        """
        cutoff_date = datetime.utcnow() - timedelta(days=self.RETENTION_DAYS)
        
        async with get_session() as session:
            # Find expired documents
            result = await session.execute(
                select(Document).where(
                    and_(
                        Document.status == DocumentStatus.ARCHIVED,
                        Document.updated_at < cutoff_date,
                    )
                )
            )
            expired_documents = list(result.scalars().all())
            
            if not expired_documents:
                return 0
            
            # Delete versions for all expired documents
            for document in expired_documents:
                await session.execute(
                    delete(Version).where(Version.document_id == document.id)
                )
                await session.delete(document)
            
            await session.commit()
            
            logger.info(f"Cleaned up {len(expired_documents)} expired documents")
            return len(expired_documents)
    
    async def get_deletion_date(
        self,
        document_id: str,
        user_id: str,
    ) -> Optional[datetime]:
        """
        Get the date when a document will be permanently deleted.
        """
        async with get_session() as session:
            result = await session.execute(
                select(Document).where(
                    and_(
                        Document.id == document_id,
                        Document.owner_id == user_id,
                        Document.status == DocumentStatus.ARCHIVED,
                    )
                )
            )
            document = result.scalar_one_or_none()
            
            if not document or not document.updated_at:
                return None
            
            return document.updated_at + timedelta(days=self.RETENTION_DAYS)
