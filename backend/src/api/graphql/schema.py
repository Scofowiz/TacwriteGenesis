"""
GraphQL Schema Definition
"""

import strawberry
from strawberry.types import Info


@strawberry.type
class Query:
    """Root GraphQL Query type."""

    @strawberry.field
    def health(self) -> str:
        """Health check query."""
        return "ok"

    @strawberry.field
    def version(self) -> str:
        """API version query."""
        return "0.1.0"


@strawberry.type
class Mutation:
    """Root GraphQL Mutation type."""

    @strawberry.mutation
    def ping(self) -> str:
        """Ping mutation for testing."""
        return "pong"


schema = strawberry.Schema(query=Query, mutation=Mutation)
