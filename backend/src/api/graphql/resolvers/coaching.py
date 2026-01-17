"""
Coaching GraphQL Resolvers - T197

GraphQL resolvers for premium coaching features.
"""

from typing import Optional, List
from datetime import datetime
import strawberry
from strawberry.types import Info

from src.models.coaching_session import CoachingSession
from src.services.coaching.coach import WritingCoachService


@strawberry.type
class StyleMetrics:
    voice_strength: int
    sentence_variety: int
    word_choice_richness: int
    pacing_score: int
    dialogue_effectiveness: int
    descriptive_vividness: int
    emotional_resonance: int
    uniqueness_index: int


@strawberry.type
class StyleAnalysisResult:
    metrics: StyleMetrics
    overall_score: int
    strengths: List[str]
    areas_to_improve: List[str]
    detailed_feedback: str
    comparable_authors: List[str]
    voice_signature: str


@strawberry.type
class GenreTrends:
    hot_themes: List[str]
    reader_preferences: str
    format_trends: str
    market_outlook: str


@strawberry.type
class AudienceInsights:
    primary_demographics: str
    reading_habits: str
    discovery_channels: List[str]
    price_sensitivity: str


@strawberry.type
class CompetitivePosition:
    market_saturation: str
    differentiation_opportunities: List[str]
    barriers_to_entry: str
    success_factors: List[str]


@strawberry.type
class MarketOpportunity:
    opportunity: str
    description: str
    action: str


@strawberry.type
class MarketIntelResult:
    genre_trends: GenreTrends
    audience_insights: AudienceInsights
    competitive_positioning: CompetitivePosition
    opportunities: List[MarketOpportunity]


@strawberry.type
class RoadmapTask:
    id: str
    title: str
    completed: bool


@strawberry.type
class RoadmapMilestone:
    id: str
    title: str
    description: str
    status: str  # 'completed' | 'current' | 'upcoming' | 'locked'
    due_date: Optional[str]
    tasks: List[RoadmapTask]
    resources: Optional[List[str]]


@strawberry.type
class GrowthRoadmap:
    milestones: List[RoadmapMilestone]
    current_phase: str
    overall_progress: int
    next_action: str


@strawberry.type
class CoachingSessionType:
    id: strawberry.ID
    user_id: str
    session_type: str
    created_at: datetime
    summary: Optional[str]


@strawberry.type
class CoachingQuery:
    @strawberry.field
    async def style_analysis(
        self,
        info: Info,
        writing_sample: str
    ) -> StyleAnalysisResult:
        """Analyze writing style from a sample."""
        user = info.context.get("user")
        if not user:
            raise Exception("Authentication required")
        
        coach = WritingCoachService(info.context.get("db"))
        result = await coach.analyze_style(user.id, writing_sample)
        
        return StyleAnalysisResult(
            metrics=StyleMetrics(
                voice_strength=result["metrics"]["voice_strength"],
                sentence_variety=result["metrics"]["sentence_variety"],
                word_choice_richness=result["metrics"]["word_choice_richness"],
                pacing_score=result["metrics"]["pacing_score"],
                dialogue_effectiveness=result["metrics"]["dialogue_effectiveness"],
                descriptive_vividness=result["metrics"]["descriptive_vividness"],
                emotional_resonance=result["metrics"]["emotional_resonance"],
                uniqueness_index=result["metrics"]["uniqueness_index"]
            ),
            overall_score=result["overall_score"],
            strengths=result["strengths"],
            areas_to_improve=result["areas_to_improve"],
            detailed_feedback=result["detailed_feedback"],
            comparable_authors=result["comparable_authors"],
            voice_signature=result["voice_signature"]
        )
    
    @strawberry.field
    async def market_intel(
        self,
        info: Info,
        genre: str,
        subgenre: Optional[str] = None
    ) -> MarketIntelResult:
        """Get market intelligence for a genre."""
        user = info.context.get("user")
        if not user:
            raise Exception("Authentication required")
        
        coach = WritingCoachService(info.context.get("db"))
        result = await coach.get_market_intel(genre, subgenre)
        
        return MarketIntelResult(
            genre_trends=GenreTrends(
                hot_themes=result["genre_trends"]["hot_themes"],
                reader_preferences=result["genre_trends"]["reader_preferences"],
                format_trends=result["genre_trends"]["format_trends"],
                market_outlook=result["genre_trends"]["market_outlook"]
            ),
            audience_insights=AudienceInsights(
                primary_demographics=result["audience_insights"]["primary_demographics"],
                reading_habits=result["audience_insights"]["reading_habits"],
                discovery_channels=result["audience_insights"]["discovery_channels"],
                price_sensitivity=result["audience_insights"]["price_sensitivity"]
            ),
            competitive_positioning=CompetitivePosition(
                market_saturation=result["competitive_positioning"]["market_saturation"],
                differentiation_opportunities=result["competitive_positioning"]["differentiation_opportunities"],
                barriers_to_entry=result["competitive_positioning"]["barriers_to_entry"],
                success_factors=result["competitive_positioning"]["success_factors"]
            ),
            opportunities=[
                MarketOpportunity(
                    opportunity=opp["opportunity"],
                    description=opp["description"],
                    action=opp["action"]
                )
                for opp in result["opportunities"]
            ]
        )
    
    @strawberry.field
    async def growth_roadmap(
        self,
        info: Info
    ) -> GrowthRoadmap:
        """Get personalized growth roadmap."""
        user = info.context.get("user")
        if not user:
            raise Exception("Authentication required")
        
        coach = WritingCoachService(info.context.get("db"))
        result = await coach.get_growth_roadmap(user.id)
        
        milestones = [
            RoadmapMilestone(
                id=m["id"],
                title=m["title"],
                description=m["description"],
                status=m["status"],
                due_date=m.get("due_date"),
                tasks=[
                    RoadmapTask(id=t["id"], title=t["title"], completed=t["completed"])
                    for t in m["tasks"]
                ],
                resources=m.get("resources")
            )
            for m in result["milestones"]
        ]
        
        return GrowthRoadmap(
            milestones=milestones,
            current_phase=result["current_phase"],
            overall_progress=result["overall_progress"],
            next_action=result["next_action"]
        )
    
    @strawberry.field
    async def coaching_sessions(
        self,
        info: Info,
        session_type: Optional[str] = None,
        limit: int = 10
    ) -> List[CoachingSessionType]:
        """Get user's coaching session history."""
        user = info.context.get("user")
        if not user:
            raise Exception("Authentication required")
        
        db = info.context.get("db")
        
        query = db.query(CoachingSession).filter(
            CoachingSession.user_id == user.id
        )
        
        if session_type:
            query = query.filter(CoachingSession.session_type == session_type)
        
        sessions = query.order_by(CoachingSession.created_at.desc()).limit(limit).all()
        
        return [
            CoachingSessionType(
                id=strawberry.ID(str(s.id)),
                user_id=str(s.user_id),
                session_type=s.session_type,
                created_at=s.created_at,
                summary=s.style_data.get("summary") if s.style_data else None
            )
            for s in sessions
        ]


@strawberry.type
class CoachingMutation:
    @strawberry.mutation
    async def save_coaching_session(
        self,
        info: Info,
        session_type: str,
        data: str  # JSON string
    ) -> CoachingSessionType:
        """Save a coaching session."""
        import json
        
        user = info.context.get("user")
        if not user:
            raise Exception("Authentication required")
        
        db = info.context.get("db")
        session_data = json.loads(data)
        
        session = CoachingSession(
            user_id=user.id,
            session_type=session_type,
            style_data=session_data if session_type == "style_analysis" else None,
            market_data=session_data if session_type == "market_intel" else None,
            roadmap_data=session_data if session_type == "roadmap" else None,
            feedback_data=session_data if session_type == "feedback" else None
        )
        
        db.add(session)
        await db.commit()
        await db.refresh(session)
        
        return CoachingSessionType(
            id=strawberry.ID(str(session.id)),
            user_id=str(session.user_id),
            session_type=session.session_type,
            created_at=session.created_at,
            summary=None
        )
    
    @strawberry.mutation
    async def complete_roadmap_task(
        self,
        info: Info,
        milestone_id: str,
        task_id: str
    ) -> bool:
        """Mark a roadmap task as complete."""
        user = info.context.get("user")
        if not user:
            raise Exception("Authentication required")
        
        coach = WritingCoachService(info.context.get("db"))
        await coach.complete_task(user.id, milestone_id, task_id)
        
        return True
    
    @strawberry.mutation
    async def request_feedback(
        self,
        info: Info,
        writing_sample: str,
        focus_areas: List[str]
    ) -> str:
        """Request specific feedback on writing."""
        user = info.context.get("user")
        if not user:
            raise Exception("Authentication required")
        
        coach = WritingCoachService(info.context.get("db"))
        feedback = await coach.get_feedback(user.id, writing_sample, focus_areas)
        
        return feedback


# Export for schema registration
coaching_query = CoachingQuery
coaching_mutation = CoachingMutation
