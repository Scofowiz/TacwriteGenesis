"""
Learning GraphQL Resolvers - T187

GraphQL resolvers for learning paths, progress, and tutor sessions.
"""

from datetime import datetime
from typing import List, Optional
from uuid import UUID
import strawberry
from strawberry.types import Info
from sqlalchemy import select, and_
from sqlalchemy.orm import selectinload

from ...models.learning_path import LearningPath, LearningModule, LearningLesson, LearningExercise
from ...models.learning_progress import LearningProgress, LessonProgress, TutorSession, UserLearningPreferences
from ...db.config import get_async_session
from ...middleware.auth import get_current_user


# GraphQL Types

@strawberry.type
class LearningExerciseType:
    id: strawberry.ID
    exercise_type: str
    title: str
    instructions: str
    content: strawberry.JSON
    max_score: int


@strawberry.type
class LearningLessonType:
    id: strawberry.ID
    title: str
    slug: str
    content: str
    content_source: Optional[str]
    estimated_duration_minutes: int
    has_exercise: bool
    sort_order: int
    
    @strawberry.field
    async def exercises(self) -> List[LearningExerciseType]:
        async for session in get_async_session():
            result = await session.execute(
                select(LearningExercise)
                .where(LearningExercise.lesson_id == self.id)
                .order_by(LearningExercise.sort_order)
            )
            exercises = result.scalars().all()
            return [
                LearningExerciseType(
                    id=strawberry.ID(str(e.id)),
                    exercise_type=e.exercise_type,
                    title=e.title,
                    instructions=e.instructions,
                    content=e.content,
                    max_score=e.max_score
                )
                for e in exercises
            ]


@strawberry.type
class LearningModuleType:
    id: strawberry.ID
    title: str
    slug: str
    description: Optional[str]
    sort_order: int
    lessons: List[LearningLessonType]


@strawberry.type
class LearningPathType:
    id: strawberry.ID
    title: str
    slug: str
    description: Optional[str]
    category: str
    difficulty_level: str
    estimated_duration_minutes: int
    icon: Optional[str]
    modules: List[LearningModuleType]


@strawberry.type
class LessonProgressType:
    id: strawberry.ID
    lesson_id: strawberry.ID
    status: str
    progress_percentage: float
    time_spent_minutes: int
    exercise_best_score: Optional[float]
    notes: Optional[str]
    is_bookmarked: bool
    completed_at: Optional[datetime]


@strawberry.type
class PathProgressType:
    id: strawberry.ID
    path_id: strawberry.ID
    status: str
    progress_percentage: float
    lessons_completed: int
    total_time_spent_minutes: int
    average_score: float
    started_at: Optional[datetime]
    completed_at: Optional[datetime]


@strawberry.type
class LearningPreferencesType:
    preferred_pace: str
    preferred_depth: str
    enable_exercises: bool
    enable_tutor: bool
    focus_areas: List[str]
    writing_goals: List[str]
    daily_lesson_goal: int
    daily_exercise_goal: int


@strawberry.type
class TutorMessageType:
    role: str
    content: str
    timestamp: datetime


@strawberry.type
class TutorSessionType:
    id: strawberry.ID
    topic: Optional[str]
    messages: List[TutorMessageType]
    status: str
    started_at: datetime


# Input Types

@strawberry.input
class UpdateLessonProgressInput:
    lesson_id: strawberry.ID
    status: Optional[str] = None
    progress_percentage: Optional[float] = None
    time_spent_minutes: Optional[int] = None
    notes: Optional[str] = None
    is_bookmarked: Optional[bool] = None


@strawberry.input
class SubmitExerciseInput:
    lesson_id: strawberry.ID
    exercise_id: strawberry.ID
    answers: strawberry.JSON


@strawberry.input
class TutorMessageInput:
    content: str
    lesson_id: Optional[strawberry.ID] = None
    session_id: Optional[strawberry.ID] = None


@strawberry.input
class UpdatePreferencesInput:
    preferred_pace: Optional[str] = None
    preferred_depth: Optional[str] = None
    enable_exercises: Optional[bool] = None
    enable_tutor: Optional[bool] = None
    focus_areas: Optional[List[str]] = None
    writing_goals: Optional[List[str]] = None
    daily_lesson_goal: Optional[int] = None
    daily_exercise_goal: Optional[int] = None


# Queries

@strawberry.type
class LearningQuery:
    
    @strawberry.field
    async def learning_paths(
        self,
        info: Info,
        category: Optional[str] = None,
        difficulty: Optional[str] = None
    ) -> List[LearningPathType]:
        """Get all learning paths with optional filtering."""
        async for session in get_async_session():
            query = select(LearningPath).where(LearningPath.is_active == True)
            
            if category:
                query = query.where(LearningPath.category == category)
            if difficulty:
                query = query.where(LearningPath.difficulty_level == difficulty)
            
            query = query.options(
                selectinload(LearningPath.modules).selectinload(LearningModule.lessons)
            ).order_by(LearningPath.sort_order)
            
            result = await session.execute(query)
            paths = result.scalars().all()
            
            return [_path_to_type(p) for p in paths]
    
    @strawberry.field
    async def learning_path(
        self,
        info: Info,
        slug: str
    ) -> Optional[LearningPathType]:
        """Get a specific learning path by slug."""
        async for session in get_async_session():
            result = await session.execute(
                select(LearningPath)
                .where(and_(LearningPath.slug == slug, LearningPath.is_active == True))
                .options(
                    selectinload(LearningPath.modules).selectinload(LearningModule.lessons)
                )
            )
            path = result.scalar_one_or_none()
            
            if path:
                return _path_to_type(path)
            return None
    
    @strawberry.field
    async def lesson(
        self,
        info: Info,
        id: strawberry.ID
    ) -> Optional[LearningLessonType]:
        """Get a specific lesson by ID."""
        async for session in get_async_session():
            result = await session.execute(
                select(LearningLesson).where(LearningLesson.id == UUID(id))
            )
            lesson = result.scalar_one_or_none()
            
            if lesson:
                return _lesson_to_type(lesson)
            return None
    
    @strawberry.field
    async def my_progress(
        self,
        info: Info
    ) -> List[PathProgressType]:
        """Get current user's learning progress for all paths."""
        user = await get_current_user(info)
        
        async for session in get_async_session():
            result = await session.execute(
                select(LearningProgress)
                .where(LearningProgress.user_id == user.id)
            )
            progress = result.scalars().all()
            
            return [_progress_to_type(p) for p in progress]
    
    @strawberry.field
    async def lesson_progress(
        self,
        info: Info,
        lesson_id: strawberry.ID
    ) -> Optional[LessonProgressType]:
        """Get current user's progress for a specific lesson."""
        user = await get_current_user(info)
        
        async for session in get_async_session():
            result = await session.execute(
                select(LessonProgress)
                .where(and_(
                    LessonProgress.user_id == user.id,
                    LessonProgress.lesson_id == UUID(lesson_id)
                ))
            )
            progress = result.scalar_one_or_none()
            
            if progress:
                return _lesson_progress_to_type(progress)
            return None
    
    @strawberry.field
    async def my_preferences(
        self,
        info: Info
    ) -> Optional[LearningPreferencesType]:
        """Get current user's learning preferences."""
        user = await get_current_user(info)
        
        async for session in get_async_session():
            result = await session.execute(
                select(UserLearningPreferences)
                .where(UserLearningPreferences.user_id == user.id)
            )
            prefs = result.scalar_one_or_none()
            
            if prefs:
                return LearningPreferencesType(
                    preferred_pace=prefs.preferred_pace,
                    preferred_depth=prefs.preferred_depth,
                    enable_exercises=prefs.enable_exercises,
                    enable_tutor=prefs.enable_tutor,
                    focus_areas=prefs.focus_areas or [],
                    writing_goals=prefs.writing_goals or [],
                    daily_lesson_goal=prefs.daily_lesson_goal,
                    daily_exercise_goal=prefs.daily_exercise_goal
                )
            return None
    
    @strawberry.field
    async def tutor_sessions(
        self,
        info: Info,
        limit: int = 10
    ) -> List[TutorSessionType]:
        """Get current user's recent tutor sessions."""
        user = await get_current_user(info)
        
        async for session in get_async_session():
            result = await session.execute(
                select(TutorSession)
                .where(TutorSession.user_id == user.id)
                .order_by(TutorSession.created_at.desc())
                .limit(limit)
            )
            sessions = result.scalars().all()
            
            return [_tutor_session_to_type(s) for s in sessions]


# Mutations

@strawberry.type
class LearningMutation:
    
    @strawberry.mutation
    async def start_path(
        self,
        info: Info,
        path_id: strawberry.ID
    ) -> PathProgressType:
        """Start a new learning path."""
        user = await get_current_user(info)
        
        async for session in get_async_session():
            # Check if progress already exists
            result = await session.execute(
                select(LearningProgress)
                .where(and_(
                    LearningProgress.user_id == user.id,
                    LearningProgress.path_id == UUID(path_id)
                ))
            )
            progress = result.scalar_one_or_none()
            
            if not progress:
                progress = LearningProgress(
                    user_id=user.id,
                    path_id=UUID(path_id),
                    status="in_progress",
                    started_at=datetime.utcnow()
                )
                session.add(progress)
                await session.commit()
                await session.refresh(progress)
            
            return _progress_to_type(progress)
    
    @strawberry.mutation
    async def update_lesson_progress(
        self,
        info: Info,
        input: UpdateLessonProgressInput
    ) -> LessonProgressType:
        """Update progress for a specific lesson."""
        user = await get_current_user(info)
        
        async for session in get_async_session():
            result = await session.execute(
                select(LessonProgress)
                .where(and_(
                    LessonProgress.user_id == user.id,
                    LessonProgress.lesson_id == UUID(input.lesson_id)
                ))
            )
            progress = result.scalar_one_or_none()
            
            if not progress:
                progress = LessonProgress(
                    user_id=user.id,
                    lesson_id=UUID(input.lesson_id),
                    started_at=datetime.utcnow()
                )
                session.add(progress)
            
            if input.status:
                progress.status = input.status
                if input.status == "completed":
                    progress.completed_at = datetime.utcnow()
            if input.progress_percentage is not None:
                progress.progress_percentage = input.progress_percentage
            if input.time_spent_minutes is not None:
                progress.time_spent_minutes += input.time_spent_minutes
            if input.notes is not None:
                progress.notes = input.notes
            if input.is_bookmarked is not None:
                progress.is_bookmarked = input.is_bookmarked
            
            progress.last_accessed_at = datetime.utcnow()
            
            await session.commit()
            await session.refresh(progress)
            
            return _lesson_progress_to_type(progress)
    
    @strawberry.mutation
    async def submit_exercise(
        self,
        info: Info,
        input: SubmitExerciseInput
    ) -> LessonProgressType:
        """Submit answers for an exercise."""
        user = await get_current_user(info)
        
        async for session in get_async_session():
            # Get the exercise
            result = await session.execute(
                select(LearningExercise)
                .where(LearningExercise.id == UUID(input.exercise_id))
            )
            exercise = result.scalar_one_or_none()
            
            if not exercise:
                raise ValueError("Exercise not found")
            
            # Calculate score (simplified - in real app would be more sophisticated)
            score = _calculate_exercise_score(exercise, input.answers)
            
            # Update lesson progress
            result = await session.execute(
                select(LessonProgress)
                .where(and_(
                    LessonProgress.user_id == user.id,
                    LessonProgress.lesson_id == UUID(input.lesson_id)
                ))
            )
            progress = result.scalar_one_or_none()
            
            if not progress:
                progress = LessonProgress(
                    user_id=user.id,
                    lesson_id=UUID(input.lesson_id)
                )
                session.add(progress)
            
            progress.exercise_attempts += 1
            progress.exercise_last_score = score
            if progress.exercise_best_score is None or score > progress.exercise_best_score:
                progress.exercise_best_score = score
            progress.exercise_data = input.answers
            
            await session.commit()
            await session.refresh(progress)
            
            return _lesson_progress_to_type(progress)
    
    @strawberry.mutation
    async def send_tutor_message(
        self,
        info: Info,
        input: TutorMessageInput
    ) -> TutorSessionType:
        """Send a message to the AI tutor."""
        user = await get_current_user(info)
        
        async for session in get_async_session():
            # Get or create tutor session
            if input.session_id:
                result = await session.execute(
                    select(TutorSession)
                    .where(and_(
                        TutorSession.id == UUID(input.session_id),
                        TutorSession.user_id == user.id
                    ))
                )
                tutor_session = result.scalar_one_or_none()
            else:
                tutor_session = TutorSession(
                    user_id=user.id,
                    lesson_id=UUID(input.lesson_id) if input.lesson_id else None,
                    messages=[]
                )
                session.add(tutor_session)
            
            if not tutor_session:
                raise ValueError("Session not found")
            
            # Add user message
            messages = tutor_session.messages or []
            messages.append({
                "role": "user",
                "content": input.content,
                "timestamp": datetime.utcnow().isoformat()
            })
            
            # Generate AI response (would call AI service in real implementation)
            ai_response = await _generate_tutor_response(input.content, tutor_session)
            messages.append({
                "role": "assistant",
                "content": ai_response,
                "timestamp": datetime.utcnow().isoformat()
            })
            
            tutor_session.messages = messages
            
            await session.commit()
            await session.refresh(tutor_session)
            
            return _tutor_session_to_type(tutor_session)
    
    @strawberry.mutation
    async def update_preferences(
        self,
        info: Info,
        input: UpdatePreferencesInput
    ) -> LearningPreferencesType:
        """Update learning preferences."""
        user = await get_current_user(info)
        
        async for session in get_async_session():
            result = await session.execute(
                select(UserLearningPreferences)
                .where(UserLearningPreferences.user_id == user.id)
            )
            prefs = result.scalar_one_or_none()
            
            if not prefs:
                prefs = UserLearningPreferences(user_id=user.id)
                session.add(prefs)
            
            if input.preferred_pace is not None:
                prefs.preferred_pace = input.preferred_pace
            if input.preferred_depth is not None:
                prefs.preferred_depth = input.preferred_depth
            if input.enable_exercises is not None:
                prefs.enable_exercises = input.enable_exercises
            if input.enable_tutor is not None:
                prefs.enable_tutor = input.enable_tutor
            if input.focus_areas is not None:
                prefs.focus_areas = input.focus_areas
            if input.writing_goals is not None:
                prefs.writing_goals = input.writing_goals
            if input.daily_lesson_goal is not None:
                prefs.daily_lesson_goal = input.daily_lesson_goal
            if input.daily_exercise_goal is not None:
                prefs.daily_exercise_goal = input.daily_exercise_goal
            
            await session.commit()
            await session.refresh(prefs)
            
            return LearningPreferencesType(
                preferred_pace=prefs.preferred_pace,
                preferred_depth=prefs.preferred_depth,
                enable_exercises=prefs.enable_exercises,
                enable_tutor=prefs.enable_tutor,
                focus_areas=prefs.focus_areas or [],
                writing_goals=prefs.writing_goals or [],
                daily_lesson_goal=prefs.daily_lesson_goal,
                daily_exercise_goal=prefs.daily_exercise_goal
            )


# Helper functions

def _path_to_type(path: LearningPath) -> LearningPathType:
    """Convert LearningPath model to GraphQL type."""
    return LearningPathType(
        id=strawberry.ID(str(path.id)),
        title=path.title,
        slug=path.slug,
        description=path.description,
        category=path.category,
        difficulty_level=path.difficulty_level,
        estimated_duration_minutes=path.estimated_duration_minutes,
        icon=path.icon,
        modules=[
            LearningModuleType(
                id=strawberry.ID(str(m.id)),
                title=m.title,
                slug=m.slug,
                description=m.description,
                sort_order=m.sort_order,
                lessons=[_lesson_to_type(l) for l in m.lessons]
            )
            for m in path.modules
        ]
    )


def _lesson_to_type(lesson: LearningLesson) -> LearningLessonType:
    """Convert LearningLesson model to GraphQL type."""
    return LearningLessonType(
        id=strawberry.ID(str(lesson.id)),
        title=lesson.title,
        slug=lesson.slug,
        content=lesson.content,
        content_source=lesson.content_source,
        estimated_duration_minutes=lesson.estimated_duration_minutes,
        has_exercise=lesson.has_exercise,
        sort_order=lesson.sort_order
    )


def _progress_to_type(progress: LearningProgress) -> PathProgressType:
    """Convert LearningProgress model to GraphQL type."""
    return PathProgressType(
        id=strawberry.ID(str(progress.id)),
        path_id=strawberry.ID(str(progress.path_id)),
        status=progress.status,
        progress_percentage=progress.progress_percentage,
        lessons_completed=progress.lessons_completed,
        total_time_spent_minutes=progress.total_time_spent_minutes,
        average_score=progress.average_score,
        started_at=progress.started_at,
        completed_at=progress.completed_at
    )


def _lesson_progress_to_type(progress: LessonProgress) -> LessonProgressType:
    """Convert LessonProgress model to GraphQL type."""
    return LessonProgressType(
        id=strawberry.ID(str(progress.id)),
        lesson_id=strawberry.ID(str(progress.lesson_id)),
        status=progress.status,
        progress_percentage=progress.progress_percentage,
        time_spent_minutes=progress.time_spent_minutes,
        exercise_best_score=progress.exercise_best_score,
        notes=progress.notes,
        is_bookmarked=progress.is_bookmarked,
        completed_at=progress.completed_at
    )


def _tutor_session_to_type(session: TutorSession) -> TutorSessionType:
    """Convert TutorSession model to GraphQL type."""
    messages = []
    for msg in (session.messages or []):
        messages.append(TutorMessageType(
            role=msg["role"],
            content=msg["content"],
            timestamp=datetime.fromisoformat(msg["timestamp"])
        ))
    
    return TutorSessionType(
        id=strawberry.ID(str(session.id)),
        topic=session.topic,
        messages=messages,
        status=session.status,
        started_at=session.started_at
    )


def _calculate_exercise_score(exercise: LearningExercise, answers: dict) -> float:
    """Calculate score for an exercise submission."""
    # Simplified scoring - would be more sophisticated in real implementation
    if not exercise.correct_answer:
        return 100.0  # If no correct answer defined, give full credit
    
    correct = exercise.correct_answer
    if isinstance(correct, dict) and isinstance(answers, dict):
        total = len(correct)
        matching = sum(1 for k, v in correct.items() if answers.get(k) == v)
        return (matching / total) * 100 if total > 0 else 0.0
    
    return 100.0 if answers == correct else 0.0


async def _generate_tutor_response(message: str, session: TutorSession) -> str:
    """Generate AI tutor response. Placeholder for actual AI integration."""
    # In real implementation, this would call the AI service with:
    # - The lesson content as context
    # - The conversation history
    # - Purdue OWL writing guidelines
    
    return (
        f"I understand your question about writing. As a writing tutor, I'm here to help! "
        f"Based on Purdue OWL guidelines, here's what I can tell you: "
        f"[This is a placeholder response. The actual AI tutor would provide "
        f"contextual help based on the lesson content and your specific question.]"
    )
