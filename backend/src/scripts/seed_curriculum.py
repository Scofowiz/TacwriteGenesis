"""
Seed Purdue OWL Curriculum - T186

Script to populate the learning database with Purdue OWL-based writing curriculum.
Run with: python -m src.scripts.seed_curriculum
"""

import asyncio
from datetime import datetime
from typing import List, Dict, Any
from uuid import uuid4

from sqlalchemy.ext.asyncio import AsyncSession
from ..db.config import get_async_session
from ..models.learning_path import LearningPath, LearningModule, LearningLesson, LearningExercise


# Purdue OWL-inspired curriculum structure
CURRICULUM_DATA = {
    "paths": [
        {
            "title": "Writing Fundamentals",
            "slug": "writing-fundamentals",
            "description": "Master the essential building blocks of effective writing, from sentences to paragraphs.",
            "category": "fundamentals",
            "difficulty_level": "beginner",
            "estimated_duration_minutes": 180,
            "icon": "📝",
            "modules": [
                {
                    "title": "Sentence Structure",
                    "slug": "sentence-structure",
                    "description": "Learn to construct clear, effective sentences.",
                    "lessons": [
                        {
                            "title": "Parts of a Sentence",
                            "slug": "parts-of-sentence",
                            "content": """# Parts of a Sentence

Every sentence has two essential parts: a **subject** and a **predicate**.

## The Subject
The subject tells who or what the sentence is about. It can be:
- A noun: *The writer* worked late.
- A pronoun: *She* worked late.
- A noun phrase: *The dedicated writer* worked late.

## The Predicate
The predicate tells what the subject does or is. It always contains a verb:
- *The writer **worked late**.*
- *She **is talented**.*

## Complete vs. Simple
- **Simple subject**: The main noun or pronoun alone (*writer*)
- **Complete subject**: The simple subject plus all its modifiers (*The dedicated writer*)
- **Simple predicate**: The main verb alone (*worked*)
- **Complete predicate**: The verb plus all its modifiers and objects (*worked late into the night*)

## Practice Exercise
Identify the subject and predicate in these sentences:
1. The old manuscript sat on the dusty shelf.
2. Creative writing requires practice and patience.
3. She revised her draft three times.
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 15,
                            "has_exercise": True,
                            "exercise_data": {
                                "type": "identify",
                                "questions": [
                                    {
                                        "sentence": "The old manuscript sat on the dusty shelf.",
                                        "subject": "The old manuscript",
                                        "predicate": "sat on the dusty shelf"
                                    }
                                ]
                            }
                        },
                        {
                            "title": "Sentence Types",
                            "slug": "sentence-types",
                            "content": """# Sentence Types

There are four main types of sentences, each serving a different purpose.

## 1. Declarative Sentences
Make statements or express opinions. End with a period.
- *The novel won several awards.*
- *I believe writing improves with practice.*

## 2. Interrogative Sentences
Ask questions. End with a question mark.
- *Have you finished your draft?*
- *What inspired your story?*

## 3. Imperative Sentences
Give commands or make requests. End with a period or exclamation point.
- *Edit your work carefully.*
- *Show, don't tell!*

## 4. Exclamatory Sentences
Express strong emotion. End with an exclamation point.
- *What an incredible plot twist!*
- *I finally finished my novel!*

## Varying Sentence Types
Good writing uses a mix of sentence types to maintain reader interest and control pacing.
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 10,
                            "has_exercise": True
                        },
                        {
                            "title": "Sentence Patterns",
                            "slug": "sentence-patterns",
                            "content": """# Sentence Patterns

Understanding basic sentence patterns helps you write with more variety and clarity.

## The Five Basic Patterns

### Pattern 1: Subject + Verb (S + V)
- *Birds sing.*
- *Writers write.*

### Pattern 2: Subject + Verb + Object (S + V + O)
- *She wrote a novel.*
- *The editor reviewed the manuscript.*

### Pattern 3: Subject + Verb + Indirect Object + Direct Object (S + V + IO + DO)
- *She gave her editor the draft.*
- *The teacher showed students examples.*

### Pattern 4: Subject + Linking Verb + Complement (S + LV + C)
- *The story is compelling.*
- *Her prose sounds lyrical.*

### Pattern 5: Subject + Verb + Object + Object Complement (S + V + O + OC)
- *The award made her famous.*
- *Critics called the book revolutionary.*

## Why Patterns Matter
- Knowing patterns helps diagnose weak sentences
- Varying patterns creates rhythm
- Some patterns work better for different effects
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 15,
                            "has_exercise": True
                        }
                    ]
                },
                {
                    "title": "Paragraph Development",
                    "slug": "paragraph-development",
                    "description": "Build strong paragraphs with clear focus and structure.",
                    "lessons": [
                        {
                            "title": "Topic Sentences",
                            "slug": "topic-sentences",
                            "content": """# Topic Sentences

A topic sentence expresses the main idea of a paragraph and sets up what follows.

## Characteristics of Good Topic Sentences

1. **States the main idea clearly**
   - Tells readers what the paragraph is about
   - Makes a point, not just announces a topic

2. **Is specific enough to be developed**
   - Too broad: *Writing is important.*
   - Better: *Daily writing practice builds confidence and skill.*

3. **Creates expectations**
   - Readers anticipate what evidence or examples will follow

## Placement Options

- **Beginning (most common)**: Immediately tells readers the point
- **End**: Builds toward the main idea (useful for persuasion)
- **Implied**: Advanced technique where the main idea is understood but unstated

## Examples

**Weak**: *There are many types of conflict in stories.*
**Strong**: *Internal conflict—a character's struggle with themselves—often proves more compelling than external battles.*

The strong version is specific, debatable, and sets up clear expectations for what follows.
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 12,
                            "has_exercise": True
                        },
                        {
                            "title": "Supporting Details",
                            "slug": "supporting-details",
                            "content": """# Supporting Details

Every paragraph needs evidence and examples to develop its main idea.

## Types of Support

### Examples
Specific instances that illustrate your point:
- *For instance, Hemingway's iceberg theory...*

### Facts and Statistics
Verifiable information:
- *Studies show readers retain 65% more from stories than from facts alone.*

### Explanations
Clarify how or why something works:
- *This technique works because it activates the reader's imagination.*

### Anecdotes
Brief stories that illustrate a point:
- *When Stephen King first submitted Carrie, he...*

### Expert Quotes
Authority figures supporting your claim:
- *As writing instructor Natalie Goldberg notes...*

## The MEAL Plan

A helpful framework for paragraph development:

- **M**ain idea (topic sentence)
- **E**vidence (supporting details)
- **A**nalysis (explain the significance)
- **L**ink (transition to next idea)
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 15,
                            "has_exercise": True
                        }
                    ]
                }
            ]
        },
        {
            "title": "Grammar & Mechanics",
            "slug": "grammar-mechanics",
            "description": "Master the rules of English grammar and mechanics for polished prose.",
            "category": "grammar",
            "difficulty_level": "beginner",
            "estimated_duration_minutes": 240,
            "icon": "📚",
            "modules": [
                {
                    "title": "Punctuation",
                    "slug": "punctuation",
                    "description": "Use punctuation marks correctly and effectively.",
                    "lessons": [
                        {
                            "title": "Commas",
                            "slug": "commas",
                            "content": """# Commas

Commas are the most frequently used—and misused—punctuation mark. Master these rules.

## Essential Comma Rules

### 1. In a Series
Use commas to separate three or more items:
- *She wrote novels, short stories, and poetry.*

(The Oxford comma before "and" is recommended for clarity.)

### 2. Before Coordinating Conjunctions
Use a comma before FANBOYS (for, and, nor, but, or, yet, so) joining independent clauses:
- *The draft was rough, but the ideas were solid.*

### 3. After Introductory Elements
- *After revising for hours, she finally finished.*
- *However, the ending still needed work.*

### 4. Around Non-essential Information
- *The manuscript, which took three years to complete, was finally published.*
- *Her editor, Sarah, suggested major cuts.*

### 5. In Direct Address
- *Tell me, Maria, what happens next?*

## Common Errors

❌ **Comma splice**: *The story was finished, she sent it to publishers.*
✅ **Fix**: *The story was finished, so she sent it to publishers.*

❌ **Missing comma**: *After eating the writer returned to work.*
✅ **Fix**: *After eating, the writer returned to work.*
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 20,
                            "has_exercise": True
                        },
                        {
                            "title": "Semicolons and Colons",
                            "slug": "semicolons-colons",
                            "content": """# Semicolons and Colons

These punctuation marks add variety and precision to your writing.

## Semicolons (;)

### 1. Join Related Independent Clauses
Use instead of a period to show close connection:
- *The first draft was messy; that's perfectly normal.*

### 2. Before Conjunctive Adverbs
When connecting clauses with however, therefore, moreover, etc.:
- *She loved the plot; however, the pacing needed work.*

### 3. In Complex Series
When list items contain commas:
- *She visited Paris, France; London, England; and Rome, Italy.*

## Colons (:)

### 1. Introduce a List
After a complete sentence:
- *The story had three themes: love, loss, and redemption.*

### 2. Introduce an Explanation
The second part clarifies the first:
- *She knew one thing for certain: the draft needed cutting.*

### 3. Introduce a Quotation
- *The editor's note was brief: "Brilliant but too long."*

## Quick Rule
- Semicolon = two equal, related ideas
- Colon = first part introduces the second
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 15,
                            "has_exercise": True
                        }
                    ]
                },
                {
                    "title": "Common Errors",
                    "slug": "common-errors",
                    "description": "Avoid the most frequent grammar mistakes.",
                    "lessons": [
                        {
                            "title": "Subject-Verb Agreement",
                            "slug": "subject-verb-agreement",
                            "content": """# Subject-Verb Agreement

Subjects and verbs must agree in number. This seems simple but has tricky cases.

## Basic Rule
- Singular subject = singular verb: *The writer works.*
- Plural subject = plural verb: *The writers work.*

## Tricky Situations

### 1. Words Between Subject and Verb
The verb agrees with the subject, not nearby nouns:
- *The collection of stories **is** impressive.* (collection is singular)
- *The stories in the collection **are** diverse.* (stories is plural)

### 2. Compound Subjects
- Joined by "and" = plural: *The plot and characters **are** compelling.*
- Joined by "or/nor" = match the closer subject: *Neither the plot nor the characters **are** original.*

### 3. Indefinite Pronouns
- Always singular: each, either, neither, one, everyone, everybody, no one, nobody, anyone, anybody, someone, somebody
  - *Everyone in the workshop **writes** daily.*
- Always plural: both, few, many, several
  - *Few **understand** the revision process.*
- Depends on context: all, any, more, most, none, some
  - *Some of the manuscript **is** missing.* (manuscript = singular)
  - *Some of the pages **are** missing.* (pages = plural)

### 4. Collective Nouns
Usually singular when acting as a unit:
- *The team **meets** weekly.*
Plural when acting as individuals:
- *The team **are** arguing among themselves.*
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 18,
                            "has_exercise": True
                        }
                    ]
                }
            ]
        },
        {
            "title": "Style & Voice",
            "slug": "style-voice",
            "description": "Develop your unique writing voice and refine your style.",
            "category": "style",
            "difficulty_level": "intermediate",
            "estimated_duration_minutes": 200,
            "icon": "✨",
            "modules": [
                {
                    "title": "Finding Your Voice",
                    "slug": "finding-voice",
                    "description": "Discover and develop your authentic writing voice.",
                    "lessons": [
                        {
                            "title": "What Is Voice?",
                            "slug": "what-is-voice",
                            "content": """# What Is Voice?

Voice is the distinctive personality that emerges in your writing—it's what makes your work recognizably *yours*.

## Elements of Voice

### 1. Word Choice (Diction)
The words you naturally gravitate toward:
- Formal vs. informal
- Simple vs. complex
- Concrete vs. abstract

### 2. Sentence Structure
Your natural rhythms:
- Short, punchy sentences vs. flowing, complex ones
- Varied patterns vs. consistent style

### 3. Perspective and Attitude
How you see the world:
- Optimistic vs. skeptical
- Serious vs. playful
- Distant vs. intimate

### 4. Recurring Themes
What you're drawn to explore:
- Relationships, identity, justice, memory...

## Voice vs. Style

**Voice** is *who you are* as a writer—relatively constant across projects.

**Style** is *how you write* in a particular piece—can change based on audience and purpose.

## Developing Voice

1. **Read widely** to understand the range of possibilities
2. **Write regularly** to discover your natural tendencies  
3. **Experiment** with different approaches
4. **Study writers you admire**—what draws you to them?
5. **Trust your instincts** rather than imitating others
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 15,
                            "has_exercise": True
                        },
                        {
                            "title": "Show, Don't Tell",
                            "slug": "show-dont-tell",
                            "content": """# Show, Don't Tell

This fundamental principle separates good writing from great writing.

## The Concept

**Telling** states facts: *She was angry.*
**Showing** lets readers experience it: *Her fingers whitened around the pen. She set it down before she snapped it in half.*

## Why Showing Works

1. **Engages the senses** — readers experience the scene
2. **Respects readers' intelligence** — they draw conclusions
3. **Creates emotional resonance** — feelings are felt, not labeled
4. **Makes writing memorable** — specific details stick

## When to Show

- Emotional moments
- Character-defining actions
- Important scenes
- Conflict and tension

## When Telling Is Fine

- Transitions between scenes
- Conveying basic information quickly
- Summary passages
- When detail would slow pacing

## The Revision Test

Find instances of these words: *was, felt, seemed, looked, appeared, thought*

Ask: Can I replace this with action, dialogue, or sensory detail?

**Telling**: *He felt nervous about the meeting.*
**Showing**: *He checked his phone for the third time in as many minutes, then straightened his tie again.*
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 18,
                            "has_exercise": True
                        }
                    ]
                },
                {
                    "title": "Concision",
                    "slug": "concision",
                    "description": "Write with precision by eliminating unnecessary words.",
                    "lessons": [
                        {
                            "title": "Eliminating Wordiness",
                            "slug": "eliminating-wordiness",
                            "content": """# Eliminating Wordiness

Strong writing says more with less. Learn to cut the fat while keeping the flavor.

## Common Wordiness Patterns

### 1. Redundant Pairs
- ❌ *each and every* → ✅ *each* or *every*
- ❌ *first and foremost* → ✅ *first*
- ❌ *true and accurate* → ✅ *accurate*

### 2. Empty Phrases
- ❌ *due to the fact that* → ✅ *because*
- ❌ *in order to* → ✅ *to*
- ❌ *at this point in time* → ✅ *now*
- ❌ *in the event that* → ✅ *if*

### 3. Weak Verb Constructions
- ❌ *make a decision* → ✅ *decide*
- ❌ *give consideration to* → ✅ *consider*
- ❌ *conduct an investigation* → ✅ *investigate*

### 4. Unnecessary Qualifiers
- ❌ *very unique* → ✅ *unique*
- ❌ *completely finished* → ✅ *finished*
- ❌ *past history* → ✅ *history*

### 5. Passive Voice (when active is better)
- ❌ *The book was written by her* → ✅ *She wrote the book*

## The 10% Rule

In revision, aim to cut at least 10% of your word count. You'll almost always find words that don't earn their place.

## Before and After

❌ *It is important to note that many writers who are beginning their careers often struggle with the concept of showing rather than telling in their writing.*

✅ *Beginning writers often struggle with showing rather than telling.*

(From 28 words to 10—a 64% reduction with no loss of meaning)
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 20,
                            "has_exercise": True
                        }
                    ]
                }
            ]
        },
        {
            "title": "Story Structure",
            "slug": "story-structure",
            "description": "Master the architecture of compelling narratives.",
            "category": "structure",
            "difficulty_level": "intermediate",
            "estimated_duration_minutes": 180,
            "icon": "🏗️",
            "modules": [
                {
                    "title": "Narrative Arc",
                    "slug": "narrative-arc",
                    "description": "Understand the fundamental shape of stories.",
                    "lessons": [
                        {
                            "title": "Three-Act Structure",
                            "slug": "three-act-structure",
                            "content": """# Three-Act Structure

The three-act structure is the backbone of Western storytelling, from ancient drama to modern fiction.

## Act One: Setup (25% of story)

### Purpose
- Introduce the protagonist and their world
- Establish the status quo
- Present the inciting incident

### Key Moments
1. **Opening Image**: Sets tone and world
2. **Setup**: Everyday life before change
3. **Inciting Incident**: Event that disrupts normalcy
4. **First Plot Point**: Protagonist commits to the journey

## Act Two: Confrontation (50% of story)

### Purpose
- Protagonist pursues goal
- Obstacles increase
- Stakes escalate

### Key Moments
1. **Rising Action**: Series of conflicts
2. **Midpoint**: Major shift or revelation
3. **Complications**: Things get worse
4. **Second Plot Point**: Crisis that leads to climax

## Act Three: Resolution (25% of story)

### Purpose
- Climax of conflict
- Resolution of story threads
- New status quo

### Key Moments
1. **Climax**: Highest tension, final confrontation
2. **Falling Action**: Immediate aftermath
3. **Resolution**: New equilibrium established
4. **Closing Image**: Echoes or contrasts opening

## Why It Works

This structure mirrors human experience:
- We encounter problems (Act 1)
- We struggle with them (Act 2)
- We resolve them, changed (Act 3)
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 20,
                            "has_exercise": True
                        },
                        {
                            "title": "Scene Structure",
                            "slug": "scene-structure",
                            "content": """# Scene Structure

Every scene is a mini-story with its own arc and purpose.

## Scene Essentials

### 1. Goal
What does the POV character want in this scene?
- External goal: Get information, escape danger
- Internal goal: Prove worth, find connection

### 2. Conflict
What stands in the way?
- Opposition from other characters
- Environmental obstacles
- Internal resistance

### 3. Outcome
What happens at the end?
- **Yes, but...**: Goal achieved, new problem arises
- **No, and...**: Goal fails, situation worsens
- Pure success or failure is less interesting

## Scene vs. Sequel

**Scene**: Action-focused
- Goal → Conflict → Disaster

**Sequel**: Reaction-focused  
- Reaction → Dilemma → Decision

Alternating these creates rhythm and pacing.

## Scene Checklist

Before writing, answer:
- [ ] Who is the POV character?
- [ ] What do they want?
- [ ] What's at stake?
- [ ] What obstacle do they face?
- [ ] How does the scene end? (Yes, but/No, and)
- [ ] How does this move the overall plot forward?
- [ ] What changes by the end?

## Scene Cutting

A scene should be cut if it doesn't:
- Advance the plot
- Reveal character
- Increase tension
- Provide essential information
""",
                            "content_source": "purdue-owl",
                            "estimated_duration_minutes": 18,
                            "has_exercise": True
                        }
                    ]
                }
            ]
        }
    ]
}


async def seed_curriculum(session: AsyncSession) -> Dict[str, int]:
    """Seed the database with Purdue OWL curriculum."""
    
    stats = {
        "paths": 0,
        "modules": 0,
        "lessons": 0,
        "exercises": 0
    }
    
    for path_data in CURRICULUM_DATA["paths"]:
        # Create learning path
        modules_data = path_data.pop("modules", [])
        path = LearningPath(**path_data)
        session.add(path)
        await session.flush()
        stats["paths"] += 1
        
        for module_order, module_data in enumerate(modules_data):
            # Create module
            lessons_data = module_data.pop("lessons", [])
            module = LearningModule(
                path_id=path.id,
                sort_order=module_order,
                **module_data
            )
            session.add(module)
            await session.flush()
            stats["modules"] += 1
            
            for lesson_order, lesson_data in enumerate(lessons_data):
                # Create lesson
                exercise_data = lesson_data.pop("exercise_data", None)
                lesson = LearningLesson(
                    module_id=module.id,
                    sort_order=lesson_order,
                    **lesson_data
                )
                session.add(lesson)
                await session.flush()
                stats["lessons"] += 1
                
                # Create exercise if exists
                if exercise_data and lesson.has_exercise:
                    exercise = LearningExercise(
                        lesson_id=lesson.id,
                        exercise_type=exercise_data.get("type", "practice"),
                        title=f"Practice: {lesson.title}",
                        instructions="Complete the following exercise to reinforce your learning.",
                        content=exercise_data,
                        sort_order=0
                    )
                    session.add(exercise)
                    stats["exercises"] += 1
    
    await session.commit()
    return stats


async def main():
    """Run the seeding script."""
    async for session in get_async_session():
        print("🌱 Seeding Purdue OWL curriculum...")
        stats = await seed_curriculum(session)
        print(f"✅ Created {stats['paths']} paths, {stats['modules']} modules, "
              f"{stats['lessons']} lessons, {stats['exercises']} exercises")


if __name__ == "__main__":
    asyncio.run(main())
