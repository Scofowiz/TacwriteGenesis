"""
Document GraphQL resolvers.
T083: Implement document search GraphQL query
T088: Create document CRUD GraphQL resolvers
"""

from datetime import datetime, timezone
from typing import Optional, List
from uuid import UUID
import strawberry
from strawberry.types import Info
from sqlalchemy import select, or_, and_, func
from sqlalchemy.ext.asyncio import AsyncSession

from ....models.document import Document
from ....models.version import Version


@strawberry.type
class DocumentType:
    """GraphQL Document type."""
    id: strawberry.ID
    title: str
    content: Optional[str]
    word_count: int
    created_at: datetime
    updated_at: datetime
    deleted_at: Optional[datetime]
    version: int
    tags: List[str]
    is_favorite: bool
    project_id: Optional[str]
    folder_id: Optional[str]


@strawberry.type
class DocumentVersion:
    """GraphQL Version type."""
    id: strawberry.ID
    document_id: strawberry.ID
    content: str
    version: int
    word_count: int
    created_at: datetime


@strawberry.type
class DocumentSearchResult:
    """Search result with relevance info."""
    document: DocumentType
    relevance: float
    matched_fields: List[str]


@strawberry.type
class DocumentListResult:
    """Paginated document list."""
    documents: List[DocumentType]
    total: int
    has_more: bool


@strawberry.input
class CreateDocumentInput:
    """Input for creating a document."""
    title: str
    content: Optional[str] = None
    tags: Optional[List[str]] = None
    project_id: Optional[str] = None
    folder_id: Optional[str] = None


@strawberry.input
class UpdateDocumentInput:
    """Input for updating a document."""
    title: Optional[str] = None
    content: Optional[str] = None
    tags: Optional[List[str]] = None
    is_favorite: Optional[bool] = None
    project_id: Optional[str] = None
    folder_id: Optional[str] = None


@strawberry.input
class SearchDocumentsInput:
    """Input for document search."""
    query: str
    tags: Optional[List[str]] = None
    project_id: Optional[str] = None
    is_favorite: Optional[bool] = None
    include_deleted: Optional[bool] = False
    limit: Optional[int] = 20
    offset: Optional[int] = 0


def document_to_type(doc: Document) -> DocumentType:
    """Convert SQLAlchemy model to GraphQL type."""
    return DocumentType(
        id=strawberry.ID(str(doc.id)),
        title=doc.title,
        content=doc.content,
        word_count=doc.word_count,
        created_at=doc.created_at,
        updated_at=doc.updated_at,
        deleted_at=doc.deleted_at,
        version=doc.version,
        tags=doc.tags or [],
        is_favorite=doc.is_favorite,
        project_id=str(doc.project_id) if doc.project_id else None,
        folder_id=str(doc.folder_id) if doc.folder_id else None,
    )


@strawberry.type
class DocumentQuery:
    """Document query resolvers."""

    @strawberry.field
    async def document(
        self,
        info: Info,
        id: strawberry.ID,
    ) -> Optional[DocumentType]:
        """Get a single document by ID."""
        db: AsyncSession = info.context["db"]
        
        result = await db.execute(
            select(Document).where(Document.id == UUID(str(id)))
        )
        doc = result.scalar_one_or_none()
        
        if not doc:
            return None
        
        return document_to_type(doc)

    @strawberry.field
    async def documents(
        self,
        info: Info,
        limit: int = 50,
        offset: int = 0,
        tags: Optional[List[str]] = None,
        project_id: Optional[str] = None,
        is_favorite: Optional[bool] = None,
        include_deleted: bool = False,
    ) -> DocumentListResult:
        """List documents with optional filtering."""
        db: AsyncSession = info.context["db"]
        
        # Build query
        query = select(Document)
        
        # Filters
        if not include_deleted:
            query = query.where(Document.deleted_at.is_(None))
        
        if tags:
            # Filter by any matching tag
            query = query.where(Document.tags.overlap(tags))
        
        if project_id:
            query = query.where(Document.project_id == UUID(project_id))
        
        if is_favorite is not None:
            query = query.where(Document.is_favorite == is_favorite)
        
        # Count total
        count_query = select(func.count()).select_from(query.subquery())
        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0
        
        # Apply pagination and ordering
        query = query.order_by(Document.updated_at.desc())
        query = query.offset(offset).limit(limit)
        
        result = await db.execute(query)
        docs = result.scalars().all()
        
        return DocumentListResult(
            documents=[document_to_type(d) for d in docs],
            total=total,
            has_more=offset + len(docs) < total,
        )

    @strawberry.field
    async def search_documents(
        self,
        info: Info,
        input: SearchDocumentsInput,
    ) -> List[DocumentSearchResult]:
        """Search documents by title and content."""
        db: AsyncSession = info.context["db"]
        
        query_text = input.query.strip().lower()
        
        if not query_text:
            return []
        
        # Build search query
        query = select(Document)
        
        # Text search conditions
        title_match = func.lower(Document.title).contains(query_text)
        content_match = func.lower(Document.content).contains(query_text)
        
        query = query.where(or_(title_match, content_match))
        
        # Additional filters
        if not input.include_deleted:
            query = query.where(Document.deleted_at.is_(None))
        
        if input.tags:
            query = query.where(Document.tags.overlap(input.tags))
        
        if input.project_id:
            query = query.where(Document.project_id == UUID(input.project_id))
        
        if input.is_favorite:
            query = query.where(Document.is_favorite == True)
        
        # Apply pagination
        query = query.offset(input.offset or 0).limit(input.limit or 20)
        
        result = await db.execute(query)
        docs = result.scalars().all()
        
        # Calculate relevance and matched fields
        search_results = []
        for doc in docs:
            matched_fields = []
            relevance = 0.0
            
            title_lower = doc.title.lower()
            content_lower = (doc.content or "").lower()
            
            if query_text in title_lower:
                matched_fields.append("title")
                # Higher weight for title matches
                if title_lower.startswith(query_text):
                    relevance += 1.0
                else:
                    relevance += 0.8
            
            if query_text in content_lower:
                matched_fields.append("content")
                # Count occurrences
                occurrences = content_lower.count(query_text)
                relevance += min(0.5 + (occurrences * 0.1), 0.9)
            
            search_results.append(
                DocumentSearchResult(
                    document=document_to_type(doc),
                    relevance=relevance,
                    matched_fields=matched_fields,
                )
            )
        
        # Sort by relevance
        search_results.sort(key=lambda r: r.relevance, reverse=True)
        
        return search_results

    @strawberry.field
    async def document_versions(
        self,
        info: Info,
        document_id: strawberry.ID,
        limit: int = 50,
    ) -> List[DocumentVersion]:
        """Get version history for a document."""
        db: AsyncSession = info.context["db"]
        
        result = await db.execute(
            select(Version)
            .where(Version.document_id == UUID(str(document_id)))
            .order_by(Version.version.desc())
            .limit(limit)
        )
        versions = result.scalars().all()
        
        return [
            DocumentVersion(
                id=strawberry.ID(str(v.id)),
                document_id=strawberry.ID(str(v.document_id)),
                content=v.content or "",
                version=v.version,
                word_count=v.word_count,
                created_at=v.created_at,
            )
            for v in versions
        ]


@strawberry.type
class DocumentMutation:
    """Document mutation resolvers."""

    @strawberry.mutation
    async def create_document(
        self,
        info: Info,
        input: CreateDocumentInput,
    ) -> DocumentType:
        """Create a new document."""
        db: AsyncSession = info.context["db"]
        now = datetime.now(timezone.utc)
        
        content = input.content or ""
        word_count = len(content.split()) if content.strip() else 0
        
        doc = Document(
            title=input.title,
            content=content,
            word_count=word_count,
            created_at=now,
            updated_at=now,
            version=1,
            tags=input.tags or [],
            is_favorite=False,
            project_id=UUID(input.project_id) if input.project_id else None,
            folder_id=UUID(input.folder_id) if input.folder_id else None,
        )
        
        db.add(doc)
        await db.commit()
        await db.refresh(doc)
        
        # Create initial version
        version = Version(
            document_id=doc.id,
            content=content,
            version=1,
            word_count=word_count,
            created_at=now,
        )
        db.add(version)
        await db.commit()
        
        return document_to_type(doc)

    @strawberry.mutation
    async def update_document(
        self,
        info: Info,
        id: strawberry.ID,
        input: UpdateDocumentInput,
    ) -> Optional[DocumentType]:
        """Update an existing document."""
        db: AsyncSession = info.context["db"]
        
        result = await db.execute(
            select(Document).where(Document.id == UUID(str(id)))
        )
        doc = result.scalar_one_or_none()
        
        if not doc:
            return None
        
        now = datetime.now(timezone.utc)
        
        # Apply updates
        if input.title is not None:
            doc.title = input.title
        
        if input.content is not None:
            doc.content = input.content
            doc.word_count = len(input.content.split()) if input.content.strip() else 0
            doc.version += 1
            
            # Create new version
            version = Version(
                document_id=doc.id,
                content=input.content,
                version=doc.version,
                word_count=doc.word_count,
                created_at=now,
            )
            db.add(version)
        
        if input.tags is not None:
            doc.tags = input.tags
        
        if input.is_favorite is not None:
            doc.is_favorite = input.is_favorite
        
        if input.project_id is not None:
            doc.project_id = UUID(input.project_id) if input.project_id else None
        
        if input.folder_id is not None:
            doc.folder_id = UUID(input.folder_id) if input.folder_id else None
        
        doc.updated_at = now
        
        await db.commit()
        await db.refresh(doc)
        
        return document_to_type(doc)

    @strawberry.mutation
    async def delete_document(
        self,
        info: Info,
        id: strawberry.ID,
        permanent: bool = False,
    ) -> bool:
        """Delete a document (soft delete by default)."""
        db: AsyncSession = info.context["db"]
        
        result = await db.execute(
            select(Document).where(Document.id == UUID(str(id)))
        )
        doc = result.scalar_one_or_none()
        
        if not doc:
            return False
        
        if permanent:
            await db.delete(doc)
        else:
            doc.deleted_at = datetime.now(timezone.utc)
        
        await db.commit()
        return True

    @strawberry.mutation
    async def restore_document(
        self,
        info: Info,
        id: strawberry.ID,
    ) -> Optional[DocumentType]:
        """Restore a soft-deleted document."""
        db: AsyncSession = info.context["db"]
        
        result = await db.execute(
            select(Document).where(
                and_(
                    Document.id == UUID(str(id)),
                    Document.deleted_at.is_not(None),
                )
            )
        )
        doc = result.scalar_one_or_none()
        
        if not doc:
            return None
        
        doc.deleted_at = None
        doc.updated_at = datetime.now(timezone.utc)
        
        await db.commit()
        await db.refresh(doc)
        
        return document_to_type(doc)

    @strawberry.mutation
    async def add_tags(
        self,
        info: Info,
        id: strawberry.ID,
        tags: List[str],
    ) -> Optional[DocumentType]:
        """Add tags to a document."""
        db: AsyncSession = info.context["db"]
        
        result = await db.execute(
            select(Document).where(Document.id == UUID(str(id)))
        )
        doc = result.scalar_one_or_none()
        
        if not doc:
            return None
        
        # Merge tags
        existing_tags = set(doc.tags or [])
        existing_tags.update(tags)
        doc.tags = list(existing_tags)
        doc.updated_at = datetime.now(timezone.utc)
        
        await db.commit()
        await db.refresh(doc)
        
        return document_to_type(doc)

    @strawberry.mutation
    async def remove_tags(
        self,
        info: Info,
        id: strawberry.ID,
        tags: List[str],
    ) -> Optional[DocumentType]:
        """Remove tags from a document."""
        db: AsyncSession = info.context["db"]
        
        result = await db.execute(
            select(Document).where(Document.id == UUID(str(id)))
        )
        doc = result.scalar_one_or_none()
        
        if not doc:
            return None
        
        # Remove tags
        existing_tags = set(doc.tags or [])
        for tag in tags:
            existing_tags.discard(tag)
        doc.tags = list(existing_tags)
        doc.updated_at = datetime.now(timezone.utc)
        
        await db.commit()
        await db.refresh(doc)
        
        return document_to_type(doc)

    @strawberry.mutation
    async def toggle_favorite(
        self,
        info: Info,
        id: strawberry.ID,
    ) -> Optional[DocumentType]:
        """Toggle document favorite status."""
        db: AsyncSession = info.context["db"]
        
        result = await db.execute(
            select(Document).where(Document.id == UUID(str(id)))
        )
        doc = result.scalar_one_or_none()
        
        if not doc:
            return None
        
        doc.is_favorite = not doc.is_favorite
        doc.updated_at = datetime.now(timezone.utc)
        
        await db.commit()
        await db.refresh(doc)
        
        return document_to_type(doc)
