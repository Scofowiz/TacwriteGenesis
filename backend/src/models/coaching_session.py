"""
Coaching Session Model - T195

Model for premium writing coach sessions.
"""

from datetime import datetime
from typing import Optional, List
from sqlalchemy import Column, String, Text, Integer, Boolean, DateTime, ForeignKey, JSON, Float
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid

from .base import Base


class CoachingSession(Base):
    """Premium coaching session with writing analysis and recommendations."""
    
    __tablename__ = "coaching_sessions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    
    # Session type
    session_type = Column(String(50), nullable=False)  # style-analysis, market-intel, growth-plan, feedback
    
    # Writing sample
    writing_sample = Column(Text, nullable=True)
    writing_genre = Column(String(100), nullable=True)
    writing_goals = Column(JSON, default=list)  # List of goals
    
    # Analysis results
    style_analysis = Column(JSON, nullable=True)
    # {
    #   "voice_characteristics": {...},
    #   "strengths": [...],
    #   "areas_for_improvement": [...],
    #   "comparable_authors": [...],
    #   "unique_elements": [...]
    # }
    
    market_intelligence = Column(JSON, nullable=True)
    # {
    #   "genre_trends": {...},
    #   "audience_insights": {...},
    #   "competitive_positioning": {...},
    #   "opportunities": [...]
    # }
    
    growth_roadmap = Column(JSON, nullable=True)
    # {
    #   "current_level": "...",
    #   "target_level": "...",
    #   "milestones": [...],
    #   "recommended_exercises": [...],
    #   "resources": [...]
    # }
    
    feedback = Column(JSON, nullable=True)
    # {
    #   "overall_impression": "...",
    #   "detailed_feedback": [...],
    #   "actionable_suggestions": [...]
    # }
    
    # Conversation history
    messages = Column(JSON, default=list)
    
    # Session status
    status = Column(String(50), default="active")  # active, completed, archived
    
    # User feedback on session
    user_rating = Column(Integer, nullable=True)  # 1-5
    user_feedback = Column(Text, nullable=True)
    
    # Timestamps
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self) -> str:
        return f"<CoachingSession {self.id} type={self.session_type}>"


class CoachingGoal(Base):
    """User's writing goals tracked by the coach."""
    
    __tablename__ = "coaching_goals"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    
    # Goal definition
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    goal_type = Column(String(50), nullable=False)  # skill, project, habit, publication
    
    # Target metrics
    target_metric = Column(String(100), nullable=True)  # word_count, submissions, completed_works
    target_value = Column(Integer, nullable=True)
    current_value = Column(Integer, default=0)
    
    # Timeline
    target_date = Column(DateTime, nullable=True)
    
    # Progress
    status = Column(String(50), default="active")  # active, completed, paused, abandoned
    progress_percentage = Column(Float, default=0.0)
    milestones = Column(JSON, default=list)
    
    # Coach recommendations
    coach_notes = Column(Text, nullable=True)
    recommended_actions = Column(JSON, default=list)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self) -> str:
        return f"<CoachingGoal {self.title}>"


class WritingStrength(Base):
    """Identified writing strengths for a user."""
    
    __tablename__ = "writing_strengths"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    
    category = Column(String(100), nullable=False)  # dialogue, description, pacing, voice, etc.
    strength_level = Column(Float, default=0.0)  # 0-1 scale
    evidence = Column(JSON, default=list)  # Examples from user's writing
    coach_notes = Column(Text, nullable=True)
    
    # Tracking
    first_identified = Column(DateTime, default=datetime.utcnow)
    last_assessed = Column(DateTime, default=datetime.utcnow)
    assessment_count = Column(Integer, default=1)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self) -> str:
        return f"<WritingStrength {self.category}={self.strength_level}>"
