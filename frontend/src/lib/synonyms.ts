/**
 * Synonym suggestions for word variety.
 */

// Basic synonym dictionary (would be expanded or use an API in production)
const SYNONYMS: Record<string, string[]> = {
  // Common verbs
  'said': ['stated', 'replied', 'answered', 'declared', 'mentioned', 'noted', 'remarked', 'responded', 'explained', 'added'],
  'went': ['traveled', 'moved', 'proceeded', 'journeyed', 'headed', 'walked', 'drove', 'rushed', 'hurried'],
  'got': ['obtained', 'received', 'acquired', 'gained', 'earned', 'secured', 'achieved'],
  'made': ['created', 'produced', 'built', 'constructed', 'formed', 'generated', 'crafted', 'developed'],
  'looked': ['gazed', 'stared', 'glanced', 'peered', 'observed', 'watched', 'examined', 'studied'],
  'asked': ['inquired', 'questioned', 'queried', 'requested', 'demanded', 'wondered'],
  'walked': ['strolled', 'wandered', 'ambled', 'sauntered', 'marched', 'strode', 'paced', 'trudged'],
  'ran': ['sprinted', 'dashed', 'rushed', 'hurried', 'raced', 'bolted', 'jogged'],
  'thought': ['believed', 'considered', 'pondered', 'reflected', 'contemplated', 'mused', 'reasoned'],
  'saw': ['noticed', 'observed', 'spotted', 'witnessed', 'perceived', 'viewed', 'beheld'],
  
  // Common adjectives
  'good': ['excellent', 'great', 'wonderful', 'superb', 'fantastic', 'outstanding', 'remarkable', 'exceptional'],
  'bad': ['terrible', 'awful', 'poor', 'dreadful', 'unpleasant', 'unfavorable', 'disappointing'],
  'big': ['large', 'huge', 'enormous', 'massive', 'substantial', 'vast', 'immense', 'gigantic'],
  'small': ['tiny', 'little', 'miniature', 'compact', 'minute', 'petite', 'modest'],
  'beautiful': ['lovely', 'gorgeous', 'stunning', 'attractive', 'elegant', 'exquisite', 'striking'],
  'nice': ['pleasant', 'delightful', 'agreeable', 'enjoyable', 'lovely', 'wonderful', 'charming'],
  'happy': ['joyful', 'delighted', 'pleased', 'content', 'cheerful', 'elated', 'thrilled', 'ecstatic'],
  'sad': ['unhappy', 'sorrowful', 'melancholy', 'dejected', 'downcast', 'gloomy', 'dismal'],
  'important': ['significant', 'crucial', 'essential', 'vital', 'critical', 'key', 'fundamental'],
  'interesting': ['fascinating', 'intriguing', 'compelling', 'engaging', 'captivating', 'absorbing'],
  
  // Common adverbs
  'very': ['extremely', 'highly', 'incredibly', 'remarkably', 'exceptionally', 'particularly'],
  'really': ['truly', 'genuinely', 'certainly', 'definitely', 'absolutely', 'undoubtedly'],
  'quickly': ['rapidly', 'swiftly', 'speedily', 'promptly', 'hastily', 'briskly'],
  'slowly': ['gradually', 'leisurely', 'unhurriedly', 'steadily', 'gently'],
  
  // Common nouns
  'thing': ['object', 'item', 'element', 'aspect', 'matter', 'entity', 'phenomenon'],
  'problem': ['issue', 'challenge', 'difficulty', 'obstacle', 'complication', 'dilemma'],
  'way': ['method', 'approach', 'manner', 'technique', 'strategy', 'means', 'mode'],
  'place': ['location', 'spot', 'site', 'area', 'position', 'setting', 'venue'],
  'person': ['individual', 'human', 'character', 'figure', 'soul', 'being'],
  'people': ['individuals', 'humans', 'folks', 'persons', 'citizens', 'inhabitants'],
  'time': ['moment', 'period', 'occasion', 'instance', 'phase', 'duration'],
  'work': ['effort', 'labor', 'task', 'endeavor', 'project', 'undertaking'],
  
  // Writing-specific
  'show': ['demonstrate', 'illustrate', 'reveal', 'display', 'exhibit', 'indicate', 'portray'],
  'tell': ['inform', 'explain', 'describe', 'narrate', 'communicate', 'convey', 'express'],
  'use': ['utilize', 'employ', 'apply', 'implement', 'leverage', 'harness'],
  'help': ['assist', 'support', 'aid', 'facilitate', 'enable', 'contribute'],
  'start': ['begin', 'commence', 'initiate', 'launch', 'embark', 'undertake'],
  'end': ['finish', 'conclude', 'complete', 'terminate', 'close', 'wrap up'],
  'change': ['alter', 'modify', 'transform', 'adjust', 'revise', 'shift', 'evolve'],
  'feel': ['sense', 'experience', 'perceive', 'notice', 'detect'],
};

export interface SynonymSuggestion {
  word: string;
  synonyms: string[];
  context?: string;
}

/**
 * Get synonyms for a word.
 */
export function getSynonyms(word: string): string[] {
  const normalized = word.toLowerCase().trim();
  return SYNONYMS[normalized] || [];
}

/**
 * Get synonym suggestions for overused words.
 */
export function getSynonymSuggestions(
  overusedWords: Array<{ word: string; count: number }>
): SynonymSuggestion[] {
  return overusedWords
    .map(({ word }) => {
      const synonyms = getSynonyms(word);
      if (synonyms.length === 0) return null;
      
      return {
        word,
        synonyms: synonyms.slice(0, 5), // Top 5 synonyms
      };
    })
    .filter((s): s is SynonymSuggestion => s !== null);
}

/**
 * Check if a word has available synonyms.
 */
export function hasSynonyms(word: string): boolean {
  return getSynonyms(word).length > 0;
}

/**
 * Get random synonym (for auto-suggestion).
 */
export function getRandomSynonym(word: string): string | null {
  const synonyms = getSynonyms(word);
  if (synonyms.length === 0) return null;
  
  const randomIndex = Math.floor(Math.random() * synonyms.length);
  return synonyms[randomIndex];
}

/**
 * Replace a word with a synonym in text.
 */
export function replaceWithSynonym(
  text: string,
  word: string,
  synonym: string,
  occurrence = 1 // Which occurrence to replace (1-based)
): string {
  const regex = new RegExp(`\\b${word}\\b`, 'gi');
  let count = 0;
  
  return text.replace(regex, (match) => {
    count++;
    if (count === occurrence) {
      // Preserve original case
      if (match[0] === match[0].toUpperCase()) {
        return synonym.charAt(0).toUpperCase() + synonym.slice(1);
      }
      return synonym;
    }
    return match;
  });
}

/**
 * Get all words in text that have synonyms available.
 */
export function getWordsWithSynonyms(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
  
  const uniqueWords = [...new Set(words)];
  return uniqueWords.filter((word) => hasSynonyms(word));
}
