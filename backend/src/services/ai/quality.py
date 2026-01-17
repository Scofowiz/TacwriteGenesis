"""
Quality Scoring Service (T097)

Implements quality scoring for AI-generated content using multiple metrics.
Used in the quality iteration loop to evaluate and improve AI outputs.
"""

from dataclasses import dataclass, field
from typing import Optional
import re
import math
from collections import Counter


@dataclass
class QualityMetrics:
    """Quality metrics for text content."""
    
    # Overall score (0.0 - 1.0)
    overall_score: float = 0.0
    
    # Individual metrics (0.0 - 1.0)
    clarity_score: float = 0.0
    coherence_score: float = 0.0
    engagement_score: float = 0.0
    readability_score: float = 0.0
    style_score: float = 0.0
    
    # Additional stats
    word_count: int = 0
    sentence_count: int = 0
    avg_sentence_length: float = 0.0
    flesch_reading_ease: float = 0.0
    repetition_rate: float = 0.0
    
    # Improvement tracking
    improvement_delta: float = 0.0
    
    def to_dict(self) -> dict:
        """Convert to dictionary."""
        return {
            "overall_score": self.overall_score,
            "clarity_score": self.clarity_score,
            "coherence_score": self.coherence_score,
            "engagement_score": self.engagement_score,
            "readability_score": self.readability_score,
            "style_score": self.style_score,
            "word_count": self.word_count,
            "sentence_count": self.sentence_count,
            "avg_sentence_length": self.avg_sentence_length,
            "flesch_reading_ease": self.flesch_reading_ease,
            "repetition_rate": self.repetition_rate,
            "improvement_delta": self.improvement_delta,
        }


class QualityScorer:
    """Scores text quality using multiple heuristic metrics."""
    
    # Common weak words to penalize
    WEAK_WORDS = {
        "very", "really", "just", "quite", "somewhat", "rather",
        "basically", "actually", "literally", "definitely",
        "thing", "things", "stuff", "got", "get", "nice", "good",
    }
    
    # Transition words that improve coherence
    TRANSITION_WORDS = {
        "however", "therefore", "furthermore", "moreover", "consequently",
        "nevertheless", "meanwhile", "subsequently", "additionally",
        "alternatively", "specifically", "particularly", "notably",
        "first", "second", "finally", "lastly", "initially",
    }
    
    # Engagement indicators
    ENGAGEMENT_PATTERNS = [
        r"\?",  # Questions
        r"!",   # Exclamations
        r'"[^"]+"|\'[^\']+\'',  # Dialogue
        r"\b(imagine|consider|picture|think about)\b",  # Calls to action
    ]
    
    def __init__(self):
        self._engagement_regexes = [
            re.compile(pattern, re.IGNORECASE) 
            for pattern in self.ENGAGEMENT_PATTERNS
        ]
    
    def score(self, text: str, original_text: Optional[str] = None) -> QualityMetrics:
        """Score the quality of text content."""
        if not text or not text.strip():
            return QualityMetrics()
        
        # Basic stats
        words = self._tokenize_words(text)
        sentences = self._split_sentences(text)
        
        word_count = len(words)
        sentence_count = len(sentences)
        
        if word_count == 0:
            return QualityMetrics()
        
        avg_sentence_length = word_count / max(sentence_count, 1)
        
        # Calculate individual scores
        clarity_score = self._score_clarity(words, sentences)
        coherence_score = self._score_coherence(text, sentences)
        engagement_score = self._score_engagement(text, sentences)
        readability_score = self._score_readability(words, sentences)
        style_score = self._score_style(words, text)
        
        # Calculate Flesch Reading Ease
        syllable_count = sum(self._count_syllables(w) for w in words)
        flesch = self._calculate_flesch(word_count, sentence_count, syllable_count)
        
        # Calculate repetition rate
        repetition_rate = self._calculate_repetition(words)
        
        # Calculate overall score (weighted average)
        overall_score = (
            clarity_score * 0.25 +
            coherence_score * 0.20 +
            engagement_score * 0.15 +
            readability_score * 0.25 +
            style_score * 0.15
        )
        
        # Calculate improvement delta if original provided
        improvement_delta = 0.0
        if original_text:
            original_metrics = self.score(original_text)
            improvement_delta = overall_score - original_metrics.overall_score
        
        return QualityMetrics(
            overall_score=round(overall_score, 3),
            clarity_score=round(clarity_score, 3),
            coherence_score=round(coherence_score, 3),
            engagement_score=round(engagement_score, 3),
            readability_score=round(readability_score, 3),
            style_score=round(style_score, 3),
            word_count=word_count,
            sentence_count=sentence_count,
            avg_sentence_length=round(avg_sentence_length, 1),
            flesch_reading_ease=round(flesch, 1),
            repetition_rate=round(repetition_rate, 3),
            improvement_delta=round(improvement_delta, 3),
        )
    
    def _tokenize_words(self, text: str) -> list[str]:
        """Extract words from text."""
        return re.findall(r'\b[a-zA-Z]+\b', text.lower())
    
    def _split_sentences(self, text: str) -> list[str]:
        """Split text into sentences."""
        # Simple sentence splitting on . ! ?
        sentences = re.split(r'[.!?]+', text)
        return [s.strip() for s in sentences if s.strip()]
    
    def _score_clarity(self, words: list[str], sentences: list[str]) -> float:
        """Score clarity based on sentence structure and word choice."""
        if not words:
            return 0.5
        
        # Penalize weak words
        weak_count = sum(1 for w in words if w in self.WEAK_WORDS)
        weak_ratio = weak_count / len(words)
        weak_penalty = min(weak_ratio * 2, 0.3)
        
        # Penalize overly long sentences
        long_sentences = sum(1 for s in sentences if len(s.split()) > 30)
        long_ratio = long_sentences / max(len(sentences), 1)
        long_penalty = min(long_ratio * 0.4, 0.3)
        
        # Reward varied sentence lengths
        if sentences:
            lengths = [len(s.split()) for s in sentences]
            length_variance = self._calculate_variance(lengths)
            variance_bonus = min(length_variance / 100, 0.15)
        else:
            variance_bonus = 0
        
        score = 0.8 - weak_penalty - long_penalty + variance_bonus
        return max(0.1, min(1.0, score))
    
    def _score_coherence(self, text: str, sentences: list[str]) -> float:
        """Score coherence based on transitions and flow."""
        if not sentences:
            return 0.5
        
        # Count transition words
        transition_count = sum(
            1 for word in self.TRANSITION_WORDS
            if word.lower() in text.lower()
        )
        
        # Ideal ratio: 1 transition per 3-5 sentences
        ideal_transitions = len(sentences) / 4
        transition_score = 1 - abs(transition_count - ideal_transitions) / max(len(sentences), 1)
        
        # Bonus for paragraph structure
        paragraph_count = text.count('\n\n') + 1
        paragraph_bonus = 0.1 if paragraph_count > 1 else 0
        
        score = 0.6 + (transition_score * 0.3) + paragraph_bonus
        return max(0.2, min(1.0, score))
    
    def _score_engagement(self, text: str, sentences: list[str]) -> float:
        """Score engagement based on variety and interest."""
        if not sentences:
            return 0.5
        
        engagement_points = 0
        
        # Check for engagement patterns
        for regex in self._engagement_regexes:
            matches = regex.findall(text)
            engagement_points += min(len(matches), 3) * 0.05
        
        # Penalize monotonous text
        if all(s.endswith('.') or not s for s in sentences[:10]):
            engagement_points -= 0.1
        
        score = 0.5 + engagement_points
        return max(0.2, min(1.0, score))
    
    def _score_readability(self, words: list[str], sentences: list[str]) -> float:
        """Score readability based on sentence and word length."""
        if not words or not sentences:
            return 0.5
        
        # Calculate average word length
        avg_word_length = sum(len(w) for w in words) / len(words)
        
        # Calculate average sentence length
        avg_sentence_length = len(words) / len(sentences)
        
        # Ideal ranges
        # Word length: 4-6 characters
        word_score = 1 - abs(avg_word_length - 5) / 5
        
        # Sentence length: 15-20 words
        sentence_score = 1 - abs(avg_sentence_length - 17.5) / 20
        
        score = (word_score * 0.4) + (sentence_score * 0.6)
        return max(0.2, min(1.0, score))
    
    def _score_style(self, words: list[str], text: str) -> float:
        """Score style based on word variety and sophistication."""
        if not words:
            return 0.5
        
        # Vocabulary richness (type-token ratio)
        unique_words = set(words)
        ttr = len(unique_words) / len(words)
        
        # Penalize if too repetitive
        if ttr < 0.3:
            ttr_score = 0.4
        elif ttr > 0.7:
            ttr_score = 0.9
        else:
            ttr_score = 0.5 + (ttr - 0.3) * 1.0
        
        # Check for varied punctuation
        punctuation_variety = len(set(re.findall(r'[.,;:!?—-]', text)))
        punct_bonus = min(punctuation_variety * 0.03, 0.15)
        
        score = (ttr_score * 0.8) + punct_bonus
        return max(0.2, min(1.0, score))
    
    def _count_syllables(self, word: str) -> int:
        """Count syllables in a word (approximation)."""
        word = word.lower()
        if len(word) <= 3:
            return 1
        
        # Count vowel groups
        vowels = 'aeiouy'
        count = 0
        prev_vowel = False
        
        for char in word:
            is_vowel = char in vowels
            if is_vowel and not prev_vowel:
                count += 1
            prev_vowel = is_vowel
        
        # Adjust for common patterns
        if word.endswith('e'):
            count -= 1
        if word.endswith('le') and len(word) > 2 and word[-3] not in vowels:
            count += 1
        
        return max(1, count)
    
    def _calculate_flesch(
        self,
        word_count: int,
        sentence_count: int,
        syllable_count: int,
    ) -> float:
        """Calculate Flesch Reading Ease score."""
        if sentence_count == 0 or word_count == 0:
            return 50.0
        
        asl = word_count / sentence_count  # Average Sentence Length
        asw = syllable_count / word_count  # Average Syllables per Word
        
        flesch = 206.835 - (1.015 * asl) - (84.6 * asw)
        return max(0, min(100, flesch))
    
    def _calculate_repetition(self, words: list[str]) -> float:
        """Calculate word repetition rate."""
        if len(words) < 10:
            return 0.0
        
        # Count word frequencies
        word_counts = Counter(words)
        
        # Exclude common words
        common_words = {
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at',
            'to', 'for', 'of', 'with', 'by', 'as', 'is', 'was', 'be',
            'are', 'were', 'been', 'have', 'has', 'had', 'do', 'does',
            'did', 'will', 'would', 'could', 'should', 'it', 'this',
            'that', 'these', 'those', 'he', 'she', 'they', 'we', 'i',
        }
        
        # Find repeated non-common words
        repeated = sum(
            count - 1 for word, count in word_counts.items()
            if word not in common_words and count > 2
        )
        
        return repeated / len(words)
    
    def _calculate_variance(self, values: list[float]) -> float:
        """Calculate variance of a list of values."""
        if not values:
            return 0.0
        mean = sum(values) / len(values)
        return sum((x - mean) ** 2 for x in values) / len(values)


# Global scorer instance
quality_scorer = QualityScorer()


def score_text(text: str, original: Optional[str] = None) -> QualityMetrics:
    """Convenience function to score text quality."""
    return quality_scorer.score(text, original)


def compare_quality(original: str, enhanced: str) -> dict:
    """Compare quality between original and enhanced text."""
    original_metrics = quality_scorer.score(original)
    enhanced_metrics = quality_scorer.score(enhanced, original)
    
    return {
        "original": original_metrics.to_dict(),
        "enhanced": enhanced_metrics.to_dict(),
        "improved": enhanced_metrics.overall_score > original_metrics.overall_score,
        "improvement": enhanced_metrics.improvement_delta,
    }
