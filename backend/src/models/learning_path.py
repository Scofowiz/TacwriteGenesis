"""
Learning Path Model - T184

Defines the structure for learning curriculum and modules.
"""

from datetime import datetime
from typing import Optional, List
from sqlalchemy import Column, String, Text, Integer, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid

from .base import Base


class LearningPath(Base):
    """Learning curriculum path with modules and lessons."""
    
    __tablename__ = "learning_paths"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    slug = Column(String(100), unique=True, nullable=False)
    category = Column(String(100), nullable=False)  # writing-fundamentals, style, grammar, etc.
    difficulty_level = Column(String(50), nullable=False)  # beginner, intermediate, advanced
    estimated_duration_minutes = Column(Integer, default=0)
    prerequisites = Column(JSON, default=list)  # List of path slugs
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)
    icon = Column(String(100), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    modules = relationship("LearningModule", back_populates="path", order_by="LearningModule.sort_order")
    
    def __repr__(self) -> str:
        return f"<LearningPath {self.title}>"


class LearningModule(Base):
    """Module within a learning path."""
    
    __tablename__ = "learning_modules"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    path_id = Column(UUID(as_uuid=True), ForeignKey("learning_paths.id"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    slug = Column(String(100), nullable=False)
    sort_order = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    path = relationship("LearningPath", back_populates="modules")
    lessons = relationship("LearningLesson", back_populates="module", order_by="LearningLesson.sort_order")
    
    def __repr__(self) -> str:
        return f"<LearningModule {self.title}>"


class LearningLesson(Base):
    """Individual lesson within a module."""
    
    __tablename__ = "learning_lessons"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    module_id = Column(UUID(as_uuid=True), ForeignKey("learning_modules.id"), nullable=False)
    title = Column(String(255), nullable=False)
    slug = Column(String(100), nullable=False)
    content = Column(Text, nullable=False)  # Markdown content
    content_source = Column(String(100), nullable=True)  # e.g., "purdue-owl"
    content_url = Column(String(500), nullable=True)  # Original source URL
    sort_order = Column(Integer, default=0)
    estimated_duration_minutes = Column(Integer, default=10)
    has_exercise = Column(Boolean, default=False)
    exercise_data = Column(JSON, nullable=True)  # Exercise configuration
    is_active = Column(Boolean, default=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    module = relationship("LearningModule", back_populates="lessons")
    
    def __repr__(self) -> str:
        return f"<LearningLesson {self.title}>"


class LearningExercise(Base):
    """Interactive exercise for a lesson."""
    
    __tablename__ = "learning_exercises"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    lesson_id = Column(UUID(as_uuid=True), ForeignKey("learning_lessons.id"), nullable=False)
    exercise_type = Column(String(50), nullable=False)  # quiz, fill-blank, writing-prompt, etc.
    title = Column(String(255), nullable=False)
    instructions = Column(Text, nullable=False)
    content = Column(JSON, nullable=False)  # Exercise-specific data
    correct_answer = Column(JSON, nullable=True)  # For auto-graded exercises
    max_score = Column(Integer, default=100)
    sort_order = Column(Integer, default=0)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self) -> str:
        return f"<LearningExercise {self.title}>"
