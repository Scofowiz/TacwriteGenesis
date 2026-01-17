"""Encryption and hashing utilities for TacWrite.

Provides password hashing with bcrypt and symmetric encryption
for sensitive data like API keys.
"""

import base64
import hashlib
import secrets
from typing import Tuple

import bcrypt


# Password hashing
def hash_password(password: str) -> str:
    """Hash a password using bcrypt.
    
    Args:
        password: The plaintext password to hash.
        
    Returns:
        The bcrypt hash as a string.
    """
    salt = bcrypt.gensalt(rounds=12)
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    """Verify a password against a bcrypt hash.
    
    Args:
        password: The plaintext password to verify.
        hashed: The bcrypt hash to check against.
        
    Returns:
        True if the password matches, False otherwise.
    """
    return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))


# Token generation
def generate_token(length: int = 32) -> str:
    """Generate a cryptographically secure random token.
    
    Args:
        length: The number of random bytes (token will be 2x this in hex).
        
    Returns:
        A hex-encoded random token string.
    """
    return secrets.token_hex(length)


def generate_url_safe_token(length: int = 32) -> str:
    """Generate a URL-safe random token.
    
    Args:
        length: The number of random bytes.
        
    Returns:
        A URL-safe base64-encoded token string.
    """
    return secrets.token_urlsafe(length)


# Symmetric encryption for API keys
# Note: In production, consider using cryptography library for AES-256-GCM
def derive_key(secret: str, salt: bytes | None = None) -> Tuple[bytes, bytes]:
    """Derive an encryption key from a secret using PBKDF2.
    
    Args:
        secret: The secret to derive the key from.
        salt: Optional salt bytes. If None, generates new salt.
        
    Returns:
        Tuple of (derived_key, salt).
    """
    if salt is None:
        salt = secrets.token_bytes(16)
    
    key = hashlib.pbkdf2_hmac(
        "sha256",
        secret.encode("utf-8"),
        salt,
        iterations=100000,
        dklen=32,
    )
    return key, salt


def simple_encrypt(plaintext: str, key: bytes) -> str:
    """Simple XOR-based encryption for non-critical data.
    
    WARNING: This is NOT suitable for high-security data.
    For production API key encryption, use AES-256-GCM from cryptography library.
    
    Args:
        plaintext: The text to encrypt.
        key: The encryption key.
        
    Returns:
        Base64-encoded encrypted string.
    """
    plaintext_bytes = plaintext.encode("utf-8")
    encrypted = bytes(b ^ key[i % len(key)] for i, b in enumerate(plaintext_bytes))
    return base64.b64encode(encrypted).decode("utf-8")


def simple_decrypt(ciphertext: str, key: bytes) -> str:
    """Decrypt simple XOR-encrypted data.
    
    Args:
        ciphertext: The base64-encoded encrypted text.
        key: The encryption key.
        
    Returns:
        The decrypted plaintext.
    """
    encrypted = base64.b64decode(ciphertext.encode("utf-8"))
    decrypted = bytes(b ^ key[i % len(key)] for i, b in enumerate(encrypted))
    return decrypted.decode("utf-8")


# Hash utilities
def hash_api_key(api_key: str) -> str:
    """Create a SHA-256 hash of an API key for storage.
    
    The hash is used to look up API keys without storing them in plaintext.
    
    Args:
        api_key: The API key to hash.
        
    Returns:
        Hex-encoded SHA-256 hash.
    """
    return hashlib.sha256(api_key.encode("utf-8")).hexdigest()


def constant_time_compare(a: str, b: str) -> bool:
    """Compare two strings in constant time to prevent timing attacks.
    
    Args:
        a: First string.
        b: Second string.
        
    Returns:
        True if strings are equal, False otherwise.
    """
    return secrets.compare_digest(a.encode("utf-8"), b.encode("utf-8"))
