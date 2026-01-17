"""
Input Sanitization - T226

HTML/XSS sanitization, SQL injection prevention, and input validation.
"""

import re
import html
from typing import Any, Dict, List, Optional, Union
import bleach
from bleach.css_sanitizer import CSSSanitizer


# Allowed HTML tags for rich text
ALLOWED_TAGS = [
    'a', 'abbr', 'acronym', 'address', 'b', 'big', 'blockquote', 'br',
    'center', 'cite', 'code', 'col', 'colgroup', 'dd', 'del', 'dfn',
    'dir', 'div', 'dl', 'dt', 'em', 'font', 'h1', 'h2', 'h3', 'h4',
    'h5', 'h6', 'hr', 'i', 'img', 'ins', 'kbd', 'li', 'ol', 'p', 'pre',
    'q', 's', 'samp', 'small', 'span', 'strike', 'strong', 'sub', 'sup',
    'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'tt', 'u', 'ul', 'var',
]

# Allowed attributes per tag
ALLOWED_ATTRIBUTES = {
    '*': ['class', 'id', 'style', 'title', 'dir', 'lang'],
    'a': ['href', 'target', 'rel', 'name'],
    'abbr': ['title'],
    'acronym': ['title'],
    'blockquote': ['cite'],
    'col': ['span', 'width'],
    'colgroup': ['span', 'width'],
    'img': ['src', 'alt', 'title', 'width', 'height', 'loading'],
    'ol': ['start', 'type'],
    'q': ['cite'],
    'table': ['border', 'cellpadding', 'cellspacing', 'summary', 'width'],
    'td': ['colspan', 'rowspan', 'width', 'valign', 'align'],
    'th': ['colspan', 'rowspan', 'width', 'valign', 'align', 'scope'],
    'tr': ['valign', 'align'],
    'ul': ['type'],
}

# Allowed CSS properties
ALLOWED_CSS_PROPERTIES = [
    'background-color', 'border', 'border-color', 'border-radius',
    'border-style', 'border-width', 'color', 'display', 'float',
    'font', 'font-family', 'font-size', 'font-style', 'font-weight',
    'height', 'line-height', 'margin', 'margin-bottom', 'margin-left',
    'margin-right', 'margin-top', 'padding', 'padding-bottom',
    'padding-left', 'padding-right', 'padding-top', 'text-align',
    'text-decoration', 'text-indent', 'vertical-align', 'white-space',
    'width',
]

# Allowed URL protocols
ALLOWED_PROTOCOLS = ['http', 'https', 'mailto', 'tel']


def sanitize_html(
    content: str,
    allowed_tags: List[str] = None,
    allowed_attributes: Dict[str, List[str]] = None,
    strip: bool = True,
    strip_comments: bool = True
) -> str:
    """
    Sanitize HTML content to prevent XSS attacks.
    
    Args:
        content: HTML content to sanitize
        allowed_tags: List of allowed HTML tags
        allowed_attributes: Dict of allowed attributes per tag
        strip: Remove disallowed tags entirely (vs escaping)
        strip_comments: Remove HTML comments
    
    Returns:
        Sanitized HTML string
    """
    if not content:
        return ""
    
    tags = allowed_tags or ALLOWED_TAGS
    attributes = allowed_attributes or ALLOWED_ATTRIBUTES
    
    css_sanitizer = CSSSanitizer(allowed_css_properties=ALLOWED_CSS_PROPERTIES)
    
    return bleach.clean(
        content,
        tags=tags,
        attributes=attributes,
        protocols=ALLOWED_PROTOCOLS,
        strip=strip,
        strip_comments=strip_comments,
        css_sanitizer=css_sanitizer
    )


def sanitize_plain_text(content: str) -> str:
    """
    Sanitize plain text by escaping HTML entities.
    
    Args:
        content: Text to sanitize
    
    Returns:
        HTML-escaped text
    """
    if not content:
        return ""
    
    return html.escape(content, quote=True)


def strip_all_html(content: str) -> str:
    """
    Remove all HTML tags and return plain text.
    
    Args:
        content: HTML content
    
    Returns:
        Plain text without HTML tags
    """
    if not content:
        return ""
    
    return bleach.clean(content, tags=[], strip=True)


def sanitize_filename(filename: str) -> str:
    """
    Sanitize a filename for safe storage.
    
    Args:
        filename: Original filename
    
    Returns:
        Sanitized filename
    """
    if not filename:
        return "unnamed"
    
    # Remove path separators
    filename = filename.replace('/', '_').replace('\\', '_')
    
    # Remove null bytes and control characters
    filename = re.sub(r'[\x00-\x1f\x7f]', '', filename)
    
    # Remove/replace problematic characters
    filename = re.sub(r'[<>:"|?*]', '_', filename)
    
    # Limit length
    max_length = 255
    name, ext = splitext_safe(filename)
    if len(filename) > max_length:
        name = name[:max_length - len(ext) - 1]
        filename = name + ext
    
    # Prevent empty filename
    if not filename or filename.isspace():
        filename = "unnamed"
    
    # Prevent hidden files on Unix
    if filename.startswith('.'):
        filename = '_' + filename[1:]
    
    return filename


def splitext_safe(filename: str) -> tuple:
    """Split filename and extension safely."""
    if '.' in filename:
        parts = filename.rsplit('.', 1)
        return parts[0], '.' + parts[1]
    return filename, ''


def sanitize_url(url: str, allowed_protocols: List[str] = None) -> Optional[str]:
    """
    Sanitize and validate a URL.
    
    Args:
        url: URL to sanitize
        allowed_protocols: List of allowed URL protocols
    
    Returns:
        Sanitized URL or None if invalid
    """
    if not url:
        return None
    
    protocols = allowed_protocols or ALLOWED_PROTOCOLS
    
    # Strip whitespace
    url = url.strip()
    
    # Check for javascript: and other dangerous protocols
    url_lower = url.lower().strip()
    if url_lower.startswith('javascript:') or url_lower.startswith('data:'):
        return None
    
    # Check protocol
    if '://' in url:
        protocol = url.split('://')[0].lower()
        if protocol not in protocols:
            return None
    elif url.startswith('//'):
        # Protocol-relative URL
        pass
    elif url.startswith('/') or url.startswith('#') or url.startswith('?'):
        # Relative URL
        pass
    elif url.startswith('mailto:') or url.startswith('tel:'):
        # Special protocols
        protocol = url.split(':')[0].lower()
        if protocol not in protocols:
            return None
    else:
        # Assume relative URL
        pass
    
    # Basic URL encoding for special characters
    url = url.replace(' ', '%20')
    
    return url


def sanitize_email(email: str) -> Optional[str]:
    """
    Validate and sanitize an email address.
    
    Args:
        email: Email address to validate
    
    Returns:
        Sanitized email or None if invalid
    """
    if not email:
        return None
    
    email = email.strip().lower()
    
    # Basic email regex (RFC 5322 simplified)
    pattern = r'^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'
    
    if re.match(pattern, email):
        return email
    
    return None


def sanitize_json_key(key: str) -> str:
    """
    Sanitize a JSON key to prevent injection.
    
    Args:
        key: JSON key to sanitize
    
    Returns:
        Sanitized key
    """
    if not key:
        return ""
    
    # Remove control characters
    key = re.sub(r'[\x00-\x1f\x7f]', '', key)
    
    # Limit to alphanumeric, underscore, and dash
    key = re.sub(r'[^a-zA-Z0-9_-]', '_', key)
    
    return key


def sanitize_search_query(query: str, max_length: int = 200) -> str:
    """
    Sanitize a search query.
    
    Args:
        query: Search query to sanitize
        max_length: Maximum allowed length
    
    Returns:
        Sanitized search query
    """
    if not query:
        return ""
    
    # Trim whitespace
    query = query.strip()
    
    # Limit length
    if len(query) > max_length:
        query = query[:max_length]
    
    # Remove special regex characters that could cause issues
    query = re.sub(r'[\\^$.|?*+()[\]{}]', ' ', query)
    
    # Collapse multiple spaces
    query = re.sub(r'\s+', ' ', query)
    
    return query.strip()


def sanitize_dict(
    data: Dict[str, Any],
    allowed_keys: Optional[List[str]] = None,
    sanitize_values: bool = True
) -> Dict[str, Any]:
    """
    Sanitize a dictionary, optionally filtering keys and sanitizing values.
    
    Args:
        data: Dictionary to sanitize
        allowed_keys: List of allowed keys (None = allow all)
        sanitize_values: Whether to sanitize string values
    
    Returns:
        Sanitized dictionary
    """
    if not data:
        return {}
    
    result = {}
    
    for key, value in data.items():
        # Filter keys
        if allowed_keys and key not in allowed_keys:
            continue
        
        # Sanitize key
        clean_key = sanitize_json_key(key)
        if not clean_key:
            continue
        
        # Sanitize value
        if sanitize_values:
            if isinstance(value, str):
                value = sanitize_plain_text(value)
            elif isinstance(value, dict):
                value = sanitize_dict(value, sanitize_values=True)
            elif isinstance(value, list):
                value = [
                    sanitize_plain_text(v) if isinstance(v, str)
                    else sanitize_dict(v, sanitize_values=True) if isinstance(v, dict)
                    else v
                    for v in value
                ]
        
        result[clean_key] = value
    
    return result


# SQL injection prevention helpers (use with parameterized queries)
def validate_identifier(identifier: str, max_length: int = 128) -> bool:
    """
    Validate that a string is safe to use as a SQL identifier.
    
    Note: Always use parameterized queries for values.
    This is for dynamic table/column names where parameterization isn't possible.
    
    Args:
        identifier: The identifier to validate
        max_length: Maximum allowed length
    
    Returns:
        True if safe, False otherwise
    """
    if not identifier:
        return False
    
    if len(identifier) > max_length:
        return False
    
    # Must start with letter or underscore
    # Can contain letters, digits, underscores
    pattern = r'^[a-zA-Z_][a-zA-Z0-9_]*$'
    
    return bool(re.match(pattern, identifier))


def escape_like_pattern(pattern: str) -> str:
    """
    Escape special characters in a LIKE pattern.
    
    Args:
        pattern: The pattern to escape
    
    Returns:
        Escaped pattern safe for LIKE queries
    """
    if not pattern:
        return ""
    
    # Escape special LIKE characters
    pattern = pattern.replace('\\', '\\\\')
    pattern = pattern.replace('%', '\\%')
    pattern = pattern.replace('_', '\\_')
    
    return pattern
