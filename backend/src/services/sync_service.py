"""
Sync service for CRDT document synchronization.

Handles:
- Storing and retrieving Yjs updates
- Conflict detection
- Version merging
"""

import logging
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
from dataclasses import dataclass

from sqlalchemy import select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession

from ..db.config import get_session
from ..models.document import Document
from ..models.version import Version, VersionSource

logger = logging.getLogger(__name__)


@dataclass
class ConflictInfo:
    """Information about a detected conflict."""
    document_id: str
    local_version: int
    server_version: int
    conflict_type: str  # 'concurrent_edit', 'offline_edit', 'merge_conflict'
    resolution_strategy: str  # 'auto_merge', 'manual', 'server_wins', 'client_wins'
    resolved: bool = False


class SyncService:
    """Service for document synchronization."""
    
    def __init__(self):
        # In-memory cache for recent updates (for performance)
        self._update_cache: Dict[str, List[bytes]] = {}
        self._cache_timestamps: Dict[str, datetime] = {}
        self._cache_ttl = timedelta(minutes=5)
    
    async def apply_update(
        self,
        document_id: str,
        update: bytes,
        user_id: str,
    ) -> None:
        """Apply a Yjs update to a document."""
        async with get_session() as session:
            # Get current document
            result = await session.execute(
                select(Document).where(Document.id == document_id)
            )
            document = result.scalar_one_or_none()
            
            if not document:
                raise ValueError(f"Document not found: {document_id}")
            
            # Store the update in cache
            if document_id not in self._update_cache:
                self._update_cache[document_id] = []
            self._update_cache[document_id].append(update)
            self._cache_timestamps[document_id] = datetime.utcnow()
            
            # Update document modified timestamp
            document.updated_at = datetime.utcnow()
            await session.commit()
            
            # Check if we should persist updates to database
            # (batch updates for performance)
            if len(self._update_cache[document_id]) >= 10:
                await self._persist_updates(session, document_id, user_id)
    
    async def _persist_updates(
        self,
        session: AsyncSession,
        document_id: str,
        user_id: str,
    ) -> None:
        """Persist cached updates to database as a version."""
        if document_id not in self._update_cache:
            return
        
        updates = self._update_cache.pop(document_id)
        if not updates:
            return
        
        try:
            # Get document for version number
            result = await session.execute(
                select(Document).where(Document.id == document_id)
            )
            document = result.scalar_one_or_none()
            
            if not document:
                return
            
            # Get latest version number
            version_result = await session.execute(
                select(Version.version_number)
                .where(Version.document_id == document_id)
                .order_by(Version.version_number.desc())
                .limit(1)
            )
            latest_version = version_result.scalar_one_or_none() or 0
            
            # Create new version with merged updates
            # In a real implementation, we'd merge the Yjs updates
            merged_update = b''.join(updates)
            
            version = Version(
                document_id=document_id,
                version_number=latest_version + 1,
                content={
                    "yjs_update": list(merged_update),  # Store as list for JSON
                    "update_count": len(updates),
                },
                source=VersionSource.AUTO,
                change_description=f"Auto-save: {len(updates)} updates",
                word_count=document.word_count or 0,
                created_by=user_id,
            )
            
            session.add(version)
            await session.commit()
            
            logger.info(
                f"Persisted {len(updates)} updates for document {document_id} "
                f"as version {version.version_number}"
            )
        except Exception as e:
            logger.error(f"Failed to persist updates: {e}")
            # Put updates back in cache
            self._update_cache[document_id] = updates
    
    async def get_updates_for_client(
        self,
        document_id: str,
        client_state_vector: Optional[bytes],
    ) -> Optional[bytes]:
        """Get updates for a client based on their state vector."""
        # First check cache
        if document_id in self._update_cache:
            updates = self._update_cache[document_id]
            if updates:
                # Return all cached updates
                # In a real implementation, we'd filter based on state vector
                return b''.join(updates)
        
        # If client has no state, get full document state
        if not client_state_vector:
            return await self._get_full_document_state(document_id)
        
        # Get updates since client's state
        # In a real implementation, we'd use the state vector to determine
        # which updates the client needs
        return None
    
    async def _get_full_document_state(
        self,
        document_id: str,
    ) -> Optional[bytes]:
        """Get the full Yjs state for a document."""
        async with get_session() as session:
            # Get all versions and merge their updates
            result = await session.execute(
                select(Version)
                .where(Version.document_id == document_id)
                .order_by(Version.version_number.asc())
            )
            versions = result.scalars().all()
            
            if not versions:
                return None
            
            updates = []
            for version in versions:
                if version.content and "yjs_update" in version.content:
                    updates.append(bytes(version.content["yjs_update"]))
            
            if updates:
                return b''.join(updates)
            
            return None
    
    async def detect_conflicts(
        self,
        document_id: str,
        client_version: int,
        server_version: int,
    ) -> Optional[ConflictInfo]:
        """Detect if there's a conflict between client and server versions."""
        if client_version == server_version:
            return None
        
        if client_version < server_version:
            # Client is behind - needs to pull updates
            return ConflictInfo(
                document_id=document_id,
                local_version=client_version,
                server_version=server_version,
                conflict_type="client_behind",
                resolution_strategy="auto_merge",
            )
        
        if client_version > server_version:
            # Client is ahead - concurrent edits (rare, shouldn't happen)
            return ConflictInfo(
                document_id=document_id,
                local_version=client_version,
                server_version=server_version,
                conflict_type="concurrent_edit",
                resolution_strategy="auto_merge",
            )
        
        return None
    
    async def resolve_conflict(
        self,
        conflict: ConflictInfo,
        strategy: Optional[str] = None,
    ) -> bool:
        """Resolve a detected conflict."""
        resolution_strategy = strategy or conflict.resolution_strategy
        
        if resolution_strategy == "auto_merge":
            # Yjs handles this automatically via CRDT
            conflict.resolved = True
            return True
        
        if resolution_strategy == "server_wins":
            # Client will pull server state
            conflict.resolved = True
            return True
        
        if resolution_strategy == "client_wins":
            # Server will accept client state
            conflict.resolved = True
            return True
        
        # Manual resolution required
        return False
    
    async def get_document_sync_status(
        self,
        document_id: str,
    ) -> Dict[str, Any]:
        """Get sync status for a document."""
        async with get_session() as session:
            result = await session.execute(
                select(Document).where(Document.id == document_id)
            )
            document = result.scalar_one_or_none()
            
            if not document:
                return {"error": "Document not found"}
            
            # Get latest version
            version_result = await session.execute(
                select(Version)
                .where(Version.document_id == document_id)
                .order_by(Version.version_number.desc())
                .limit(1)
            )
            latest_version = version_result.scalar_one_or_none()
            
            # Check cache
            cached_updates = len(self._update_cache.get(document_id, []))
            
            return {
                "document_id": document_id,
                "latest_version": latest_version.version_number if latest_version else 0,
                "last_updated": document.updated_at.isoformat() if document.updated_at else None,
                "pending_updates": cached_updates,
                "is_synced": cached_updates == 0,
            }
    
    async def cleanup_cache(self) -> int:
        """Clean up expired cache entries."""
        now = datetime.utcnow()
        expired = []
        
        for doc_id, timestamp in self._cache_timestamps.items():
            if now - timestamp > self._cache_ttl:
                expired.append(doc_id)
        
        for doc_id in expired:
            if doc_id in self._update_cache:
                # Persist before removing
                async with get_session() as session:
                    await self._persist_updates(session, doc_id, "system")
                del self._update_cache[doc_id]
            del self._cache_timestamps[doc_id]
        
        return len(expired)
