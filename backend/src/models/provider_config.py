"""
Provider Configuration Model - T204

SQLAlchemy model for AI provider configuration and API keys.
"""

from datetime import datetime
from typing import Optional, List
from uuid import uuid4

from sqlalchemy import (
    Column, String, Boolean, Integer, Float, DateTime, Text, ForeignKey, JSON
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from src.db.base import Base


class ProviderConfig(Base):
    """AI Provider configuration and API key storage."""
    
    __tablename__ = "provider_configs"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    
    # Provider info
    provider = Column(String(50), nullable=False)  # 'openai', 'anthropic', 'ollama', 'azure'
    display_name = Column(String(100))
    
    # API Configuration
    api_key_encrypted = Column(Text)  # Encrypted API key
    api_key_iv = Column(String(32))   # Initialization vector for decryption
    base_url = Column(String(500))    # Custom base URL (for Ollama, Azure, etc.)
    organization_id = Column(String(100))  # OpenAI organization ID
    
    # Status
    is_active = Column(Boolean, default=True)
    is_default = Column(Boolean, default=False)
    is_verified = Column(Boolean, default=False)
    last_verified_at = Column(DateTime)
    
    # Model preferences
    default_model = Column(String(100))
    allowed_models = Column(JSON, default=list)
    
    # Rate limits and quotas
    rate_limit_rpm = Column(Integer)  # Requests per minute
    rate_limit_tpm = Column(Integer)  # Tokens per minute
    monthly_budget = Column(Float)    # Budget in USD
    current_month_usage = Column(Float, default=0.0)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="provider_configs")
    usage_records = relationship("ProviderUsage", back_populates="provider_config", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<ProviderConfig {self.provider} for user {self.user_id}>"


class ProviderUsage(Base):
    """Track usage per provider for billing and analytics."""
    
    __tablename__ = "provider_usage"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid4)
    provider_config_id = Column(UUID(as_uuid=True), ForeignKey("provider_configs.id"), nullable=False, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    
    # Usage details
    model = Column(String(100), nullable=False)
    operation_type = Column(String(50), nullable=False)  # 'completion', 'chat', 'embedding'
    
    # Token counts
    prompt_tokens = Column(Integer, default=0)
    completion_tokens = Column(Integer, default=0)
    total_tokens = Column(Integer, default=0)
    
    # Cost tracking
    estimated_cost = Column(Float, default=0.0)
    
    # Performance
    latency_ms = Column(Integer)
    success = Column(Boolean, default=True)
    error_message = Column(Text)
    
    # Context
    document_id = Column(UUID(as_uuid=True), ForeignKey("documents.id"))
    feature = Column(String(50))  # 'autocomplete', 'chat', 'narrative', 'ending'
    
    # Timestamp
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Relationships
    provider_config = relationship("ProviderConfig", back_populates="usage_records")
    
    def __repr__(self):
        return f"<ProviderUsage {self.model} {self.total_tokens} tokens>"


class ProviderModel(Base):
    """Available models for each provider."""
    
    __tablename__ = "provider_models"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid4)
    
    provider = Column(String(50), nullable=False, index=True)
    model_id = Column(String(100), nullable=False)
    display_name = Column(String(150))
    
    # Capabilities
    supports_chat = Column(Boolean, default=True)
    supports_completion = Column(Boolean, default=True)
    supports_function_calling = Column(Boolean, default=False)
    supports_vision = Column(Boolean, default=False)
    supports_streaming = Column(Boolean, default=True)
    
    # Limits
    max_tokens = Column(Integer)
    context_window = Column(Integer)
    
    # Pricing (per 1K tokens)
    input_cost_per_1k = Column(Float, default=0.0)
    output_cost_per_1k = Column(Float, default=0.0)
    
    # Performance characteristics
    speed_rating = Column(String(20))  # 'fast', 'medium', 'slow'
    quality_rating = Column(String(20))  # 'high', 'medium', 'standard'
    
    # Status
    is_available = Column(Boolean, default=True)
    deprecation_date = Column(DateTime)
    
    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f"<ProviderModel {self.provider}/{self.model_id}>"


# Provider constants
SUPPORTED_PROVIDERS = {
    'openai': {
        'name': 'OpenAI',
        'requires_api_key': True,
        'base_url': 'https://api.openai.com/v1',
        'models': [
            'gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-4', 'gpt-3.5-turbo',
            'o1-preview', 'o1-mini'
        ]
    },
    'anthropic': {
        'name': 'Anthropic',
        'requires_api_key': True,
        'base_url': 'https://api.anthropic.com',
        'models': [
            'claude-3-5-sonnet-20241022', 'claude-3-opus-20240229', 
            'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'
        ]
    },
    'ollama': {
        'name': 'Ollama (Local)',
        'requires_api_key': False,
        'base_url': 'http://localhost:11434',
        'models': [
            'llama3.2', 'llama3.1', 'mistral', 'mixtral', 'codellama',
            'phi3', 'gemma2', 'qwen2.5'
        ]
    },
    'azure': {
        'name': 'Azure OpenAI',
        'requires_api_key': True,
        'base_url': None,  # User must provide
        'models': []  # Depends on deployment
    },
    'google': {
        'name': 'Google AI',
        'requires_api_key': True,
        'base_url': 'https://generativelanguage.googleapis.com',
        'models': [
            'gemini-2.0-flash-exp', 'gemini-1.5-pro', 'gemini-1.5-flash'
        ]
    }
}
