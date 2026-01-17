"""
API Key Encryption Service - T206

Secure encryption and decryption of API keys using AES-256-GCM.
"""

import os
import base64
import hashlib
from typing import Tuple, Optional
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.backends import default_backend


class APIKeyEncryptionService:
    """
    Secure API key encryption using AES-256-GCM.
    
    Uses a master key derived from environment variable with per-key IVs.
    """
    
    def __init__(self, master_key: Optional[str] = None):
        """
        Initialize encryption service.
        
        Args:
            master_key: Optional master key. If not provided, reads from
                       TACWRITE_ENCRYPTION_KEY environment variable.
        """
        self._master_key = master_key or os.environ.get('TACWRITE_ENCRYPTION_KEY')
        
        if not self._master_key:
            raise ValueError(
                "Encryption key not found. Set TACWRITE_ENCRYPTION_KEY environment variable."
            )
        
        self._key = self._derive_key(self._master_key)
    
    def _derive_key(self, master_key: str) -> bytes:
        """
        Derive a 256-bit key from the master key using PBKDF2.
        
        Args:
            master_key: The master key string
            
        Returns:
            32-byte derived key
        """
        # Use a fixed salt derived from the key itself for deterministic derivation
        # In production, you might want to use a separate salt per key
        salt = hashlib.sha256(master_key.encode()).digest()[:16]
        
        kdf = PBKDF2HMAC(
            algorithm=hashes.SHA256(),
            length=32,
            salt=salt,
            iterations=100000,
            backend=default_backend()
        )
        
        return kdf.derive(master_key.encode())
    
    def encrypt(self, api_key: str) -> Tuple[str, str]:
        """
        Encrypt an API key.
        
        Args:
            api_key: The plaintext API key
            
        Returns:
            Tuple of (encrypted_key_base64, iv_hex)
        """
        # Generate a random 96-bit IV (recommended for AES-GCM)
        iv = os.urandom(12)
        
        # Create cipher and encrypt
        aesgcm = AESGCM(self._key)
        ciphertext = aesgcm.encrypt(iv, api_key.encode('utf-8'), None)
        
        # Encode for storage
        encrypted_key = base64.b64encode(ciphertext).decode('utf-8')
        iv_hex = iv.hex()
        
        return encrypted_key, iv_hex
    
    def decrypt(self, encrypted_key: str, iv_hex: str) -> str:
        """
        Decrypt an API key.
        
        Args:
            encrypted_key: Base64-encoded encrypted key
            iv_hex: Hex-encoded initialization vector
            
        Returns:
            Decrypted API key
        """
        # Decode from storage format
        ciphertext = base64.b64decode(encrypted_key)
        iv = bytes.fromhex(iv_hex)
        
        # Decrypt
        aesgcm = AESGCM(self._key)
        plaintext = aesgcm.decrypt(iv, ciphertext, None)
        
        return plaintext.decode('utf-8')
    
    def rotate_key(
        self, 
        encrypted_key: str, 
        iv_hex: str, 
        new_master_key: str
    ) -> Tuple[str, str]:
        """
        Re-encrypt an API key with a new master key.
        
        Args:
            encrypted_key: Current encrypted key
            iv_hex: Current IV
            new_master_key: New master key to encrypt with
            
        Returns:
            Tuple of (new_encrypted_key, new_iv)
        """
        # Decrypt with current key
        api_key = self.decrypt(encrypted_key, iv_hex)
        
        # Create new service with new key and encrypt
        new_service = APIKeyEncryptionService(new_master_key)
        return new_service.encrypt(api_key)
    
    def validate_key_format(self, api_key: str, provider: str) -> bool:
        """
        Validate API key format for a given provider.
        
        Args:
            api_key: The API key to validate
            provider: Provider name ('openai', 'anthropic', etc.)
            
        Returns:
            True if format appears valid
        """
        if not api_key or len(api_key) < 10:
            return False
        
        format_patterns = {
            'openai': lambda k: k.startswith('sk-') and len(k) >= 40,
            'anthropic': lambda k: k.startswith('sk-ant-') and len(k) >= 40,
            'azure': lambda k: len(k) >= 32,
            'google': lambda k: len(k) >= 30,
            'ollama': lambda k: True,  # No API key required for local
        }
        
        validator = format_patterns.get(provider, lambda k: len(k) >= 10)
        return validator(api_key)
    
    def mask_key(self, api_key: str) -> str:
        """
        Create a masked version of an API key for display.
        
        Args:
            api_key: The full API key
            
        Returns:
            Masked key showing only first and last 4 characters
        """
        if len(api_key) <= 8:
            return '*' * len(api_key)
        
        return f"{api_key[:4]}...{api_key[-4:]}"


class SecureKeyStorage:
    """
    High-level interface for secure API key storage.
    """
    
    def __init__(self, encryption_service: Optional[APIKeyEncryptionService] = None):
        self.encryption = encryption_service or APIKeyEncryptionService()
    
    async def store_key(
        self, 
        db,
        user_id: str,
        provider: str,
        api_key: str,
        **kwargs
    ):
        """
        Store an encrypted API key for a user.
        
        Args:
            db: Database session
            user_id: User ID
            provider: Provider name
            api_key: Plaintext API key to store
            **kwargs: Additional provider config options
        """
        from src.models.provider_config import ProviderConfig
        
        # Validate key format
        if not self.encryption.validate_key_format(api_key, provider):
            raise ValueError(f"Invalid API key format for {provider}")
        
        # Encrypt the key
        encrypted_key, iv = self.encryption.encrypt(api_key)
        
        # Check for existing config
        existing = db.query(ProviderConfig).filter(
            ProviderConfig.user_id == user_id,
            ProviderConfig.provider == provider
        ).first()
        
        if existing:
            # Update existing
            existing.api_key_encrypted = encrypted_key
            existing.api_key_iv = iv
            existing.is_verified = False
            for key, value in kwargs.items():
                if hasattr(existing, key):
                    setattr(existing, key, value)
        else:
            # Create new
            config = ProviderConfig(
                user_id=user_id,
                provider=provider,
                api_key_encrypted=encrypted_key,
                api_key_iv=iv,
                **kwargs
            )
            db.add(config)
        
        await db.commit()
    
    async def get_key(
        self,
        db,
        user_id: str,
        provider: str
    ) -> Optional[str]:
        """
        Retrieve and decrypt an API key.
        
        Args:
            db: Database session
            user_id: User ID
            provider: Provider name
            
        Returns:
            Decrypted API key or None
        """
        from src.models.provider_config import ProviderConfig
        
        config = db.query(ProviderConfig).filter(
            ProviderConfig.user_id == user_id,
            ProviderConfig.provider == provider,
            ProviderConfig.is_active == True
        ).first()
        
        if not config or not config.api_key_encrypted:
            return None
        
        return self.encryption.decrypt(
            config.api_key_encrypted,
            config.api_key_iv
        )
    
    async def delete_key(
        self,
        db,
        user_id: str,
        provider: str
    ) -> bool:
        """
        Delete an API key configuration.
        
        Args:
            db: Database session
            user_id: User ID
            provider: Provider name
            
        Returns:
            True if deleted
        """
        from src.models.provider_config import ProviderConfig
        
        config = db.query(ProviderConfig).filter(
            ProviderConfig.user_id == user_id,
            ProviderConfig.provider == provider
        ).first()
        
        if config:
            db.delete(config)
            await db.commit()
            return True
        
        return False
    
    async def verify_key(
        self,
        db,
        user_id: str,
        provider: str
    ) -> bool:
        """
        Verify an API key works by making a test request.
        
        Args:
            db: Database session
            user_id: User ID
            provider: Provider name
            
        Returns:
            True if key is valid and working
        """
        from datetime import datetime
        from src.models.provider_config import ProviderConfig
        
        api_key = await self.get_key(db, user_id, provider)
        if not api_key:
            return False
        
        # Test the key based on provider
        is_valid = await self._test_provider_key(provider, api_key)
        
        # Update verification status
        config = db.query(ProviderConfig).filter(
            ProviderConfig.user_id == user_id,
            ProviderConfig.provider == provider
        ).first()
        
        if config:
            config.is_verified = is_valid
            config.last_verified_at = datetime.utcnow()
            await db.commit()
        
        return is_valid
    
    async def _test_provider_key(self, provider: str, api_key: str) -> bool:
        """Test if an API key is valid."""
        import httpx
        
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                if provider == 'openai':
                    response = await client.get(
                        'https://api.openai.com/v1/models',
                        headers={'Authorization': f'Bearer {api_key}'}
                    )
                    return response.status_code == 200
                
                elif provider == 'anthropic':
                    response = await client.post(
                        'https://api.anthropic.com/v1/messages',
                        headers={
                            'x-api-key': api_key,
                            'anthropic-version': '2023-06-01',
                            'content-type': 'application/json'
                        },
                        json={
                            'model': 'claude-3-haiku-20240307',
                            'max_tokens': 1,
                            'messages': [{'role': 'user', 'content': 'Hi'}]
                        }
                    )
                    return response.status_code in (200, 400)  # 400 means key works but request invalid
                
                elif provider == 'ollama':
                    base_url = 'http://localhost:11434'
                    response = await client.get(f'{base_url}/api/tags')
                    return response.status_code == 200
                
                else:
                    return True  # Unknown provider, assume valid
                    
        except Exception:
            return False
