"""
Learning Progress Model - T185

Tracks user progress through learning curriculum.
"""

from datetime import datetime
from typing import Optional
from sqlalchemy import Column, String, Text, Integer, Boolean, DateTime, ForeignKey, JSON, Float
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid

from .base import Base


class LearningProgress(Base):
    """User's progress through learning paths."""
    
    __tablename__ = "learning_progress"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    path_id = Column(UUID(as_uuid=True), ForeignKey("learning_paths.id"), nullable=False)
    
    # Progress tracking
    status = Column(String(50), default="not_started")  # not_started, in_progress, completed
    progress_percentage = Column(Float, default=0.0)
    current_module_id = Column(UUID(as_uuid=True), nullable=True)
    current_lesson_id = Column(UUID(as_uuid=True), nullable=True)
    
    # Statistics
    total_time_spent_minutes = Column(Integer, default=0)
    lessons_completed = Column(Integer, default=0)
    exercises_completed = Column(Integer, default=0)
    average_score = Column(Float, default=0.0)
    
    # Timestamps
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    last_accessed_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self) -> str:
        return f"<LearningProgress user={self.user_id} path={self.path_id}>"


class LessonProgress(Base):
    """User's progress on individual lessons."""
    
    __tablename__ = "lesson_progress"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    lesson_id = Column(UUID(as_uuid=True), ForeignKey("learning_lessons.id"), nullable=False)
    
    # Progress tracking
    status = Column(String(50), default="not_started")  # not_started, in_progress, completed
    progress_percentage = Column(Float, default=0.0)
    time_spent_minutes = Column(Integer, default=0)
    
    # Exercise results
    exercise_attempts = Column(Integer, default=0)
    exercise_best_score = Column(Float, nullable=True)
    exercise_last_score = Column(Float, nullable=True)
    exercise_data = Column(JSON, nullable=True)  # User's exercise responses
    
    # Notes and bookmarks
    notes = Column(Text, nullable=True)
    is_bookmarked = Column(Boolean, default=False)
    
    # Timestamps
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    last_accessed_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self) -> str:
        return f"<LessonProgress user={self.user_id} lesson={self.lesson_id}>"


class TutorSession(Base):
    """AI tutor conversation session."""
    
    __tablename__ = "tutor_sessions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    lesson_id = Column(UUID(as_uuid=True), ForeignKey("learning_lessons.id"), nullable=True)
    
    # Session context
    topic = Column(String(255), nullable=True)
    context = Column(JSON, nullable=True)  # Lesson content, user's writing sample, etc.
    
    # Conversation
    messages = Column(JSON, default=list)  # List of {role, content, timestamp}
    
    # Metadata
    status = Column(String(50), default="active")  # active, ended
    helpful_rating = Column(Integer, nullable=True)  # 1-5 rating
    feedback = Column(Text, nullable=True)
    
    # Timestamps
    started_at = Column(DateTime, default=datetime.utcnow)
    ended_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self) -> str:
        return f"<TutorSession {self.id}>"


class UserLearningPreferences(Base):
    """User's learning preferences and settings."""
    
    __tablename__ = "user_learning_preferences"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, unique=True)
    
    # Learning style preferences
    preferred_pace = Column(String(50), default="normal")  # slow, normal, fast
    preferred_depth = Column(String(50), default="standard")  # brief, standard, detailed
    enable_exercises = Column(Boolean, default=True)
    enable_tutor = Column(Boolean, default=True)
    
    # Focus areas
    focus_areas = Column(JSON, default=list)  # grammar, style, structure, etc.
    writing_goals = Column(JSON, default=list)  # fiction, academic, professional, etc.
    
    # Daily learning goals
    daily_lesson_goal = Column(Integer, default=1)
    daily_exercise_goal = Column(Integer, default=2)
    reminder_enabled = Column(Boolean, default=False)
    reminder_time = Column(String(10), nullable=True)  # HH:MM format
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self) -> str:
        return f"<UserLearningPreferences user={self.user_id}>"
