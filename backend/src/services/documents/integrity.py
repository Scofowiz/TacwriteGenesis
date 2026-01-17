"""
Data integrity checker service.
T082b: Implement data integrity checker (FR-014)
"""

import hashlib
import json
from datetime import datetime, timezone
from typing import Optional
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...models.document import Document
from ...models.version import Version


class IntegrityError(Exception):
    """Raised when data integrity check fails."""
    
    def __init__(self, document_id: str, message: str, details: Optional[dict] = None):
        self.document_id = document_id
        self.details = details or {}
        super().__init__(message)


class IntegrityCheckResult:
    """Result of an integrity check."""
    
    def __init__(
        self,
        document_id: str,
        is_valid: bool,
        checks_performed: list[str],
        errors: list[str],
        warnings: list[str],
        metadata: Optional[dict] = None,
    ):
        self.document_id = document_id
        self.is_valid = is_valid
        self.checks_performed = checks_performed
        self.errors = errors
        self.warnings = warnings
        self.metadata = metadata or {}
        self.timestamp = datetime.now(timezone.utc)
    
    def to_dict(self) -> dict:
        return {
            "document_id": self.document_id,
            "is_valid": self.is_valid,
            "checks_performed": self.checks_performed,
            "errors": self.errors,
            "warnings": self.warnings,
            "metadata": self.metadata,
            "timestamp": self.timestamp.isoformat(),
        }


def compute_content_hash(content: str) -> str:
    """Compute SHA-256 hash of content."""
    return hashlib.sha256(content.encode("utf-8")).hexdigest()


def compute_document_checksum(document: Document) -> str:
    """Compute checksum for entire document including metadata."""
    data = {
        "id": str(document.id),
        "title": document.title,
        "content": document.content or "",
        "version": document.version,
        "word_count": document.word_count,
    }
    serialized = json.dumps(data, sort_keys=True)
    return hashlib.sha256(serialized.encode("utf-8")).hexdigest()


async def check_document_integrity(
    db: AsyncSession,
    document_id: UUID,
    verify_versions: bool = True,
    verify_content_hash: bool = True,
) -> IntegrityCheckResult:
    """
    Perform comprehensive integrity check on a document.
    
    Checks:
    1. Document exists and is not corrupted
    2. Content hash matches stored hash
    3. Version history is consistent
    4. Word count matches actual content
    5. Timestamps are logical
    """
    checks_performed: list[str] = []
    errors: list[str] = []
    warnings: list[str] = []
    metadata: dict = {}
    
    # Check 1: Document exists
    checks_performed.append("document_exists")
    result = await db.execute(
        select(Document).where(Document.id == document_id)
    )
    document = result.scalar_one_or_none()
    
    if not document:
        return IntegrityCheckResult(
            document_id=str(document_id),
            is_valid=False,
            checks_performed=checks_performed,
            errors=["Document not found"],
            warnings=warnings,
            metadata=metadata,
        )
    
    metadata["title"] = document.title
    metadata["version"] = document.version
    
    # Check 2: Content hash
    if verify_content_hash:
        checks_performed.append("content_hash")
        content = document.content or ""
        computed_hash = compute_content_hash(content)
        
        if document.content_hash and document.content_hash != computed_hash:
            errors.append(
                f"Content hash mismatch: stored={document.content_hash[:16]}..., "
                f"computed={computed_hash[:16]}..."
            )
        elif not document.content_hash and content:
            warnings.append("No content hash stored")
    
    # Check 3: Word count consistency
    checks_performed.append("word_count")
    actual_word_count = len(content.split()) if content else 0
    
    if document.word_count != actual_word_count:
        warnings.append(
            f"Word count mismatch: stored={document.word_count}, "
            f"actual={actual_word_count}"
        )
        metadata["word_count_diff"] = actual_word_count - document.word_count
    
    # Check 4: Timestamp logic
    checks_performed.append("timestamps")
    if document.updated_at < document.created_at:
        errors.append("updated_at is before created_at")
    
    if document.deleted_at:
        if document.deleted_at < document.created_at:
            errors.append("deleted_at is before created_at")
        metadata["is_deleted"] = True
    
    # Check 5: Version history
    if verify_versions:
        checks_performed.append("version_history")
        versions_result = await db.execute(
            select(Version)
            .where(Version.document_id == document_id)
            .order_by(Version.version)
        )
        versions = versions_result.scalars().all()
        
        metadata["version_count"] = len(versions)
        
        if not versions:
            warnings.append("No version history found")
        else:
            # Check version sequence
            expected_version = 1
            for version in versions:
                if version.version != expected_version:
                    errors.append(
                        f"Version sequence gap: expected {expected_version}, "
                        f"found {version.version}"
                    )
                expected_version = version.version + 1
            
            # Check latest version matches document
            if versions[-1].version != document.version:
                warnings.append(
                    f"Latest version mismatch: document={document.version}, "
                    f"history={versions[-1].version}"
                )
            
            # Check timestamps are chronological
            prev_timestamp = None
            for version in versions:
                if prev_timestamp and version.created_at < prev_timestamp:
                    errors.append(
                        f"Version {version.version} has non-chronological timestamp"
                    )
                prev_timestamp = version.created_at
    
    # Compute overall validity
    is_valid = len(errors) == 0
    
    return IntegrityCheckResult(
        document_id=str(document_id),
        is_valid=is_valid,
        checks_performed=checks_performed,
        errors=errors,
        warnings=warnings,
        metadata=metadata,
    )


async def repair_document_integrity(
    db: AsyncSession,
    document_id: UUID,
    fix_word_count: bool = True,
    fix_content_hash: bool = True,
) -> IntegrityCheckResult:
    """
    Attempt to repair integrity issues.
    
    Returns updated integrity check result.
    """
    result = await db.execute(
        select(Document).where(Document.id == document_id)
    )
    document = result.scalar_one_or_none()
    
    if not document:
        return IntegrityCheckResult(
            document_id=str(document_id),
            is_valid=False,
            checks_performed=["repair"],
            errors=["Document not found"],
            warnings=[],
            metadata={},
        )
    
    repairs_made: list[str] = []
    content = document.content or ""
    
    # Fix word count
    if fix_word_count:
        actual_word_count = len(content.split()) if content else 0
        if document.word_count != actual_word_count:
            document.word_count = actual_word_count
            repairs_made.append(f"Fixed word count: {actual_word_count}")
    
    # Fix content hash
    if fix_content_hash:
        computed_hash = compute_content_hash(content)
        if document.content_hash != computed_hash:
            document.content_hash = computed_hash
            repairs_made.append("Fixed content hash")
    
    if repairs_made:
        document.updated_at = datetime.now(timezone.utc)
        await db.commit()
    
    # Run integrity check again
    check_result = await check_document_integrity(db, document_id)
    check_result.metadata["repairs_made"] = repairs_made
    
    return check_result


async def batch_check_integrity(
    db: AsyncSession,
    document_ids: Optional[list[UUID]] = None,
    limit: int = 100,
) -> list[IntegrityCheckResult]:
    """
    Check integrity of multiple documents.
    
    If document_ids is None, checks all documents up to limit.
    """
    if document_ids:
        results = await db.execute(
            select(Document.id).where(Document.id.in_(document_ids))
        )
    else:
        results = await db.execute(
            select(Document.id)
            .where(Document.deleted_at.is_(None))
            .limit(limit)
        )
    
    doc_ids = [row[0] for row in results.all()]
    
    check_results = []
    for doc_id in doc_ids:
        result = await check_document_integrity(db, doc_id)
        check_results.append(result)
    
    return check_results
