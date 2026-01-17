"""
SSE Streaming Endpoint (T100)

Server-Sent Events endpoint for streaming AI responses.
Provides real-time streaming of AI-generated content to the frontend.
"""

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from typing import Optional, AsyncIterator
import json
import asyncio
import logging
from datetime import datetime

from src.middleware.auth import get_current_user
from src.services.ai.base import (
    provider_registry,
    CompletionRequest,
    ChatMessage,
    AIServiceError,
)
from src.services.ai.quality import score_text
from src.services.ai.session import (
    session_manager,
    MessageRole,
    SessionStatus,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["ai"])


class StreamRequest(BaseModel):
    """Request for AI streaming."""
    
    action: str = Field(..., description="AI action type (enhance, continue, etc.)")
    text: str = Field(..., description="Input text to process")
    context: Optional[str] = Field(None, description="Additional context")
    document_id: Optional[str] = Field(None, description="Document ID for tracking")
    
    # Model settings
    provider: Optional[str] = Field(None, description="Preferred provider")
    model: Optional[str] = Field(None, description="Preferred model")
    max_tokens: int = Field(1024, ge=1, le=4096)
    temperature: float = Field(0.7, ge=0.0, le=2.0)


class EnhanceRequest(BaseModel):
    """Request for text enhancement."""
    
    text: str = Field(..., min_length=1, max_length=50000)
    action: str = Field("enhance", description="Enhancement action")
    context: Optional[str] = None
    document_id: Optional[str] = None


def format_sse_message(
    event: str,
    data: dict,
) -> str:
    """Format a Server-Sent Events message."""
    json_data = json.dumps(data)
    return f"event: {event}\ndata: {json_data}\n\n"


async def stream_ai_response(
    request: StreamRequest,
    user_id: str,
    db,
) -> AsyncIterator[str]:
    """Generate SSE stream for AI response."""
    
    # Create session for tracking
    session = await session_manager.create_session(
        db=db,
        user_id=user_id,
        action_type=request.action,
        document_id=request.document_id,
        provider=request.provider,
        model=request.model,
    )
    
    # Send session start event
    yield format_sse_message("session", {
        "id": session.id,
        "status": "started",
    })
    
    # Record user message
    await session_manager.add_message(
        db=db,
        session_id=session.id,
        role=MessageRole.USER,
        content=request.text,
    )
    
    # Get provider
    provider = None
    if request.provider:
        from src.services.ai.base import AIProviderType
        provider = provider_registry.get(AIProviderType(request.provider))
    
    if not provider:
        provider = provider_registry.get_available()
    
    if not provider:
        yield format_sse_message("error", {
            "message": "No AI provider available",
            "code": "NO_PROVIDER",
        })
        await session_manager.complete_session(
            db=db,
            session_id=session.id,
            status=SessionStatus.FAILED,
        )
        return
    
    # Build system prompt based on action
    system_prompts = {
        "enhance": "You are a professional writing assistant. Improve the quality of the text while maintaining the author's voice. Focus on clarity, flow, and engagement.",
        "continue": "You are a creative writing assistant. Continue the text naturally, maintaining the established voice, style, and narrative direction.",
        "clarity": "You are an editing assistant focused on clarity. Rewrite the text to be clearer and easier to understand while preserving the meaning.",
        "confidence": "You are a writing coach. Rewrite the text with more confidence, removing hedging language and weak phrases.",
        "dialogue": "You are a dialogue specialist. Improve the dialogue to sound more natural, with distinct character voices and appropriate pacing.",
    }
    
    system_content = system_prompts.get(
        request.action,
        f"You are a writing assistant. {request.action.capitalize()} the provided text."
    )
    
    if request.context:
        system_content += f"\n\nContext: {request.context}"
    
    # Build completion request
    completion_request = CompletionRequest(
        messages=[
            ChatMessage(role="system", content=system_content),
            ChatMessage(role="user", content=request.text),
        ],
        model=request.model,
        max_tokens=request.max_tokens,
        temperature=request.temperature,
        stream=True,
    )
    
    # Stream response
    start_time = datetime.utcnow()
    accumulated_content = ""
    chunk_count = 0
    
    try:
        async for chunk in provider.stream(completion_request):
            accumulated_content += chunk.content
            chunk_count += 1
            
            yield format_sse_message("chunk", {
                "content": chunk.content,
                "index": chunk_count,
            })
            
            if chunk.finish_reason:
                break
        
        # Calculate metrics
        latency_ms = (datetime.utcnow() - start_time).total_seconds() * 1000
        
        # Score the output
        quality_metrics = score_text(accumulated_content, request.text)
        
        # Record assistant message
        await session_manager.add_message(
            db=db,
            session_id=session.id,
            role=MessageRole.ASSISTANT,
            content=accumulated_content,
            model=request.model or provider.default_model,
            latency_ms=latency_ms,
            quality_score=quality_metrics.overall_score,
        )
        
        # Send completion event with metrics
        yield format_sse_message("complete", {
            "session_id": session.id,
            "chunks": chunk_count,
            "latency_ms": round(latency_ms, 1),
            "quality": quality_metrics.to_dict(),
        })
        
        # Complete session
        await session_manager.complete_session(
            db=db,
            session_id=session.id,
            status=SessionStatus.COMPLETED,
            final_quality=quality_metrics.overall_score,
        )
        
    except AIServiceError as e:
        logger.error(f"AI streaming error: {e}")
        yield format_sse_message("error", {
            "message": str(e),
            "code": "AI_ERROR",
            "retryable": e.retryable,
        })
        
        await session_manager.complete_session(
            db=db,
            session_id=session.id,
            status=SessionStatus.FAILED,
        )
        
    except Exception as e:
        logger.error(f"Unexpected streaming error: {e}")
        yield format_sse_message("error", {
            "message": "An unexpected error occurred",
            "code": "INTERNAL_ERROR",
        })
        
        await session_manager.complete_session(
            db=db,
            session_id=session.id,
            status=SessionStatus.FAILED,
        )


@router.post("/stream")
async def stream_ai(
    request: StreamRequest,
    req: Request,
    user = Depends(get_current_user),
):
    """
    Stream AI response using Server-Sent Events.
    
    Returns a stream of events:
    - session: Session started with ID
    - chunk: Content chunk
    - complete: Stream completed with metrics
    - error: Error occurred
    """
    from src.db.config import get_db
    
    async def generate():
        async for db in get_db():
            async for message in stream_ai_response(request, user.id, db):
                yield message
    
    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # Disable nginx buffering
        },
    )


@router.post("/enhance")
async def enhance_text(
    request: EnhanceRequest,
    user = Depends(get_current_user),
):
    """
    Enhance text with quality iteration (non-streaming).
    
    Returns the enhanced text with quality metrics.
    """
    from src.services.ai.iteration import enhance_text as enhance
    from src.db.config import get_db
    
    async for db in get_db():
        # Create session
        session = await session_manager.create_session(
            db=db,
            user_id=user.id,
            action_type=request.action,
            document_id=request.document_id,
        )
        
        try:
            result = await enhance(request.text, request.context)
            
            # Record messages
            await session_manager.add_message(
                db=db,
                session_id=session.id,
                role=MessageRole.USER,
                content=request.text,
            )
            
            await session_manager.add_message(
                db=db,
                session_id=session.id,
                role=MessageRole.ASSISTANT,
                content=result.content,
                latency_ms=result.total_latency_ms,
                quality_score=result.final_metrics.overall_score,
            )
            
            await session_manager.complete_session(
                db=db,
                session_id=session.id,
                final_quality=result.final_metrics.overall_score,
            )
            
            return {
                "session_id": session.id,
                "content": result.content,
                "iterations": result.iterations_used,
                "latency_ms": result.total_latency_ms,
                "quality": result.final_metrics.to_dict(),
                "initial_quality": result.initial_metrics.to_dict() if result.initial_metrics else None,
            }
            
        except Exception as e:
            logger.error(f"Enhancement error: {e}")
            await session_manager.complete_session(
                db=db,
                session_id=session.id,
                status=SessionStatus.FAILED,
            )
            raise HTTPException(status_code=500, detail=str(e))


@router.post("/feedback/{session_id}/{message_id}")
async def submit_feedback(
    session_id: str,
    message_id: str,
    feedback: str,
    applied: bool = False,
    user = Depends(get_current_user),
):
    """Submit feedback for an AI message."""
    from src.services.ai.session import FeedbackRating
    from src.db.config import get_db
    
    try:
        rating = FeedbackRating(feedback)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid feedback value")
    
    async for db in get_db():
        await session_manager.record_feedback(
            db=db,
            session_id=session_id,
            message_id=message_id,
            feedback=rating,
            applied=applied,
        )
    
    return {"status": "recorded"}


@router.get("/sessions")
async def get_sessions(
    limit: int = 20,
    offset: int = 0,
    user = Depends(get_current_user),
):
    """Get user's AI session history."""
    from src.db.config import get_db
    
    async for db in get_db():
        sessions = await session_manager.get_user_sessions(
            db=db,
            user_id=user.id,
            limit=limit,
            offset=offset,
        )
        
        return {
            "sessions": [s.to_dict() for s in sessions],
            "total": len(sessions),
        }


@router.get("/stats")
async def get_ai_stats(
    user = Depends(get_current_user),
):
    """Get user's AI usage statistics."""
    from src.db.config import get_db
    
    async for db in get_db():
        stats = await session_manager.get_session_stats(
            db=db,
            user_id=user.id,
        )
        
        return stats
