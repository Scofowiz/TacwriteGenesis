/**
 * Word repetition detection and analysis.
 */

export interface RepetitionInfo {
  word: string;
  count: number;
  positions: number[]; // character positions in text
  isOverused: boolean;
}

export interface RepetitionAnalysis {
  overusedWords: RepetitionInfo[];
  totalRepetitions: number;
  repetitionScore: number; // 0-100, lower is better
  suggestions: string[];
}

// Common words to ignore (articles, prepositions, conjunctions, etc.)
const STOP_WORDS = new Set([
  // Articles
  'a', 'an', 'the',
  // Pronouns
  'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves',
  'you', 'your', 'yours', 'yourself', 'yourselves',
  'he', 'him', 'his', 'himself', 'she', 'her', 'hers', 'herself',
  'it', 'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves',
  'what', 'which', 'who', 'whom', 'this', 'that', 'these', 'those',
  // Prepositions
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'up', 'about',
  'into', 'over', 'after', 'beneath', 'under', 'above', 'between', 'through',
  // Conjunctions
  'and', 'but', 'or', 'nor', 'so', 'yet', 'because', 'although', 'while',
  'if', 'when', 'where', 'after', 'before', 'until', 'unless', 'since',
  // Be verbs
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  // Common verbs
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should',
  'may', 'might', 'must', 'shall', 'can', 'need', 'dare', 'ought', 'used',
  // Others
  'not', 'no', 'yes', 'just', 'only', 'also', 'very', 'too', 'as', 'than',
  'then', 'now', 'here', 'there', 'some', 'any', 'all', 'both', 'each', 'few',
  'more', 'most', 'other', 'such', 'own', 'same', 'so', 'even',
]);

// Minimum word length to consider for repetition
const MIN_WORD_LENGTH = 4;

// Minimum occurrences to consider "overused"
const MIN_OCCURRENCES = 3;

// Maximum repetition density (occurrences per 100 words)
const MAX_DENSITY = 2;

/**
 * Analyze text for word repetitions.
 */
export function analyzeRepetitions(text: string): RepetitionAnalysis {
  if (!text.trim()) {
    return {
      overusedWords: [],
      totalRepetitions: 0,
      repetitionScore: 100,
      suggestions: [],
    };
  }
  
  // Tokenize and normalize
  const words = text
    .toLowerCase()
    .replace(/[^a-z\s'-]/g, '')
    .split(/\s+/)
    .filter((w) => w.length >= MIN_WORD_LENGTH);
  
  const totalWords = words.length;
  if (totalWords === 0) {
    return {
      overusedWords: [],
      totalRepetitions: 0,
      repetitionScore: 100,
      suggestions: [],
    };
  }
  
  // Count word occurrences
  const wordCounts = new Map<string, { count: number; positions: number[] }>();
  let currentPos = 0;
  
  for (const word of words) {
    // Skip stop words
    if (STOP_WORDS.has(word)) {
      currentPos += word.length + 1;
      continue;
    }
    
    const existing = wordCounts.get(word);
    if (existing) {
      existing.count++;
      existing.positions.push(currentPos);
    } else {
      wordCounts.set(word, { count: 1, positions: [currentPos] });
    }
    currentPos += word.length + 1;
  }
  
  // Find overused words
  const overusedWords: RepetitionInfo[] = [];
  let totalRepetitions = 0;
  
  for (const [word, { count, positions }] of wordCounts) {
    const density = (count / totalWords) * 100;
    const isOverused = count >= MIN_OCCURRENCES && density > MAX_DENSITY;
    
    if (isOverused) {
      overusedWords.push({
        word,
        count,
        positions,
        isOverused: true,
      });
      totalRepetitions += count - 1; // First occurrence is fine
    }
  }
  
  // Sort by count (most repeated first)
  overusedWords.sort((a, b) => b.count - a.count);
  
  // Calculate repetition score (0-100, lower is better)
  const maxReasonableRepetitions = totalWords * 0.1; // 10% repetition is bad
  const repetitionScore = Math.max(
    0,
    100 - Math.round((totalRepetitions / maxReasonableRepetitions) * 100)
  );
  
  // Generate suggestions
  const suggestions: string[] = [];
  if (overusedWords.length > 0) {
    const topWord = overusedWords[0];
    suggestions.push(
      `Consider varying "${topWord.word}" (used ${topWord.count} times)`
    );
  }
  if (overusedWords.length > 3) {
    suggestions.push('Try using a thesaurus to find alternative words');
  }
  if (repetitionScore < 50) {
    suggestions.push('Your text has significant word repetition - consider revising');
  }
  
  return {
    overusedWords: overusedWords.slice(0, 10), // Top 10 only
    totalRepetitions,
    repetitionScore,
    suggestions,
  };
}

/**
 * Find repeated words within close proximity.
 */
export function findProximityRepetitions(
  text: string,
  windowSize = 50 // words
): RepetitionInfo[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z\s'-]/g, '')
    .split(/\s+/)
    .filter((w) => w.length >= MIN_WORD_LENGTH && !STOP_WORDS.has(w));
  
  const proximityRepetitions: RepetitionInfo[] = [];
  const seen = new Map<string, number[]>();
  
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const positions = seen.get(word) || [];
    
    // Check if word appeared recently
    const recentPositions = positions.filter((pos) => i - pos <= windowSize);
    
    if (recentPositions.length > 0) {
      // Found a proximity repetition
      const existing = proximityRepetitions.find((r) => r.word === word);
      if (existing) {
        existing.count++;
        existing.positions.push(i);
      } else {
        proximityRepetitions.push({
          word,
          count: 2,
          positions: [...recentPositions, i],
          isOverused: true,
        });
      }
    }
    
    positions.push(i);
    seen.set(word, positions);
  }
  
  return proximityRepetitions.sort((a, b) => b.count - a.count);
}

/**
 * Get repetition severity level.
 */
export function getRepetitionSeverity(score: number): {
  level: 'low' | 'medium' | 'high';
  color: string;
  label: string;
} {
  if (score >= 80) {
    return { level: 'low', color: 'text-green-600', label: 'Good variety' };
  }
  if (score >= 50) {
    return { level: 'medium', color: 'text-yellow-600', label: 'Some repetition' };
  }
  return { level: 'high', color: 'text-red-600', label: 'High repetition' };
}
