"""
Quality Iteration Loop (T098)

Implements the Generate→Evaluate→Iterate→Deliver quality iteration loop.
Ensures AI outputs meet quality thresholds before delivery.
"""

from dataclasses import dataclass, field
from typing import Optional, AsyncIterator
from enum import Enum
import asyncio
import logging
from datetime import datetime

from .base import (
    AIProvider,
    CompletionRequest,
    CompletionResponse,
    ChatMessage,
    AIServiceError,
    provider_registry,
    format_system_prompt,
)
from .quality import QualityMetrics, quality_scorer, score_text

logger = logging.getLogger(__name__)


class IterationStatus(str, Enum):
    """Status of an iteration cycle."""
    PENDING = "pending"
    GENERATING = "generating"
    EVALUATING = "evaluating"
    ITERATING = "iterating"
    COMPLETE = "complete"
    FAILED = "failed"


@dataclass
class IterationConfig:
    """Configuration for quality iteration."""
    
    # Quality thresholds
    min_quality_threshold: float = 0.6
    target_quality_threshold: float = 0.75
    min_improvement_delta: float = 0.05
    
    # Iteration limits
    max_iterations: int = 3
    timeout_seconds: float = 30.0
    
    # Model settings
    initial_temperature: float = 0.7
    iteration_temperature: float = 0.5  # Lower for refinement
    max_tokens: int = 2048


@dataclass
class IterationResult:
    """Result of a quality iteration cycle."""
    
    # Final output
    content: str
    
    # Quality metrics
    final_metrics: QualityMetrics
    initial_metrics: Optional[QualityMetrics] = None
    
    # Iteration stats
    iterations_used: int = 0
    total_latency_ms: float = 0.0
    status: IterationStatus = IterationStatus.COMPLETE
    
    # History
    iteration_history: list[dict] = field(default_factory=list)
    
    def to_dict(self) -> dict:
        """Convert to dictionary."""
        return {
            "content": self.content,
            "final_metrics": self.final_metrics.to_dict(),
            "initial_metrics": self.initial_metrics.to_dict() if self.initial_metrics else None,
            "iterations_used": self.iterations_used,
            "total_latency_ms": self.total_latency_ms,
            "status": self.status.value,
            "iteration_history": self.iteration_history,
        }


class QualityIterator:
    """Implements the quality iteration loop."""
    
    def __init__(
        self,
        config: Optional[IterationConfig] = None,
    ):
        self.config = config or IterationConfig()
    
    async def iterate(
        self,
        action: str,
        input_text: str,
        context: Optional[str] = None,
        provider: Optional[AIProvider] = None,
    ) -> IterationResult:
        """
        Run the quality iteration loop.
        
        Generate→Evaluate→Iterate→Deliver
        
        Args:
            action: The enhancement action (e.g., "enhance clarity")
            input_text: The original text to improve
            context: Additional context for the AI
            provider: Specific provider to use (or uses registry)
        
        Returns:
            IterationResult with final content and metrics
        """
        start_time = datetime.utcnow()
        history = []
        
        # Get provider
        if provider is None:
            provider = provider_registry.get_available()
        
        if provider is None:
            return IterationResult(
                content=input_text,
                final_metrics=score_text(input_text),
                status=IterationStatus.FAILED,
            )
        
        # Score initial text
        initial_metrics = score_text(input_text)
        current_text = input_text
        current_metrics = initial_metrics
        best_text = input_text
        best_metrics = initial_metrics
        
        iteration = 0
        
        try:
            while iteration < self.config.max_iterations:
                iteration += 1
                
                # Check timeout
                elapsed = (datetime.utcnow() - start_time).total_seconds()
                if elapsed > self.config.timeout_seconds:
                    logger.warning(f"Quality iteration timed out after {elapsed:.1f}s")
                    break
                
                # Generate
                temperature = (
                    self.config.initial_temperature if iteration == 1
                    else self.config.iteration_temperature
                )
                
                generated = await self._generate(
                    provider,
                    action,
                    current_text,
                    context,
                    temperature,
                    iteration,
                )
                
                if not generated:
                    logger.warning(f"Generation failed on iteration {iteration}")
                    break
                
                # Evaluate
                new_metrics = score_text(generated, current_text)
                
                # Record history
                history.append({
                    "iteration": iteration,
                    "metrics": new_metrics.to_dict(),
                    "improvement": new_metrics.improvement_delta,
                })
                
                # Track best result
                if new_metrics.overall_score > best_metrics.overall_score:
                    best_text = generated
                    best_metrics = new_metrics
                
                # Check if we've met target
                if new_metrics.overall_score >= self.config.target_quality_threshold:
                    logger.info(
                        f"Target quality {self.config.target_quality_threshold} "
                        f"met on iteration {iteration}: {new_metrics.overall_score:.3f}"
                    )
                    break
                
                # Check if improvement is worth continuing
                if iteration > 1 and new_metrics.improvement_delta < self.config.min_improvement_delta:
                    logger.info(
                        f"Insufficient improvement on iteration {iteration}: "
                        f"{new_metrics.improvement_delta:.3f} < {self.config.min_improvement_delta}"
                    )
                    break
                
                # Prepare for next iteration
                current_text = generated
                current_metrics = new_metrics
            
            # Calculate total latency
            total_latency = (datetime.utcnow() - start_time).total_seconds() * 1000
            
            return IterationResult(
                content=best_text,
                final_metrics=best_metrics,
                initial_metrics=initial_metrics,
                iterations_used=iteration,
                total_latency_ms=total_latency,
                status=IterationStatus.COMPLETE,
                iteration_history=history,
            )
            
        except Exception as e:
            logger.error(f"Quality iteration failed: {e}")
            return IterationResult(
                content=best_text,
                final_metrics=best_metrics,
                initial_metrics=initial_metrics,
                iterations_used=iteration,
                status=IterationStatus.FAILED,
                iteration_history=history,
            )
    
    async def _generate(
        self,
        provider: AIProvider,
        action: str,
        text: str,
        context: Optional[str],
        temperature: float,
        iteration: int,
    ) -> Optional[str]:
        """Generate improved text."""
        
        # Build system prompt
        if iteration == 1:
            system_prompt = format_system_prompt(
                action=action,
                context=context,
                instructions="Improve the text while maintaining the author's voice and intent.",
            )
        else:
            system_prompt = format_system_prompt(
                action=f"further refine and {action}",
                context=context,
                instructions=(
                    "This is a refinement iteration. Focus on:\n"
                    "- Improving clarity and flow\n"
                    "- Eliminating weak words\n"
                    "- Varying sentence structure\n"
                    "- Maintaining consistency with previous improvements"
                ),
            )
        
        request = CompletionRequest(
            messages=[
                ChatMessage(role="system", content=system_prompt),
                ChatMessage(role="user", content=text),
            ],
            temperature=temperature,
            max_tokens=self.config.max_tokens,
        )
        
        try:
            response = await provider.complete(request)
            return response.content.strip()
        except AIServiceError as e:
            logger.error(f"Generation error: {e}")
            return None


async def iterate_with_quality(
    action: str,
    input_text: str,
    context: Optional[str] = None,
    config: Optional[IterationConfig] = None,
) -> IterationResult:
    """
    Convenience function for quality iteration.
    
    Args:
        action: Enhancement action (e.g., "enhance", "clarify")
        input_text: Text to improve
        context: Optional context
        config: Optional iteration config
    
    Returns:
        IterationResult with improved content
    """
    iterator = QualityIterator(config)
    return await iterator.iterate(action, input_text, context)


async def stream_with_quality(
    action: str,
    input_text: str,
    context: Optional[str] = None,
) -> AsyncIterator[tuple[str, Optional[QualityMetrics]]]:
    """
    Stream generation with quality scoring at the end.
    
    Yields content chunks, then final metrics.
    """
    provider = provider_registry.get_available()
    
    if provider is None:
        yield input_text, None
        return
    
    system_prompt = format_system_prompt(
        action=action,
        context=context,
    )
    
    request = CompletionRequest(
        messages=[
            ChatMessage(role="system", content=system_prompt),
            ChatMessage(role="user", content=input_text),
        ],
        stream=True,
    )
    
    accumulated = ""
    
    async for chunk in provider.stream(request):
        accumulated += chunk.content
        yield chunk.content, None
    
    # Score final result
    final_metrics = score_text(accumulated, input_text)
    yield "", final_metrics


# Action-specific iterators
async def enhance_text(text: str, context: Optional[str] = None) -> IterationResult:
    """Enhance text quality with iteration."""
    return await iterate_with_quality(
        action="enhance the writing quality, improving clarity, flow, and engagement",
        input_text=text,
        context=context,
    )


async def clarify_text(text: str, context: Optional[str] = None) -> IterationResult:
    """Clarify text with iteration."""
    config = IterationConfig(
        target_quality_threshold=0.8,  # Higher threshold for clarity
        max_iterations=2,
    )
    return await iterate_with_quality(
        action="clarify the text, making it easier to understand while preserving meaning",
        input_text=text,
        context=context,
        config=config,
    )


async def continue_text(text: str, context: Optional[str] = None) -> IterationResult:
    """Continue text naturally with iteration."""
    config = IterationConfig(
        target_quality_threshold=0.7,
        max_iterations=2,
    )
    return await iterate_with_quality(
        action="continue the text naturally, maintaining voice and style",
        input_text=text,
        context=context,
        config=config,
    )


async def add_confidence(text: str, context: Optional[str] = None) -> IterationResult:
    """Add confidence to text with iteration."""
    return await iterate_with_quality(
        action="rewrite with more confidence, removing hedging language",
        input_text=text,
        context=context,
    )


async def improve_dialogue(text: str, context: Optional[str] = None) -> IterationResult:
    """Improve dialogue with iteration."""
    return await iterate_with_quality(
        action="improve the dialogue, making it more natural and character-distinct",
        input_text=text,
        context=context,
    )
