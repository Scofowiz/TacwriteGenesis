"""
Security Middleware - T225

Content Security Policy, security headers, and request protection.
"""

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp
from typing import Dict, List, Optional, Callable
import hashlib
import secrets
import os


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Middleware to add security headers to all responses.
    
    Implements:
    - Content Security Policy (CSP)
    - X-Content-Type-Options
    - X-Frame-Options
    - X-XSS-Protection
    - Referrer-Policy
    - Permissions-Policy
    - Strict-Transport-Security (HSTS)
    """
    
    def __init__(
        self,
        app: ASGIApp,
        csp_policy: Optional[Dict[str, List[str]]] = None,
        hsts_max_age: int = 31536000,  # 1 year
        enable_hsts: bool = True,
        frame_options: str = "DENY",
        content_type_nosniff: bool = True,
        referrer_policy: str = "strict-origin-when-cross-origin",
        permissions_policy: Optional[Dict[str, List[str]]] = None,
        report_uri: Optional[str] = None,
    ):
        super().__init__(app)
        self.csp_policy = csp_policy or self._default_csp_policy()
        self.hsts_max_age = hsts_max_age
        self.enable_hsts = enable_hsts
        self.frame_options = frame_options
        self.content_type_nosniff = content_type_nosniff
        self.referrer_policy = referrer_policy
        self.permissions_policy = permissions_policy or self._default_permissions_policy()
        self.report_uri = report_uri
    
    def _default_csp_policy(self) -> Dict[str, List[str]]:
        """Default CSP policy for a typical web application."""
        return {
            "default-src": ["'self'"],
            "script-src": ["'self'", "'unsafe-inline'", "'unsafe-eval'"],  # Adjust for production
            "style-src": ["'self'", "'unsafe-inline'"],  # For inline styles
            "img-src": ["'self'", "data:", "blob:", "https:"],
            "font-src": ["'self'", "data:"],
            "connect-src": ["'self'", "wss:", "https:"],  # For WebSocket and API calls
            "media-src": ["'self'"],
            "object-src": ["'none'"],
            "frame-ancestors": ["'none'"],
            "base-uri": ["'self'"],
            "form-action": ["'self'"],
            "upgrade-insecure-requests": [],
        }
    
    def _default_permissions_policy(self) -> Dict[str, List[str]]:
        """Default Permissions-Policy to restrict browser features."""
        return {
            "accelerometer": [],
            "camera": [],
            "geolocation": [],
            "gyroscope": [],
            "magnetometer": [],
            "microphone": [],
            "payment": [],
            "usb": [],
            "interest-cohort": [],  # Disable FLoC
        }
    
    def _build_csp_header(self, nonce: Optional[str] = None) -> str:
        """Build CSP header string from policy dict."""
        directives = []
        
        for directive, values in self.csp_policy.items():
            if nonce and directive in ("script-src", "style-src"):
                values = values + [f"'nonce-{nonce}'"]
            
            if values:
                directives.append(f"{directive} {' '.join(values)}")
            else:
                directives.append(directive)
        
        if self.report_uri:
            directives.append(f"report-uri {self.report_uri}")
        
        return "; ".join(directives)
    
    def _build_permissions_policy(self) -> str:
        """Build Permissions-Policy header string."""
        policies = []
        
        for feature, origins in self.permissions_policy.items():
            if not origins:
                policies.append(f"{feature}=()")
            else:
                origins_str = " ".join(f'"{o}"' for o in origins)
                policies.append(f"{feature}=({origins_str})")
        
        return ", ".join(policies)
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Generate nonce for inline scripts/styles
        nonce = secrets.token_urlsafe(16)
        request.state.csp_nonce = nonce
        
        # Process request
        response = await call_next(request)
        
        # Add security headers
        
        # Content Security Policy
        response.headers["Content-Security-Policy"] = self._build_csp_header(nonce)
        
        # Prevent MIME type sniffing
        if self.content_type_nosniff:
            response.headers["X-Content-Type-Options"] = "nosniff"
        
        # Clickjacking protection
        response.headers["X-Frame-Options"] = self.frame_options
        
        # XSS protection (for older browsers)
        response.headers["X-XSS-Protection"] = "1; mode=block"
        
        # Referrer policy
        response.headers["Referrer-Policy"] = self.referrer_policy
        
        # Permissions policy
        response.headers["Permissions-Policy"] = self._build_permissions_policy()
        
        # HSTS (only on HTTPS)
        if self.enable_hsts:
            response.headers["Strict-Transport-Security"] = (
                f"max-age={self.hsts_max_age}; includeSubDomains; preload"
            )
        
        # Cache control for sensitive pages
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store, max-age=0"
            response.headers["Pragma"] = "no-cache"
        
        return response


def get_csp_nonce(request: Request) -> Optional[str]:
    """Get the CSP nonce for the current request."""
    return getattr(request.state, "csp_nonce", None)


# Production-ready CSP policy
def get_production_csp_policy(api_domains: List[str] = None) -> Dict[str, List[str]]:
    """
    Get a strict CSP policy suitable for production.
    
    Args:
        api_domains: List of allowed API domains for connect-src
    """
    connect_src = ["'self'"]
    if api_domains:
        connect_src.extend(api_domains)
    
    return {
        "default-src": ["'self'"],
        "script-src": ["'self'"],  # No unsafe-inline or unsafe-eval
        "style-src": ["'self'"],
        "img-src": ["'self'", "data:", "https:"],
        "font-src": ["'self'"],
        "connect-src": connect_src,
        "media-src": ["'self'"],
        "object-src": ["'none'"],
        "frame-ancestors": ["'none'"],
        "base-uri": ["'self'"],
        "form-action": ["'self'"],
        "upgrade-insecure-requests": [],
        "block-all-mixed-content": [],
    }


# Configure middleware for FastAPI app
def configure_security_middleware(
    app,
    environment: str = "development",
    api_domains: List[str] = None,
    report_uri: str = None
):
    """
    Configure security middleware based on environment.
    
    Args:
        app: FastAPI application
        environment: 'development', 'staging', or 'production'
        api_domains: List of allowed API domains
        report_uri: URI for CSP violation reports
    """
    if environment == "production":
        csp_policy = get_production_csp_policy(api_domains)
        enable_hsts = True
    else:
        csp_policy = None  # Use defaults (more permissive)
        enable_hsts = False
    
    app.add_middleware(
        SecurityHeadersMiddleware,
        csp_policy=csp_policy,
        enable_hsts=enable_hsts,
        report_uri=report_uri,
    )


# Request validation middleware
class RequestValidationMiddleware(BaseHTTPMiddleware):
    """
    Middleware to validate incoming requests for security.
    """
    
    def __init__(
        self,
        app: ASGIApp,
        max_content_length: int = 10 * 1024 * 1024,  # 10MB
        allowed_content_types: List[str] = None,
    ):
        super().__init__(app)
        self.max_content_length = max_content_length
        self.allowed_content_types = allowed_content_types or [
            "application/json",
            "application/x-www-form-urlencoded",
            "multipart/form-data",
            "text/plain",
        ]
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Check content length
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > self.max_content_length:
            return Response(
                content="Request entity too large",
                status_code=413,
            )
        
        # Validate content type for POST/PUT/PATCH
        if request.method in ("POST", "PUT", "PATCH"):
            content_type = request.headers.get("content-type", "").split(";")[0].strip()
            if content_type and content_type not in self.allowed_content_types:
                return Response(
                    content="Unsupported media type",
                    status_code=415,
                )
        
        return await call_next(request)
