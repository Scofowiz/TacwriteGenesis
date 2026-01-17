"""
Intelligent Provider Routing Service - T210

Route AI requests to optimal provider based on task, cost, speed, and availability.
"""

from typing import Optional, Dict, Any, List, Tuple
from dataclasses import dataclass
from enum import Enum
from uuid import UUID
import random

from sqlalchemy.ext.asyncio import AsyncSession

from src.models.provider_config import ProviderConfig, ProviderModel, SUPPORTED_PROVIDERS
from src.services.providers.usage_tracker import UsageTracker


class TaskType(str, Enum):
    """Types of AI tasks with different requirements."""
    AUTOCOMPLETE = "autocomplete"
    CHAT = "chat"
    NARRATIVE = "narrative"
    ENDING = "ending"
    STYLE_ANALYSIS = "style_analysis"
    SUMMARIZATION = "summarization"
    EMBEDDING = "embedding"


class Priority(str, Enum):
    """Request priority levels."""
    SPEED = "speed"       # Prioritize fastest response
    QUALITY = "quality"   # Prioritize best output
    COST = "cost"         # Prioritize lowest cost
    BALANCED = "balanced" # Balance all factors


@dataclass
class ModelScore:
    """Scoring for a model option."""
    provider: str
    model: str
    speed_score: float
    quality_score: float
    cost_score: float
    availability_score: float
    total_score: float


@dataclass
class RoutingDecision:
    """Result of routing decision."""
    provider: str
    model: str
    reason: str
    alternatives: List[Tuple[str, str]]
    estimated_cost: float
    estimated_latency_ms: int


class IntelligentRouter:
    """Route AI requests to optimal provider and model."""
    
    # Model characteristics (speed: 1-10, quality: 1-10)
    MODEL_CHARACTERISTICS = {
        # OpenAI
        'gpt-4o': {'speed': 9, 'quality': 10, 'cost_per_1k': 0.01},
        'gpt-4o-mini': {'speed': 10, 'quality': 8, 'cost_per_1k': 0.0003},
        'gpt-4-turbo': {'speed': 7, 'quality': 10, 'cost_per_1k': 0.02},
        'gpt-4': {'speed': 6, 'quality': 10, 'cost_per_1k': 0.045},
        'gpt-3.5-turbo': {'speed': 10, 'quality': 6, 'cost_per_1k': 0.001},
        'o1-preview': {'speed': 3, 'quality': 10, 'cost_per_1k': 0.0375},
        'o1-mini': {'speed': 6, 'quality': 9, 'cost_per_1k': 0.0075},
        
        # Anthropic
        'claude-3-5-sonnet-20241022': {'speed': 9, 'quality': 10, 'cost_per_1k': 0.009},
        'claude-3-opus-20240229': {'speed': 5, 'quality': 10, 'cost_per_1k': 0.045},
        'claude-3-sonnet-20240229': {'speed': 8, 'quality': 9, 'cost_per_1k': 0.009},
        'claude-3-haiku-20240307': {'speed': 10, 'quality': 7, 'cost_per_1k': 0.000625},
        
        # Google
        'gemini-2.0-flash-exp': {'speed': 10, 'quality': 9, 'cost_per_1k': 0.0015},
        'gemini-1.5-pro': {'speed': 7, 'quality': 9, 'cost_per_1k': 0.003125},
        'gemini-1.5-flash': {'speed': 10, 'quality': 7, 'cost_per_1k': 0.000375},
        
        # Local (Ollama) - free but variable speed based on hardware
        'llama3.2': {'speed': 5, 'quality': 8, 'cost_per_1k': 0},
        'llama3.1': {'speed': 4, 'quality': 8, 'cost_per_1k': 0},
        'mistral': {'speed': 6, 'quality': 7, 'cost_per_1k': 0},
        'codellama': {'speed': 5, 'quality': 7, 'cost_per_1k': 0},
    }
    
    # Task-specific model preferences
    TASK_PREFERENCES = {
        TaskType.AUTOCOMPLETE: {
            'priority_factor': {'speed': 2.0, 'quality': 1.0, 'cost': 1.5},
            'recommended': ['gpt-4o-mini', 'claude-3-haiku-20240307', 'gemini-1.5-flash']
        },
        TaskType.CHAT: {
            'priority_factor': {'speed': 1.5, 'quality': 1.5, 'cost': 1.0},
            'recommended': ['gpt-4o', 'claude-3-5-sonnet-20241022', 'gemini-2.0-flash-exp']
        },
        TaskType.NARRATIVE: {
            'priority_factor': {'speed': 0.5, 'quality': 2.0, 'cost': 0.5},
            'recommended': ['claude-3-5-sonnet-20241022', 'gpt-4o', 'claude-3-opus-20240229']
        },
        TaskType.ENDING: {
            'priority_factor': {'speed': 0.8, 'quality': 1.8, 'cost': 0.6},
            'recommended': ['claude-3-5-sonnet-20241022', 'gpt-4o', 'gpt-4-turbo']
        },
        TaskType.STYLE_ANALYSIS: {
            'priority_factor': {'speed': 0.5, 'quality': 2.0, 'cost': 0.5},
            'recommended': ['claude-3-5-sonnet-20241022', 'gpt-4o', 'o1-mini']
        },
        TaskType.SUMMARIZATION: {
            'priority_factor': {'speed': 1.2, 'quality': 1.5, 'cost': 1.0},
            'recommended': ['gpt-4o-mini', 'claude-3-haiku-20240307', 'gemini-1.5-flash']
        },
        TaskType.EMBEDDING: {
            'priority_factor': {'speed': 2.0, 'quality': 1.0, 'cost': 2.0},
            'recommended': ['text-embedding-3-small']
        }
    }
    
    def __init__(self, db: AsyncSession):
        self.db = db
        self.usage_tracker = UsageTracker(db)
    
    async def route(
        self,
        user_id: UUID,
        task_type: TaskType,
        priority: Priority = Priority.BALANCED,
        preferred_provider: Optional[str] = None,
        exclude_providers: Optional[List[str]] = None,
        max_cost_per_1k: Optional[float] = None,
        min_quality: Optional[int] = None,
        estimated_tokens: int = 1000
    ) -> RoutingDecision:
        """
        Route a request to the optimal provider and model.
        
        Args:
            user_id: User ID
            task_type: Type of AI task
            priority: Optimization priority
            preferred_provider: User's preferred provider
            exclude_providers: Providers to exclude
            max_cost_per_1k: Maximum cost per 1K tokens
            min_quality: Minimum quality score (1-10)
            estimated_tokens: Estimated token count for cost calculation
            
        Returns:
            Routing decision with selected provider/model
        """
        # Get user's configured providers
        configs = await self._get_user_configs(user_id)
        
        if not configs:
            raise ValueError("No AI providers configured. Please add an API key.")
        
        # Filter out excluded providers
        if exclude_providers:
            configs = [c for c in configs if c.provider not in exclude_providers]
        
        # Score all available models
        scores = await self._score_models(
            configs=configs,
            task_type=task_type,
            priority=priority,
            max_cost_per_1k=max_cost_per_1k,
            min_quality=min_quality
        )
        
        if not scores:
            raise ValueError("No suitable models available for this request.")
        
        # Apply user preference boost
        if preferred_provider:
            for score in scores:
                if score.provider == preferred_provider:
                    score.total_score *= 1.2
        
        # Sort by total score
        scores.sort(key=lambda s: s.total_score, reverse=True)
        
        # Select best and alternatives
        best = scores[0]
        alternatives = [(s.provider, s.model) for s in scores[1:4]]
        
        # Calculate estimates
        char = self.MODEL_CHARACTERISTICS.get(best.model, {})
        estimated_cost = (estimated_tokens / 1000) * char.get('cost_per_1k', 0)
        estimated_latency = self._estimate_latency(best.model)
        
        # Build reason
        reason = self._build_reason(best, task_type, priority)
        
        return RoutingDecision(
            provider=best.provider,
            model=best.model,
            reason=reason,
            alternatives=alternatives,
            estimated_cost=round(estimated_cost, 6),
            estimated_latency_ms=estimated_latency
        )
    
    async def _get_user_configs(self, user_id: UUID) -> List[ProviderConfig]:
        """Get user's active provider configurations."""
        return await self.db.query(ProviderConfig).filter(
            ProviderConfig.user_id == user_id,
            ProviderConfig.is_active == True,
            ProviderConfig.is_verified == True
        ).all()
    
    async def _score_models(
        self,
        configs: List[ProviderConfig],
        task_type: TaskType,
        priority: Priority,
        max_cost_per_1k: Optional[float],
        min_quality: Optional[int]
    ) -> List[ModelScore]:
        """Score all available models for this request."""
        scores = []
        task_prefs = self.TASK_PREFERENCES.get(task_type, {})
        priority_factors = task_prefs.get('priority_factor', {'speed': 1, 'quality': 1, 'cost': 1})
        recommended = task_prefs.get('recommended', [])
        
        for config in configs:
            # Get models for this provider
            provider_info = SUPPORTED_PROVIDERS.get(config.provider, {})
            models = provider_info.get('models', [])
            
            # Use allowed models if specified
            if config.allowed_models:
                models = [m for m in models if m in config.allowed_models]
            
            for model in models:
                char = self.MODEL_CHARACTERISTICS.get(model)
                if not char:
                    continue
                
                # Apply filters
                if max_cost_per_1k and char['cost_per_1k'] > max_cost_per_1k:
                    continue
                if min_quality and char['quality'] < min_quality:
                    continue
                
                # Calculate base scores (normalized 0-1)
                speed_score = char['speed'] / 10
                quality_score = char['quality'] / 10
                
                # Cost score (inverse - lower cost = higher score)
                max_cost = 0.05  # Reference maximum cost
                cost_score = 1 - min(char['cost_per_1k'] / max_cost, 1)
                
                # Availability score (check rate limits and budget)
                availability_score = await self._check_availability(config)
                
                # Apply priority weighting
                if priority == Priority.SPEED:
                    weights = {'speed': 3, 'quality': 1, 'cost': 1}
                elif priority == Priority.QUALITY:
                    weights = {'speed': 1, 'quality': 3, 'cost': 1}
                elif priority == Priority.COST:
                    weights = {'speed': 1, 'quality': 1, 'cost': 3}
                else:  # BALANCED
                    weights = {'speed': 1, 'quality': 1, 'cost': 1}
                
                # Apply task-specific factors
                weights['speed'] *= priority_factors.get('speed', 1)
                weights['quality'] *= priority_factors.get('quality', 1)
                weights['cost'] *= priority_factors.get('cost', 1)
                
                # Calculate total score
                total = (
                    speed_score * weights['speed'] +
                    quality_score * weights['quality'] +
                    cost_score * weights['cost'] +
                    availability_score * 2  # Availability is important
                ) / sum(weights.values())
                
                # Boost recommended models
                if model in recommended:
                    total *= 1.1
                
                scores.append(ModelScore(
                    provider=config.provider,
                    model=model,
                    speed_score=speed_score,
                    quality_score=quality_score,
                    cost_score=cost_score,
                    availability_score=availability_score,
                    total_score=total
                ))
        
        return scores
    
    async def _check_availability(self, config: ProviderConfig) -> float:
        """Check provider availability and return score 0-1."""
        # Check budget
        if config.monthly_budget:
            usage_percent = (config.current_month_usage or 0) / config.monthly_budget
            if usage_percent >= 1:
                return 0  # Over budget
            elif usage_percent >= 0.9:
                return 0.3  # Near budget
            elif usage_percent >= 0.75:
                return 0.7
        
        # Check rate limits (would need recent usage data)
        # For now, return high availability
        return 1.0
    
    def _estimate_latency(self, model: str) -> int:
        """Estimate latency in ms for a model."""
        char = self.MODEL_CHARACTERISTICS.get(model, {})
        speed = char.get('speed', 5)
        
        # Higher speed score = lower latency
        # Map speed 1-10 to latency 3000-300ms
        base_latency = 3300 - (speed * 300)
        
        # Add some variance
        return int(base_latency * random.uniform(0.8, 1.2))
    
    def _build_reason(self, score: ModelScore, task_type: TaskType, priority: Priority) -> str:
        """Build human-readable reason for selection."""
        reasons = []
        
        if score.quality_score >= 0.9:
            reasons.append("highest quality")
        if score.speed_score >= 0.9:
            reasons.append("fastest response")
        if score.cost_score >= 0.9:
            reasons.append("most cost-effective")
        
        task_name = task_type.value.replace('_', ' ')
        
        if not reasons:
            return f"Best balanced choice for {task_name}"
        
        return f"Selected for {', '.join(reasons)} for {task_name}"
    
    async def get_recommended_model(
        self,
        user_id: UUID,
        task_type: TaskType
    ) -> Optional[Tuple[str, str]]:
        """
        Quick method to get recommended model for a task.
        
        Returns:
            Tuple of (provider, model) or None
        """
        try:
            decision = await self.route(user_id, task_type)
            return (decision.provider, decision.model)
        except ValueError:
            return None
