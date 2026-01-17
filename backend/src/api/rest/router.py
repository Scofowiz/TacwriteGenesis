"""REST API router configuration.

Aggregates all REST endpoint routers for the TacWrite API.
"""

from fastapi import APIRouter

# Main API router
api_router = APIRouter(prefix="/api/v1")


# Health check endpoint (duplicated from main for REST API consistency)
@api_router.get("/health")
async def health_check() -> dict[str, str]:
    """REST API health check endpoint."""
    return {"status": "healthy", "api": "v1"}


# TODO: Add document routes
# from .documents import router as documents_router
# api_router.include_router(documents_router, prefix="/documents", tags=["documents"])

# TODO: Add user routes
# from .users import router as users_router
# api_router.include_router(users_router, prefix="/users", tags=["users"])

# TODO: Add AI routes
# from .ai import router as ai_router
# api_router.include_router(ai_router, prefix="/ai", tags=["ai"])

# TODO: Add sync routes
# from .sync import router as sync_router
# api_router.include_router(sync_router, prefix="/sync", tags=["sync"])
