"""
AI Service Base (T096)

Base class for AI service providers and shared utilities.
Handles provider configuration, request formatting, and response parsing.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from enum import Enum
from typing import AsyncIterator, Optional, Any
import httpx
import json
import asyncio
from datetime import datetime
import logging

logger = logging.getLogger(__name__)


class AIProviderType(str, Enum):
    """Supported AI provider types."""
    OPENAI = "openai"
    ANTHROPIC = "anthropic"
    LOCAL = "local"


@dataclass
class ModelInfo:
    """Information about an AI model."""
    id: str
    name: str
    provider: AIProviderType
    max_tokens: int = 4096
    supports_streaming: bool = True
    supports_functions: bool = False
    input_cost_per_1k: float = 0.0
    output_cost_per_1k: float = 0.0


@dataclass
class ChatMessage:
    """A chat message for conversation."""
    role: str  # 'system', 'user', 'assistant'
    content: str
    name: Optional[str] = None


@dataclass
class CompletionRequest:
    """Request for text completion or chat."""
    messages: list[ChatMessage]
    model: Optional[str] = None
    max_tokens: int = 1024
    temperature: float = 0.7
    top_p: float = 1.0
    stop: Optional[list[str]] = None
    stream: bool = False
    user_id: Optional[str] = None
    session_id: Optional[str] = None


@dataclass
class CompletionResponse:
    """Response from text completion."""
    content: str
    model: str
    finish_reason: str
    usage: dict = field(default_factory=dict)
    latency_ms: float = 0.0
    created_at: datetime = field(default_factory=datetime.utcnow)


@dataclass
class StreamChunk:
    """A chunk of streamed response."""
    content: str
    finish_reason: Optional[str] = None
    index: int = 0


class AIServiceError(Exception):
    """Base exception for AI service errors."""
    def __init__(
        self,
        message: str,
        provider: Optional[AIProviderType] = None,
        status_code: Optional[int] = None,
        retryable: bool = False
    ):
        super().__init__(message)
        self.provider = provider
        self.status_code = status_code
        self.retryable = retryable


class RateLimitError(AIServiceError):
    """Rate limit exceeded error."""
    def __init__(self, message: str, provider: AIProviderType, retry_after: Optional[int] = None):
        super().__init__(message, provider, status_code=429, retryable=True)
        self.retry_after = retry_after


class AuthenticationError(AIServiceError):
    """Authentication failed error."""
    def __init__(self, message: str, provider: AIProviderType):
        super().__init__(message, provider, status_code=401, retryable=False)


class AIProvider(ABC):
    """Abstract base class for AI providers."""
    
    def __init__(
        self,
        api_key: Optional[str] = None,
        base_url: Optional[str] = None,
        default_model: Optional[str] = None,
        timeout: float = 60.0,
    ):
        self.api_key = api_key
        self.base_url = base_url
        self.default_model = default_model
        self.timeout = timeout
        self._client: Optional[httpx.AsyncClient] = None
        self._healthy = False
        self._last_health_check: Optional[datetime] = None
    
    @property
    @abstractmethod
    def provider_type(self) -> AIProviderType:
        """Return the provider type."""
        pass
    
    @abstractmethod
    async def complete(self, request: CompletionRequest) -> CompletionResponse:
        """Generate a completion."""
        pass
    
    @abstractmethod
    async def stream(self, request: CompletionRequest) -> AsyncIterator[StreamChunk]:
        """Stream a completion."""
        pass
    
    @abstractmethod
    async def list_models(self) -> list[ModelInfo]:
        """List available models."""
        pass
    
    async def get_client(self) -> httpx.AsyncClient:
        """Get or create the HTTP client."""
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(
                timeout=httpx.Timeout(self.timeout, connect=10.0),
                headers=self._get_headers(),
            )
        return self._client
    
    def _get_headers(self) -> dict[str, str]:
        """Get default headers for requests."""
        return {
            "Content-Type": "application/json",
        }
    
    async def health_check(self) -> bool:
        """Check if the provider is healthy."""
        try:
            models = await self.list_models()
            self._healthy = len(models) > 0
            self._last_health_check = datetime.utcnow()
            return self._healthy
        except Exception as e:
            logger.warning(f"Health check failed for {self.provider_type}: {e}")
            self._healthy = False
            self._last_health_check = datetime.utcnow()
            return False
    
    def is_healthy(self) -> bool:
        """Return cached health status."""
        return self._healthy
    
    async def close(self) -> None:
        """Close the HTTP client."""
        if self._client:
            await self._client.aclose()
            self._client = None


class ProviderRegistry:
    """Registry for AI providers with failover support."""
    
    def __init__(self):
        self._providers: dict[AIProviderType, AIProvider] = {}
        self._priority: list[AIProviderType] = [
            AIProviderType.OPENAI,
            AIProviderType.ANTHROPIC,
            AIProviderType.LOCAL,
        ]
    
    def register(self, provider: AIProvider) -> None:
        """Register a provider."""
        self._providers[provider.provider_type] = provider
    
    def unregister(self, provider_type: AIProviderType) -> None:
        """Unregister a provider."""
        self._providers.pop(provider_type, None)
    
    def get(self, provider_type: AIProviderType) -> Optional[AIProvider]:
        """Get a specific provider."""
        return self._providers.get(provider_type)
    
    def get_available(self) -> Optional[AIProvider]:
        """Get the first available (healthy) provider by priority."""
        for provider_type in self._priority:
            provider = self._providers.get(provider_type)
            if provider and provider.is_healthy():
                return provider
        
        # If no healthy provider, try first configured
        for provider_type in self._priority:
            if provider_type in self._providers:
                return self._providers[provider_type]
        
        return None
    
    async def complete_with_failover(
        self,
        request: CompletionRequest,
        max_retries: int = 2,
    ) -> CompletionResponse:
        """Complete with automatic failover on failure."""
        last_error: Optional[Exception] = None
        
        for provider_type in self._priority:
            provider = self._providers.get(provider_type)
            if not provider:
                continue
            
            for attempt in range(max_retries):
                try:
                    return await provider.complete(request)
                except RateLimitError as e:
                    logger.warning(f"Rate limit on {provider_type}, attempt {attempt + 1}")
                    if e.retry_after:
                        await asyncio.sleep(min(e.retry_after, 10))
                    else:
                        await asyncio.sleep(2 ** attempt)
                    last_error = e
                except AIServiceError as e:
                    if not e.retryable:
                        logger.error(f"Non-retryable error on {provider_type}: {e}")
                        last_error = e
                        break
                    logger.warning(f"Retryable error on {provider_type}, attempt {attempt + 1}")
                    await asyncio.sleep(2 ** attempt)
                    last_error = e
                except Exception as e:
                    logger.error(f"Unexpected error on {provider_type}: {e}")
                    last_error = e
                    break
        
        if last_error:
            raise last_error
        raise AIServiceError("No providers available", retryable=False)
    
    async def health_check_all(self) -> dict[AIProviderType, bool]:
        """Run health checks on all providers."""
        results = {}
        for provider_type, provider in self._providers.items():
            results[provider_type] = await provider.health_check()
        return results
    
    async def close_all(self) -> None:
        """Close all providers."""
        for provider in self._providers.values():
            await provider.close()


# Global registry instance
provider_registry = ProviderRegistry()


def format_system_prompt(
    action: str,
    context: Optional[str] = None,
    instructions: Optional[str] = None,
) -> str:
    """Format a system prompt for an AI action."""
    parts = [f"You are a professional writing assistant. Your task is to {action}."]
    
    if context:
        parts.append(f"\n\nContext:\n{context}")
    
    if instructions:
        parts.append(f"\n\nInstructions:\n{instructions}")
    
    parts.append("\n\nRespond with only the improved text, no explanations.")
    
    return "".join(parts)


def estimate_tokens(text: str) -> int:
    """Estimate token count for text (rough approximation)."""
    # Rough estimate: ~4 characters per token for English
    return len(text) // 4
