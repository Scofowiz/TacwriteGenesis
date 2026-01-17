"""
Rate limiting middleware using Redis.
"""

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Rate limiting middleware.
    - General API: 100 requests per minute
    - AI endpoints: 20 requests per minute
    """

    async def dispatch(self, request: Request, call_next) -> Response:
        # TODO: Implement Redis-based rate limiting
        # For now, pass through all requests
        response = await call_next(request)
        return response
