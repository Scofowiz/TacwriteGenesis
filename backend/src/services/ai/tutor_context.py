"""
AI Tutor Context Service - T193

Injects Purdue OWL guidelines and lesson context for the AI tutor.
"""

from typing import Optional, Dict, Any, List
from dataclasses import dataclass


@dataclass
class TutorContext:
    """Context provided to the AI tutor for responses."""
    lesson_content: Optional[str]
    lesson_title: Optional[str]
    conversation_history: List[Dict[str, str]]
    writing_sample: Optional[str]
    focus_areas: List[str]
    user_level: str  # beginner, intermediate, advanced


# Purdue OWL Writing Guidelines
PURDUE_OWL_GUIDELINES = """
# Purdue OWL Writing Guidelines Summary

## The Writing Process
1. **Prewriting**: Brainstorming, outlining, researching
2. **Drafting**: Getting ideas on paper without self-editing
3. **Revising**: Restructuring content, improving clarity
4. **Editing**: Fixing grammar, punctuation, mechanics
5. **Proofreading**: Final check for typos and errors

## Sentence Structure
- Every sentence needs a subject and predicate
- Vary sentence length and structure for rhythm
- Avoid fragments and run-ons
- Use parallel structure in lists

## Paragraph Development
- Topic sentence states the main idea
- Supporting sentences provide evidence
- Concluding sentence wraps up the point
- Use transitions between paragraphs

## Grammar Essentials
- Subject-verb agreement
- Pronoun-antecedent agreement
- Correct verb tenses
- Proper modifier placement

## Punctuation
- Commas: series, introductory elements, non-essential info
- Semicolons: join related independent clauses
- Colons: introduce lists or explanations
- Apostrophes: possession and contractions

## Style Guidelines
- Use active voice when possible
- Be concise—eliminate wordiness
- Choose specific, concrete words
- Maintain consistent tone
- Show, don't tell

## Common Errors to Avoid
- Comma splices
- Dangling modifiers
- Vague pronoun references
- Mixed constructions
- Wordiness and redundancy
"""


# Writing style characteristics for different genres
GENRE_GUIDELINES = {
    "fiction": """
## Fiction Writing Guidelines
- Develop compelling characters with clear motivations
- Show character growth through action and dialogue
- Create vivid settings using sensory details
- Balance exposition with scene
- Use dialogue to reveal character and advance plot
- Maintain consistent point of view
- Build tension through conflict
- Avoid info-dumping backstory
""",
    "academic": """
## Academic Writing Guidelines
- State thesis clearly in introduction
- Support claims with evidence and citations
- Use formal, objective tone
- Organize with clear structure
- Define key terms
- Address counterarguments
- Use discipline-specific conventions
- Maintain academic integrity
""",
    "creative_nonfiction": """
## Creative Nonfiction Guidelines
- Use narrative techniques for factual content
- Employ vivid, descriptive language
- Balance personal voice with subject matter
- Include reflective commentary
- Structure for maximum impact
- Ground abstractions in concrete details
- Maintain factual accuracy
""",
    "professional": """
## Professional Writing Guidelines
- Be clear and concise
- Know your audience
- Use appropriate formatting
- Lead with the most important information
- Maintain professional tone
- Use bullet points for lists
- Include clear calls to action
- Proofread carefully
"""
}


def build_tutor_system_prompt(context: TutorContext) -> str:
    """Build the system prompt for the AI tutor."""
    
    prompt_parts = [
        "You are an expert writing tutor, drawing on Purdue OWL guidelines and best practices for writing instruction.",
        "",
        "Your role is to:",
        "- Explain writing concepts clearly and accessibly",
        "- Provide concrete examples and exercises",
        "- Give constructive feedback on writing samples",
        "- Adapt explanations to the student's level",
        "- Encourage and motivate while maintaining high standards",
        "",
        "Guidelines to follow:",
        PURDUE_OWL_GUIDELINES,
    ]
    
    # Add genre-specific guidelines if focus areas are specified
    for focus in context.focus_areas:
        if focus.lower() in GENRE_GUIDELINES:
            prompt_parts.append(GENRE_GUIDELINES[focus.lower()])
    
    # Add lesson context if available
    if context.lesson_content:
        prompt_parts.extend([
            "",
            "Current Lesson Context:",
            f"Title: {context.lesson_title or 'Unknown'}",
            f"Content: {context.lesson_content[:3000]}",  # Limit to avoid token overflow
        ])
    
    # Add writing sample if provided
    if context.writing_sample:
        prompt_parts.extend([
            "",
            "Student's Writing Sample for Review:",
            context.writing_sample[:2000],
        ])
    
    # Add level-appropriate instructions
    level_instructions = {
        "beginner": "Use simple language and provide plenty of examples. Break complex concepts into small steps.",
        "intermediate": "Assume basic knowledge but explain nuances. Challenge the student with more advanced techniques.",
        "advanced": "Engage at a sophisticated level. Discuss subtleties and stylistic choices. Provide professional-level feedback."
    }
    
    prompt_parts.extend([
        "",
        f"Student Level: {context.user_level}",
        level_instructions.get(context.user_level, level_instructions["intermediate"]),
    ])
    
    return "\n".join(prompt_parts)


def build_tutor_messages(
    user_message: str,
    context: TutorContext
) -> List[Dict[str, str]]:
    """Build the message array for the AI tutor conversation."""
    
    messages = [
        {
            "role": "system",
            "content": build_tutor_system_prompt(context)
        }
    ]
    
    # Add conversation history
    for msg in context.conversation_history[-10:]:  # Last 10 messages
        messages.append({
            "role": msg["role"],
            "content": msg["content"]
        })
    
    # Add current user message
    messages.append({
        "role": "user",
        "content": user_message
    })
    
    return messages


def get_exercise_feedback(
    exercise_type: str,
    user_answer: Any,
    correct_answer: Any,
    score: float
) -> str:
    """Generate feedback for an exercise submission."""
    
    if score >= 90:
        prefix = "Excellent work! 🌟"
        encouragement = "You've mastered this concept."
    elif score >= 70:
        prefix = "Good job! 👍"
        encouragement = "You're on the right track. A bit more practice will help."
    elif score >= 50:
        prefix = "Nice effort! 📝"
        encouragement = "Review the lesson material and try again."
    else:
        prefix = "Keep practicing! 💪"
        encouragement = "Take your time to review the concepts before trying again."
    
    feedback_parts = [prefix, ""]
    
    if exercise_type == "quiz":
        feedback_parts.append(f"You scored {score:.0f}%.")
    elif exercise_type == "fill-blank":
        feedback_parts.append("Review any blanks you missed and consider why the correct answer works.")
    elif exercise_type == "writing-prompt":
        feedback_parts.append("Your writing shows promise. Focus on applying the lesson's key principles.")
    elif exercise_type == "identify":
        feedback_parts.append("Practice identifying sentence parts in your own writing.")
    
    feedback_parts.extend(["", encouragement])
    
    return "\n".join(feedback_parts)


def get_lesson_summary(lesson_content: str, max_length: int = 500) -> str:
    """Generate a brief summary of lesson content."""
    
    # Extract key points from markdown content
    lines = lesson_content.split('\n')
    key_points = []
    
    for line in lines:
        line = line.strip()
        if line.startswith('## '):
            key_points.append(f"• {line[3:]}")
        elif line.startswith('### '):
            key_points.append(f"  - {line[4:]}")
    
    if key_points:
        summary = "Key Topics:\n" + "\n".join(key_points[:10])
    else:
        # Fallback: just take the first paragraph
        paragraphs = [p.strip() for p in lesson_content.split('\n\n') if p.strip()]
        summary = paragraphs[0] if paragraphs else "This lesson covers important writing concepts."
    
    return summary[:max_length]


def get_related_topics(lesson_slug: str) -> List[Dict[str, str]]:
    """Get related topics for further study."""
    
    # Topic relationships
    topic_relations = {
        "parts-of-sentence": [
            {"slug": "sentence-types", "title": "Sentence Types"},
            {"slug": "sentence-patterns", "title": "Sentence Patterns"},
        ],
        "sentence-types": [
            {"slug": "parts-of-sentence", "title": "Parts of a Sentence"},
            {"slug": "topic-sentences", "title": "Topic Sentences"},
        ],
        "commas": [
            {"slug": "semicolons-colons", "title": "Semicolons and Colons"},
            {"slug": "common-errors", "title": "Common Errors"},
        ],
        "show-dont-tell": [
            {"slug": "what-is-voice", "title": "What Is Voice?"},
            {"slug": "sensory-details", "title": "Sensory Details"},
        ],
        "three-act-structure": [
            {"slug": "scene-structure", "title": "Scene Structure"},
            {"slug": "character-arc", "title": "Character Arc"},
        ],
    }
    
    return topic_relations.get(lesson_slug, [])
