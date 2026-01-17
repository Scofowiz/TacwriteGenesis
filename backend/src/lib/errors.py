"""Custom error types for TacWrite application.

Provides a hierarchy of domain-specific exceptions for consistent
error handling across the application.
"""

from typing import Any


class TacWriteError(Exception):
    """Base exception for all TacWrite application errors."""
    
    def __init__(
        self,
        message: str,
        code: str = "TACWRITE_ERROR",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.details = details or {}
    
    def to_dict(self) -> dict[str, Any]:
        """Convert error to dictionary for API responses."""
        return {
            "error": {
                "code": self.code,
                "message": self.message,
                "details": self.details,
            }
        }


class ValidationError(TacWriteError):
    """Raised when input validation fails."""
    
    def __init__(
        self,
        message: str,
        field: str | None = None,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            message=message,
            code="VALIDATION_ERROR",
            details={"field": field, **(details or {})},
        )
        self.field = field


class AuthenticationError(TacWriteError):
    """Raised when authentication fails."""
    
    def __init__(
        self,
        message: str = "Authentication required",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            message=message,
            code="AUTHENTICATION_ERROR",
            details=details,
        )


class AuthorizationError(TacWriteError):
    """Raised when user lacks permission for an action."""
    
    def __init__(
        self,
        message: str = "Permission denied",
        required_permission: str | None = None,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            message=message,
            code="AUTHORIZATION_ERROR",
            details={"required_permission": required_permission, **(details or {})},
        )
        self.required_permission = required_permission


class NotFoundError(TacWriteError):
    """Raised when a requested resource is not found."""
    
    def __init__(
        self,
        resource_type: str,
        resource_id: str,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            message=f"{resource_type} not found: {resource_id}",
            code="NOT_FOUND",
            details={"resource_type": resource_type, "resource_id": resource_id, **(details or {})},
        )
        self.resource_type = resource_type
        self.resource_id = resource_id


class ConflictError(TacWriteError):
    """Raised when there's a conflict (e.g., version mismatch, duplicate)."""
    
    def __init__(
        self,
        message: str,
        conflict_type: str = "unknown",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            message=message,
            code="CONFLICT_ERROR",
            details={"conflict_type": conflict_type, **(details or {})},
        )
        self.conflict_type = conflict_type


class RateLimitError(TacWriteError):
    """Raised when rate limit is exceeded."""
    
    def __init__(
        self,
        message: str = "Rate limit exceeded",
        retry_after: int | None = None,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            message=message,
            code="RATE_LIMIT_ERROR",
            details={"retry_after": retry_after, **(details or {})},
        )
        self.retry_after = retry_after


class ExternalServiceError(TacWriteError):
    """Raised when an external service (AI, storage) fails."""
    
    def __init__(
        self,
        service: str,
        message: str,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            message=f"{service} error: {message}",
            code="EXTERNAL_SERVICE_ERROR",
            details={"service": service, **(details or {})},
        )
        self.service = service
