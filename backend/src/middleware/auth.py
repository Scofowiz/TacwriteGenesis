"""JWT authentication middleware for TacWrite.

Provides authentication middleware and utilities for verifying
JWT tokens and extracting user information.
"""

import os
from datetime import datetime, timedelta, timezone
from typing import Annotated, Any

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from ..lib.errors import AuthenticationError, AuthorizationError


# Configuration
JWT_SECRET = os.getenv("JWT_SECRET", "dev-secret-change-in-production")
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24
JWT_REFRESH_EXPIRATION_DAYS = 7

# Security scheme
bearer_scheme = HTTPBearer(auto_error=False)


class TokenPayload:
    """Parsed JWT token payload."""
    
    def __init__(self, payload: dict[str, Any]) -> None:
        self.user_id: str = payload.get("sub", "")
        self.email: str = payload.get("email", "")
        self.exp: datetime = datetime.fromtimestamp(payload.get("exp", 0), tz=timezone.utc)
        self.iat: datetime = datetime.fromtimestamp(payload.get("iat", 0), tz=timezone.utc)
        self.token_type: str = payload.get("type", "access")
        self.raw = payload
    
    @property
    def is_expired(self) -> bool:
        """Check if the token is expired."""
        return datetime.now(timezone.utc) > self.exp


def create_access_token(
    user_id: str,
    email: str,
    additional_claims: dict[str, Any] | None = None,
) -> str:
    """Create a JWT access token.
    
    Args:
        user_id: The user's unique identifier.
        email: The user's email address.
        additional_claims: Optional additional claims to include.
        
    Returns:
        The encoded JWT token string.
    """
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "email": email,
        "type": "access",
        "iat": now,
        "exp": now + timedelta(hours=JWT_EXPIRATION_HOURS),
        **(additional_claims or {}),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    """Create a JWT refresh token.
    
    Args:
        user_id: The user's unique identifier.
        
    Returns:
        The encoded JWT refresh token string.
    """
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "type": "refresh",
        "iat": now,
        "exp": now + timedelta(days=JWT_REFRESH_EXPIRATION_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> TokenPayload:
    """Decode and validate a JWT token.
    
    Args:
        token: The JWT token string.
        
    Returns:
        The parsed token payload.
        
    Raises:
        AuthenticationError: If the token is invalid or expired.
    """
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return TokenPayload(payload)
    except jwt.ExpiredSignatureError:
        raise AuthenticationError("Token has expired")
    except jwt.InvalidTokenError as e:
        raise AuthenticationError(f"Invalid token: {str(e)}")


async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> TokenPayload:
    """Dependency to get the current authenticated user.
    
    Args:
        credentials: The HTTP Authorization credentials.
        
    Returns:
        The parsed token payload with user information.
        
    Raises:
        HTTPException: If authentication fails.
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    try:
        token_payload = decode_token(credentials.credentials)
        if token_payload.token_type != "access":
            raise AuthenticationError("Invalid token type")
        return token_payload
    except AuthenticationError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_optional_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> TokenPayload | None:
    """Dependency to optionally get the current user.
    
    Returns None if no valid authentication is provided instead of raising.
    Useful for endpoints that have different behavior for authenticated users.
    
    Args:
        credentials: The HTTP Authorization credentials.
        
    Returns:
        The parsed token payload or None.
    """
    if credentials is None:
        return None
    
    try:
        token_payload = decode_token(credentials.credentials)
        if token_payload.token_type != "access":
            return None
        return token_payload
    except AuthenticationError:
        return None


def require_permission(permission: str):
    """Decorator factory to require a specific permission.
    
    Args:
        permission: The required permission name.
        
    Returns:
        A dependency that checks for the permission.
    """
    async def check_permission(
        user: Annotated[TokenPayload, Depends(get_current_user)],
    ) -> TokenPayload:
        # TODO: Implement permission checking against user roles
        # For now, all authenticated users have all permissions
        return user
    
    return check_permission


# Type aliases for common dependencies
CurrentUser = Annotated[TokenPayload, Depends(get_current_user)]
OptionalUser = Annotated[TokenPayload | None, Depends(get_optional_user)]
