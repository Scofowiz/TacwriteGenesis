"""
HTTPS Enforcement - T227

HTTPS redirect middleware and secure configuration.
"""

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp
from starlette.responses import RedirectResponse
from typing import Callable, List, Optional
import os


class HTTPSRedirectMiddleware(BaseHTTPMiddleware):
    """
    Middleware to redirect HTTP requests to HTTPS.
    
    Features:
    - Automatic HTTP to HTTPS redirect
    - Support for proxy headers (X-Forwarded-Proto)
    - Configurable exempt paths
    - Development mode bypass
    """
    
    def __init__(
        self,
        app: ASGIApp,
        enabled: bool = True,
        exempt_paths: Optional[List[str]] = None,
        exempt_hosts: Optional[List[str]] = None,
        redirect_status_code: int = 307,  # Temporary redirect preserves method
        trust_proxy_headers: bool = True,
    ):
        """
        Initialize HTTPS redirect middleware.
        
        Args:
            app: ASGI application
            enabled: Whether to enable HTTPS enforcement
            exempt_paths: Paths to exempt from redirect (e.g., health checks)
            exempt_hosts: Hosts to exempt (e.g., localhost)
            redirect_status_code: HTTP status code for redirect (307 or 301)
            trust_proxy_headers: Trust X-Forwarded-Proto header
        """
        super().__init__(app)
        self.enabled = enabled
        self.exempt_paths = exempt_paths or ["/health", "/healthz", "/ready", "/readyz"]
        self.exempt_hosts = exempt_hosts or ["localhost", "127.0.0.1", "0.0.0.0"]
        self.redirect_status_code = redirect_status_code
        self.trust_proxy_headers = trust_proxy_headers
    
    def _is_https(self, request: Request) -> bool:
        """Check if request is using HTTPS."""
        # Check direct scheme
        if request.url.scheme == "https":
            return True
        
        # Check proxy headers
        if self.trust_proxy_headers:
            forwarded_proto = request.headers.get("x-forwarded-proto", "").lower()
            if forwarded_proto == "https":
                return True
            
            # Some proxies use X-Forwarded-Ssl
            forwarded_ssl = request.headers.get("x-forwarded-ssl", "").lower()
            if forwarded_ssl == "on":
                return True
        
        return False
    
    def _is_exempt(self, request: Request) -> bool:
        """Check if request is exempt from HTTPS redirect."""
        # Check host
        host = request.url.hostname or ""
        if host in self.exempt_hosts:
            return True
        
        # Check path
        path = request.url.path
        for exempt_path in self.exempt_paths:
            if path.startswith(exempt_path):
                return True
        
        return False
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Skip if disabled
        if not self.enabled:
            return await call_next(request)
        
        # Skip if already HTTPS
        if self._is_https(request):
            return await call_next(request)
        
        # Skip exempt requests
        if self._is_exempt(request):
            return await call_next(request)
        
        # Build HTTPS URL
        https_url = request.url.replace(scheme="https")
        
        # Redirect to HTTPS
        return RedirectResponse(
            url=str(https_url),
            status_code=self.redirect_status_code
        )


class SecureCookiesMiddleware(BaseHTTPMiddleware):
    """
    Middleware to ensure cookies are secure in production.
    """
    
    def __init__(
        self,
        app: ASGIApp,
        secure: bool = True,
        httponly: bool = True,
        samesite: str = "lax",
    ):
        super().__init__(app)
        self.secure = secure
        self.httponly = httponly
        self.samesite = samesite
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        response = await call_next(request)
        
        # Process Set-Cookie headers
        cookies = response.headers.getlist("set-cookie")
        if cookies:
            # Remove existing Set-Cookie headers
            response.headers.pop("set-cookie", None)
            
            # Re-add with security attributes
            for cookie in cookies:
                # Skip if already has the attribute
                cookie_lower = cookie.lower()
                
                if self.secure and "secure" not in cookie_lower:
                    cookie += "; Secure"
                
                if self.httponly and "httponly" not in cookie_lower:
                    cookie += "; HttpOnly"
                
                if self.samesite and "samesite" not in cookie_lower:
                    cookie += f"; SameSite={self.samesite.capitalize()}"
                
                response.headers.append("set-cookie", cookie)
        
        return response


def configure_https_enforcement(
    app,
    environment: str = None,
    exempt_paths: List[str] = None,
):
    """
    Configure HTTPS enforcement based on environment.
    
    Args:
        app: FastAPI application
        environment: 'development', 'staging', or 'production'
        exempt_paths: Additional paths to exempt
    """
    env = environment or os.environ.get("TACWRITE_ENV", "development")
    
    # Default exempt paths
    default_exempt = ["/health", "/healthz", "/ready", "/readyz", "/.well-known"]
    all_exempt_paths = default_exempt + (exempt_paths or [])
    
    # Determine if HTTPS should be enforced
    enforce_https = env in ("production", "staging")
    
    if enforce_https:
        app.add_middleware(
            HTTPSRedirectMiddleware,
            enabled=True,
            exempt_paths=all_exempt_paths,
            exempt_hosts=["localhost", "127.0.0.1"],
            redirect_status_code=307,
            trust_proxy_headers=True,
        )
        
        app.add_middleware(
            SecureCookiesMiddleware,
            secure=True,
            httponly=True,
            samesite="lax",
        )


# TLS configuration recommendations
TLS_CONFIG = {
    "minimum_version": "TLSv1.2",
    "recommended_version": "TLSv1.3",
    "cipher_suites": [
        # TLS 1.3 ciphers (order doesn't matter)
        "TLS_AES_256_GCM_SHA384",
        "TLS_CHACHA20_POLY1305_SHA256",
        "TLS_AES_128_GCM_SHA256",
        # TLS 1.2 ciphers (order matters)
        "ECDHE-ECDSA-AES256-GCM-SHA384",
        "ECDHE-RSA-AES256-GCM-SHA384",
        "ECDHE-ECDSA-CHACHA20-POLY1305",
        "ECDHE-RSA-CHACHA20-POLY1305",
        "ECDHE-ECDSA-AES128-GCM-SHA256",
        "ECDHE-RSA-AES128-GCM-SHA256",
    ],
    "disabled_ciphers": [
        # Weak ciphers to disable
        "DES-CBC3-SHA",
        "RC4-SHA",
        "RC4-MD5",
        "DES-CBC-SHA",
        "EXP*",
        "NULL*",
        "aNULL",
        "eNULL",
    ],
    "hsts": {
        "max_age": 31536000,  # 1 year
        "include_subdomains": True,
        "preload": True,
    }
}


def get_uvicorn_ssl_config(cert_path: str, key_path: str) -> dict:
    """
    Get SSL configuration for Uvicorn server.
    
    Args:
        cert_path: Path to SSL certificate file
        key_path: Path to SSL private key file
    
    Returns:
        Dict of SSL configuration for Uvicorn
    """
    import ssl
    
    return {
        "ssl_keyfile": key_path,
        "ssl_certfile": cert_path,
        "ssl_version": ssl.TLSVersion.TLSv1_2,
        "ssl_ciphers": ":".join([
            "ECDHE+AESGCM",
            "ECDHE+CHACHA20",
            "DHE+AESGCM",
            "DHE+CHACHA20",
            "!aNULL",
            "!MD5",
            "!DSS",
        ]),
    }


# Certificate validation helper
def validate_certificate(cert_path: str) -> dict:
    """
    Validate an SSL certificate and return info.
    
    Args:
        cert_path: Path to certificate file
    
    Returns:
        Dict with certificate information
    """
    from datetime import datetime
    import ssl
    
    try:
        with open(cert_path, 'rb') as f:
            cert_data = f.read()
        
        # Parse certificate
        from cryptography import x509
        from cryptography.hazmat.backends import default_backend
        
        cert = x509.load_pem_x509_certificate(cert_data, default_backend())
        
        return {
            "valid": True,
            "subject": cert.subject.rfc4514_string(),
            "issuer": cert.issuer.rfc4514_string(),
            "not_before": cert.not_valid_before_utc.isoformat(),
            "not_after": cert.not_valid_after_utc.isoformat(),
            "is_expired": datetime.utcnow() > cert.not_valid_after_utc,
            "days_until_expiry": (cert.not_valid_after_utc - datetime.utcnow()).days,
            "serial_number": hex(cert.serial_number),
        }
    except Exception as e:
        return {
            "valid": False,
            "error": str(e),
        }
