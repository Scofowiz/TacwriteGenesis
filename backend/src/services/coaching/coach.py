"""
Coaching Service - T196

Premium writing coach service with style analysis and market intelligence.
"""

from typing import Optional, Dict, Any, List
from dataclasses import dataclass
from datetime import datetime
import re
from collections import Counter


@dataclass
class StyleAnalysisResult:
    """Result of writing style analysis."""
    voice_characteristics: Dict[str, Any]
    strengths: List[str]
    areas_for_improvement: List[str]
    comparable_authors: List[Dict[str, str]]
    unique_elements: List[str]
    readability_metrics: Dict[str, float]
    vocabulary_analysis: Dict[str, Any]


@dataclass
class MarketIntelResult:
    """Result of market intelligence analysis."""
    genre_trends: Dict[str, Any]
    audience_insights: Dict[str, Any]
    competitive_positioning: Dict[str, Any]
    opportunities: List[Dict[str, str]]


@dataclass
class GrowthRoadmapResult:
    """Personalized growth roadmap for the writer."""
    current_level: str
    target_level: str
    milestones: List[Dict[str, Any]]
    recommended_exercises: List[Dict[str, str]]
    resources: List[Dict[str, str]]
    estimated_timeline: str


class CoachingService:
    """Premium writing coach service."""
    
    def __init__(self, ai_service=None):
        self.ai_service = ai_service
    
    async def analyze_style(
        self,
        writing_sample: str,
        genre: Optional[str] = None,
        context: Optional[Dict[str, Any]] = None
    ) -> StyleAnalysisResult:
        """Analyze writing style and provide detailed feedback."""
        
        # Basic text analysis
        readability = self._calculate_readability(writing_sample)
        vocabulary = self._analyze_vocabulary(writing_sample)
        sentence_patterns = self._analyze_sentence_patterns(writing_sample)
        
        # Identify voice characteristics
        voice_characteristics = self._identify_voice(writing_sample, sentence_patterns, vocabulary)
        
        # Identify strengths and areas for improvement
        strengths, improvements = self._assess_strengths(writing_sample, readability, vocabulary)
        
        # Find comparable authors (would use AI in real implementation)
        comparable_authors = self._find_comparable_authors(voice_characteristics, genre)
        
        # Identify unique elements
        unique_elements = self._identify_unique_elements(writing_sample)
        
        return StyleAnalysisResult(
            voice_characteristics=voice_characteristics,
            strengths=strengths,
            areas_for_improvement=improvements,
            comparable_authors=comparable_authors,
            unique_elements=unique_elements,
            readability_metrics=readability,
            vocabulary_analysis=vocabulary
        )
    
    async def generate_market_intelligence(
        self,
        genre: str,
        writing_sample: Optional[str] = None,
        target_audience: Optional[str] = None
    ) -> MarketIntelResult:
        """Generate market intelligence for the writer's genre."""
        
        # Genre trends (would be fetched from market data in real implementation)
        genre_trends = self._get_genre_trends(genre)
        
        # Audience insights
        audience_insights = self._get_audience_insights(genre, target_audience)
        
        # Competitive positioning
        competitive_positioning = self._analyze_competitive_position(genre, writing_sample)
        
        # Opportunities
        opportunities = self._identify_opportunities(genre, genre_trends)
        
        return MarketIntelResult(
            genre_trends=genre_trends,
            audience_insights=audience_insights,
            competitive_positioning=competitive_positioning,
            opportunities=opportunities
        )
    
    async def create_growth_roadmap(
        self,
        style_analysis: StyleAnalysisResult,
        goals: List[str],
        current_skill_level: Optional[str] = None
    ) -> GrowthRoadmapResult:
        """Create personalized growth roadmap based on analysis and goals."""
        
        # Determine current level if not provided
        if not current_skill_level:
            current_skill_level = self._assess_skill_level(style_analysis)
        
        # Determine target level based on goals
        target_level = self._determine_target_level(goals, current_skill_level)
        
        # Create milestones
        milestones = self._create_milestones(
            current_skill_level,
            target_level,
            style_analysis.areas_for_improvement,
            goals
        )
        
        # Recommend exercises
        recommended_exercises = self._recommend_exercises(
            style_analysis.areas_for_improvement,
            goals
        )
        
        # Gather resources
        resources = self._gather_resources(goals, style_analysis)
        
        # Estimate timeline
        timeline = self._estimate_timeline(current_skill_level, target_level, len(milestones))
        
        return GrowthRoadmapResult(
            current_level=current_skill_level,
            target_level=target_level,
            milestones=milestones,
            recommended_exercises=recommended_exercises,
            resources=resources,
            estimated_timeline=timeline
        )
    
    async def provide_feedback(
        self,
        writing_sample: str,
        focus_areas: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """Provide detailed feedback on writing sample."""
        
        feedback = {
            "overall_impression": self._generate_overall_impression(writing_sample),
            "detailed_feedback": [],
            "actionable_suggestions": []
        }
        
        # Analyze different aspects
        aspects = focus_areas or ["clarity", "voice", "pacing", "dialogue", "description"]
        
        for aspect in aspects:
            aspect_feedback = self._analyze_aspect(writing_sample, aspect)
            feedback["detailed_feedback"].append({
                "aspect": aspect,
                "rating": aspect_feedback["rating"],
                "comments": aspect_feedback["comments"],
                "examples": aspect_feedback["examples"]
            })
            feedback["actionable_suggestions"].extend(aspect_feedback["suggestions"])
        
        return feedback
    
    # Private helper methods
    
    def _calculate_readability(self, text: str) -> Dict[str, float]:
        """Calculate readability metrics."""
        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        words = text.split()
        
        avg_sentence_length = len(words) / max(len(sentences), 1)
        avg_word_length = sum(len(w) for w in words) / max(len(words), 1)
        
        # Simplified Flesch-Kincaid
        syllables = sum(self._count_syllables(w) for w in words)
        avg_syllables = syllables / max(len(words), 1)
        
        flesch_reading_ease = 206.835 - 1.015 * avg_sentence_length - 84.6 * avg_syllables
        flesch_kincaid_grade = 0.39 * avg_sentence_length + 11.8 * avg_syllables - 15.59
        
        return {
            "flesch_reading_ease": max(0, min(100, flesch_reading_ease)),
            "flesch_kincaid_grade": max(0, flesch_kincaid_grade),
            "avg_sentence_length": avg_sentence_length,
            "avg_word_length": avg_word_length,
            "sentence_count": len(sentences),
            "word_count": len(words)
        }
    
    def _count_syllables(self, word: str) -> int:
        """Count syllables in a word (simplified)."""
        word = word.lower()
        count = 0
        vowels = "aeiouy"
        prev_vowel = False
        
        for char in word:
            is_vowel = char in vowels
            if is_vowel and not prev_vowel:
                count += 1
            prev_vowel = is_vowel
        
        if word.endswith("e"):
            count -= 1
        
        return max(1, count)
    
    def _analyze_vocabulary(self, text: str) -> Dict[str, Any]:
        """Analyze vocabulary usage."""
        words = re.findall(r'\b[a-zA-Z]+\b', text.lower())
        unique_words = set(words)
        
        # Calculate type-token ratio (vocabulary richness)
        ttr = len(unique_words) / max(len(words), 1)
        
        # Find most common words (excluding common stop words)
        stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 
                      'of', 'with', 'by', 'from', 'it', 'is', 'was', 'were', 'be', 'been',
                      'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
                      'could', 'should', 'may', 'might', 'can', 'that', 'this', 'these'}
        
        content_words = [w for w in words if w not in stop_words and len(w) > 2]
        word_freq = Counter(content_words)
        
        return {
            "total_words": len(words),
            "unique_words": len(unique_words),
            "type_token_ratio": ttr,
            "vocabulary_richness": "high" if ttr > 0.7 else "medium" if ttr > 0.5 else "low",
            "most_common": word_freq.most_common(10)
        }
    
    def _analyze_sentence_patterns(self, text: str) -> Dict[str, Any]:
        """Analyze sentence patterns and variety."""
        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        
        lengths = [len(s.split()) for s in sentences]
        
        # Categorize sentence lengths
        short = sum(1 for l in lengths if l < 10)
        medium = sum(1 for l in lengths if 10 <= l < 20)
        long = sum(1 for l in lengths if l >= 20)
        
        # Check for variety
        variance = 0
        if len(lengths) > 1:
            mean = sum(lengths) / len(lengths)
            variance = sum((l - mean) ** 2 for l in lengths) / len(lengths)
        
        return {
            "sentence_count": len(sentences),
            "length_distribution": {
                "short": short,
                "medium": medium,
                "long": long
            },
            "length_variance": variance,
            "variety_rating": "excellent" if variance > 50 else "good" if variance > 20 else "needs_work"
        }
    
    def _identify_voice(
        self,
        text: str,
        sentence_patterns: Dict[str, Any],
        vocabulary: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Identify voice characteristics."""
        
        # Analyze tone indicators
        text_lower = text.lower()
        
        tone_indicators = {
            "formal": len(re.findall(r'\b(therefore|however|furthermore|consequently)\b', text_lower)),
            "casual": len(re.findall(r'\b(kinda|gonna|wanna|yeah|okay)\b', text_lower)),
            "emotional": len(re.findall(r'[!?]{2,}|[A-Z]{3,}', text)),
            "descriptive": len(re.findall(r'\b(beautiful|gorgeous|stunning|dark|bright|soft|harsh)\b', text_lower))
        }
        
        # Determine primary tone
        primary_tone = max(tone_indicators, key=tone_indicators.get)
        if all(v == 0 for v in tone_indicators.values()):
            primary_tone = "neutral"
        
        return {
            "primary_tone": primary_tone,
            "formality_level": "formal" if tone_indicators["formal"] > tone_indicators["casual"] else "casual",
            "vocabulary_richness": vocabulary["vocabulary_richness"],
            "sentence_variety": sentence_patterns["variety_rating"],
            "stylistic_markers": {k: v for k, v in tone_indicators.items() if v > 0}
        }
    
    def _assess_strengths(
        self,
        text: str,
        readability: Dict[str, float],
        vocabulary: Dict[str, Any]
    ) -> tuple[List[str], List[str]]:
        """Assess strengths and areas for improvement."""
        strengths = []
        improvements = []
        
        # Readability assessment
        if 60 <= readability["flesch_reading_ease"] <= 80:
            strengths.append("Clear and accessible prose")
        elif readability["flesch_reading_ease"] < 40:
            improvements.append("Consider simplifying sentence structure for clarity")
        
        # Vocabulary assessment
        if vocabulary["type_token_ratio"] > 0.6:
            strengths.append("Rich and varied vocabulary")
        elif vocabulary["type_token_ratio"] < 0.4:
            improvements.append("Try using more varied word choices")
        
        # Sentence length assessment
        if readability["avg_sentence_length"] > 25:
            improvements.append("Consider breaking up longer sentences")
        elif readability["avg_sentence_length"] < 10:
            improvements.append("Vary sentence length for better flow")
        
        # Add default strengths/improvements if lists are empty
        if not strengths:
            strengths = ["Consistent writing style", "Good foundational skills"]
        if not improvements:
            improvements = ["Continue developing your unique voice"]
        
        return strengths, improvements
    
    def _find_comparable_authors(
        self,
        voice: Dict[str, Any],
        genre: Optional[str]
    ) -> List[Dict[str, str]]:
        """Find comparable published authors."""
        # This would use AI and a database of author profiles in real implementation
        
        comparisons = []
        
        if voice.get("formality_level") == "formal":
            comparisons.append({
                "author": "Henry James",
                "reason": "Complex sentence structures and formal prose"
            })
        else:
            comparisons.append({
                "author": "Ernest Hemingway",
                "reason": "Direct, accessible prose style"
            })
        
        if voice.get("vocabulary_richness") == "high":
            comparisons.append({
                "author": "Vladimir Nabokov",
                "reason": "Rich vocabulary and precise word choice"
            })
        
        return comparisons[:3]
    
    def _identify_unique_elements(self, text: str) -> List[str]:
        """Identify unique stylistic elements."""
        unique_elements = []
        
        # Check for distinctive patterns
        if re.search(r'—', text):
            unique_elements.append("Effective use of em-dashes for emphasis")
        
        if re.search(r'\.\.\.|…', text):
            unique_elements.append("Use of ellipses to create suspense or trailing thoughts")
        
        # Check for dialogue patterns
        dialogue_count = len(re.findall(r'"[^"]*"', text))
        if dialogue_count > 5:
            unique_elements.append("Strong dialogue presence")
        
        # Check for sensory language
        sensory_words = len(re.findall(
            r'\b(saw|heard|felt|smelled|tasted|touched|looked|sounded|seemed)\b',
            text.lower()
        ))
        if sensory_words > 3:
            unique_elements.append("Vivid sensory descriptions")
        
        return unique_elements or ["Developing your unique voice"]
    
    def _get_genre_trends(self, genre: str) -> Dict[str, Any]:
        """Get current trends in the specified genre."""
        # This would be fetched from market research APIs in real implementation
        
        trends = {
            "fiction": {
                "hot_themes": ["climate fiction", "found family", "dual timeline"],
                "reader_preferences": "Character-driven narratives with emotional depth",
                "format_trends": "Standalone novels performing well, series still popular",
                "market_outlook": "Strong, with growing demand for diverse voices"
            },
            "romance": {
                "hot_themes": ["slow burn", "small town", "second chance"],
                "reader_preferences": "Emotional payoff and satisfying endings",
                "format_trends": "Series and connected standalones",
                "market_outlook": "Excellent, consistent reader demand"
            },
            "thriller": {
                "hot_themes": ["tech thrillers", "domestic suspense", "psychological"],
                "reader_preferences": "Fast pacing with unpredictable twists",
                "format_trends": "Standalones preferred",
                "market_outlook": "Strong audiobook market"
            },
            "fantasy": {
                "hot_themes": ["romantasy", "cozy fantasy", "progression"],
                "reader_preferences": "Unique magic systems and diverse characters",
                "format_trends": "Series dominate, especially trilogies",
                "market_outlook": "Growing rapidly, especially in YA/NA crossover"
            }
        }
        
        return trends.get(genre.lower(), trends["fiction"])
    
    def _get_audience_insights(
        self,
        genre: str,
        target_audience: Optional[str]
    ) -> Dict[str, Any]:
        """Get audience insights for the genre."""
        
        return {
            "primary_demographics": f"Adults 25-54, predominantly female readers for {genre}",
            "reading_habits": "Average 2-3 books per month, heavy e-reader and audiobook usage",
            "discovery_channels": ["BookTok/BookTube", "Goodreads", "Newsletter recommendations"],
            "price_sensitivity": "Willing to pay $4.99-9.99 for ebooks, $14.99+ for debut hardcovers",
            "engagement_preferences": "Appreciate author interaction on social media"
        }
    
    def _analyze_competitive_position(
        self,
        genre: str,
        writing_sample: Optional[str]
    ) -> Dict[str, Any]:
        """Analyze competitive positioning."""
        
        return {
            "market_saturation": "Moderate" if genre.lower() in ["romance", "thriller"] else "Low",
            "differentiation_opportunities": [
                "Unique voice or perspective",
                "Underserved niche within genre",
                "Cross-genre appeal"
            ],
            "barriers_to_entry": "Low for self-publishing, moderate for traditional",
            "success_factors": [
                "Consistent output",
                "Strong reader engagement",
                "Professional presentation"
            ]
        }
    
    def _identify_opportunities(
        self,
        genre: str,
        trends: Dict[str, Any]
    ) -> List[Dict[str, str]]:
        """Identify market opportunities."""
        
        return [
            {
                "opportunity": "Emerging subgenre",
                "description": f"Growing demand for {trends.get('hot_themes', ['new themes'])[0]} in {genre}",
                "action": "Consider incorporating trending themes"
            },
            {
                "opportunity": "Format expansion",
                "description": "Audiobook market growing 25% annually",
                "action": "Plan for audio adaptation from the start"
            },
            {
                "opportunity": "Direct reader connection",
                "description": "Readers increasingly value author authenticity",
                "action": "Build newsletter and social media presence"
            }
        ]
    
    def _assess_skill_level(self, style_analysis: StyleAnalysisResult) -> str:
        """Assess current skill level from style analysis."""
        
        # Use readability and vocabulary metrics
        reading_ease = style_analysis.readability_metrics.get("flesch_reading_ease", 50)
        ttr = style_analysis.vocabulary_analysis.get("type_token_ratio", 0.5)
        
        score = 0
        
        # Readability in good range
        if 50 <= reading_ease <= 70:
            score += 2
        elif 40 <= reading_ease <= 80:
            score += 1
        
        # Vocabulary richness
        if ttr > 0.6:
            score += 2
        elif ttr > 0.4:
            score += 1
        
        # Strengths count
        score += min(len(style_analysis.strengths), 3)
        
        if score >= 6:
            return "advanced"
        elif score >= 3:
            return "intermediate"
        else:
            return "beginner"
    
    def _determine_target_level(self, goals: List[str], current_level: str) -> str:
        """Determine target level based on goals."""
        
        goal_text = " ".join(goals).lower()
        
        if "publish" in goal_text or "professional" in goal_text:
            return "professional"
        elif "advanced" in goal_text:
            return "advanced"
        elif current_level == "beginner":
            return "intermediate"
        else:
            return "advanced"
    
    def _create_milestones(
        self,
        current_level: str,
        target_level: str,
        improvements: List[str],
        goals: List[str]
    ) -> List[Dict[str, Any]]:
        """Create milestones for growth roadmap."""
        
        milestones = []
        
        # Add improvement-based milestones
        for i, improvement in enumerate(improvements[:3]):
            milestones.append({
                "title": f"Improve: {improvement[:50]}",
                "description": improvement,
                "order": i + 1,
                "estimated_weeks": 2 + i
            })
        
        # Add goal-based milestones
        for i, goal in enumerate(goals[:2]):
            milestones.append({
                "title": f"Goal: {goal[:50]}",
                "description": goal,
                "order": len(improvements) + i + 1,
                "estimated_weeks": 4 + i * 2
            })
        
        # Add level-up milestone
        milestones.append({
            "title": f"Reach {target_level} level",
            "description": f"Demonstrate consistent {target_level}-level writing skills",
            "order": len(milestones) + 1,
            "estimated_weeks": 12
        })
        
        return milestones
    
    def _recommend_exercises(
        self,
        improvements: List[str],
        goals: List[str]
    ) -> List[Dict[str, str]]:
        """Recommend exercises based on improvement areas."""
        
        exercises = []
        
        # Map common improvements to exercises
        exercise_map = {
            "sentence": {
                "title": "Sentence Variety Practice",
                "description": "Rewrite a paragraph using only short sentences, then only long. Finally, mix them for rhythm."
            },
            "vocabulary": {
                "title": "Word Bank Building",
                "description": "Keep a running list of interesting words from your reading. Use 3 new words in each writing session."
            },
            "clarity": {
                "title": "Clarity Revision",
                "description": "Take a complex paragraph and simplify it to half the word count while keeping all meaning."
            },
            "dialogue": {
                "title": "Dialogue-Only Scene",
                "description": "Write a 500-word scene using only dialogue—no tags, no description."
            },
            "description": {
                "title": "Sensory Immersion",
                "description": "Describe a location using all five senses in 200 words."
            }
        }
        
        for improvement in improvements:
            for key, exercise in exercise_map.items():
                if key in improvement.lower():
                    exercises.append(exercise)
                    break
        
        # Add default exercises if none matched
        if not exercises:
            exercises = [
                {"title": "Daily Freewriting", "description": "Write for 15 minutes without stopping or editing."},
                {"title": "Copy Work", "description": "Hand-copy a passage from an admired author to internalize rhythm."}
            ]
        
        return exercises[:5]
    
    def _gather_resources(
        self,
        goals: List[str],
        style_analysis: StyleAnalysisResult
    ) -> List[Dict[str, str]]:
        """Gather recommended resources."""
        
        return [
            {"title": "On Writing", "author": "Stephen King", "type": "book"},
            {"title": "Self-Editing for Fiction Writers", "author": "Renni Browne", "type": "book"},
            {"title": "Purdue OWL", "url": "https://owl.purdue.edu", "type": "website"},
            {"title": "WritingExcuses Podcast", "url": "https://writingexcuses.com", "type": "podcast"}
        ]
    
    def _estimate_timeline(
        self,
        current_level: str,
        target_level: str,
        milestone_count: int
    ) -> str:
        """Estimate timeline for growth roadmap."""
        
        level_gap = {
            ("beginner", "intermediate"): 3,
            ("beginner", "advanced"): 6,
            ("beginner", "professional"): 12,
            ("intermediate", "advanced"): 3,
            ("intermediate", "professional"): 9,
            ("advanced", "professional"): 6
        }
        
        months = level_gap.get((current_level, target_level), 6)
        months = max(months, milestone_count * 1.5)
        
        if months <= 3:
            return "3 months"
        elif months <= 6:
            return "3-6 months"
        elif months <= 12:
            return "6-12 months"
        else:
            return "12+ months"
    
    def _generate_overall_impression(self, text: str) -> str:
        """Generate overall impression of writing sample."""
        
        word_count = len(text.split())
        
        if word_count < 100:
            return "Brief sample shows promise. Provide more text for detailed analysis."
        elif word_count < 500:
            return "Solid writing sample demonstrating clear narrative ability. More content would allow for deeper style analysis."
        else:
            return "Substantial writing sample showing developed voice and style. Analysis reveals distinct patterns and opportunities for growth."
    
    def _analyze_aspect(self, text: str, aspect: str) -> Dict[str, Any]:
        """Analyze a specific aspect of writing."""
        
        # Simplified aspect analysis
        feedback = {
            "rating": 3,  # 1-5 scale
            "comments": [],
            "examples": [],
            "suggestions": []
        }
        
        if aspect == "clarity":
            sentences = text.split(".")
            long_sentences = [s for s in sentences if len(s.split()) > 30]
            if long_sentences:
                feedback["rating"] = 2
                feedback["comments"].append("Some sentences may benefit from simplification")
                feedback["suggestions"].append("Break complex sentences into shorter, clearer units")
            else:
                feedback["rating"] = 4
                feedback["comments"].append("Clear, accessible prose")
        
        elif aspect == "voice":
            feedback["rating"] = 3
            feedback["comments"].append("Developing a consistent voice")
            feedback["suggestions"].append("Read your work aloud to strengthen natural rhythm")
        
        elif aspect == "pacing":
            feedback["rating"] = 3
            feedback["comments"].append("Consider varying paragraph length for pacing")
            feedback["suggestions"].append("Use short paragraphs for tension, longer for reflection")
        
        elif aspect == "dialogue":
            dialogue_count = len(re.findall(r'"[^"]*"', text))
            if dialogue_count > 0:
                feedback["rating"] = 4
                feedback["comments"].append("Dialogue present and functional")
            else:
                feedback["rating"] = 2
                feedback["comments"].append("No dialogue detected in sample")
                feedback["suggestions"].append("Consider adding dialogue to bring characters to life")
        
        elif aspect == "description":
            sensory = len(re.findall(r'\b(saw|heard|felt|smell|taste|touch)\b', text.lower()))
            if sensory > 3:
                feedback["rating"] = 4
                feedback["comments"].append("Good use of sensory details")
            else:
                feedback["rating"] = 3
                feedback["suggestions"].append("Incorporate more sensory details for immersion")
        
        return feedback
