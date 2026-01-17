/**
 * Flesch-Kincaid Readability Score Calculator.
 */

export interface ReadabilityScores {
  fleschKincaidGrade: number;
  fleschReadingEase: number;
  gunningFog: number;
  colemanLiau: number;
  automatedReadability: number;
  averageGrade: number;
  readingLevel: string;
  description: string;
}

/**
 * Count syllables in a word.
 */
function countSyllables(word: string): number {
  const lowerWord = word.toLowerCase().replace(/[^a-z]/g, '');
  if (lowerWord.length <= 3) return 1;
  
  // Remove silent 'e' at end
  let processedWord = lowerWord.replace(/(?:[^laeiouy]e)$/, '');
  
  // Remove trailing 'le' or 'les' after consonant
  processedWord = processedWord.replace(/le$/, '');
  
  // Count vowel groups
  const vowelGroups = processedWord.match(/[aeiouy]+/g);
  const count = vowelGroups ? vowelGroups.length : 1;
  
  return Math.max(1, count);
}

/**
 * Count complex words (3+ syllables, excluding common suffixes).
 */
function countComplexWords(words: string[]): number {
  return words.filter((word) => {
    // Remove common suffixes that add syllables but don't add complexity
    const simplified = word
      .toLowerCase()
      .replace(/(es|ed|ing)$/, '');
    
    return countSyllables(simplified) >= 3;
  }).length;
}

/**
 * Parse text into words and sentences.
 */
function parseText(text: string): { words: string[]; sentences: number } {
  const cleanText = text.trim();
  if (!cleanText) {
    return { words: [], sentences: 0 };
  }
  
  // Split into words
  const words = cleanText
    .split(/\s+/)
    .filter((w) => w.match(/[a-zA-Z]/));
  
  // Count sentences
  const sentenceMatches = cleanText.match(/[.!?]+(?:\s|$)/g);
  const sentences = Math.max(1, sentenceMatches ? sentenceMatches.length : 1);
  
  return { words, sentences };
}

/**
 * Calculate Flesch-Kincaid Grade Level.
 * Formula: 0.39 × (words/sentences) + 11.8 × (syllables/words) − 15.59
 */
function fleschKincaidGrade(words: string[], sentences: number): number {
  if (words.length === 0 || sentences === 0) return 0;
  
  const totalSyllables = words.reduce((sum, word) => sum + countSyllables(word), 0);
  const avgWordsPerSentence = words.length / sentences;
  const avgSyllablesPerWord = totalSyllables / words.length;
  
  const grade = 0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59;
  return Math.max(0, Math.round(grade * 10) / 10);
}

/**
 * Calculate Flesch Reading Ease.
 * Formula: 206.835 − 1.015 × (words/sentences) − 84.6 × (syllables/words)
 */
function fleschReadingEase(words: string[], sentences: number): number {
  if (words.length === 0 || sentences === 0) return 100;
  
  const totalSyllables = words.reduce((sum, word) => sum + countSyllables(word), 0);
  const avgWordsPerSentence = words.length / sentences;
  const avgSyllablesPerWord = totalSyllables / words.length;
  
  const ease = 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord;
  return Math.max(0, Math.min(100, Math.round(ease * 10) / 10));
}

/**
 * Calculate Gunning Fog Index.
 * Formula: 0.4 × ((words/sentences) + 100 × (complex words/words))
 */
function gunningFog(words: string[], sentences: number): number {
  if (words.length === 0 || sentences === 0) return 0;
  
  const complexWords = countComplexWords(words);
  const avgWordsPerSentence = words.length / sentences;
  const percentComplex = (complexWords / words.length) * 100;
  
  const fog = 0.4 * (avgWordsPerSentence + percentComplex);
  return Math.max(0, Math.round(fog * 10) / 10);
}

/**
 * Calculate Coleman-Liau Index.
 * Formula: 0.0588 × L − 0.296 × S − 15.8
 * Where L = avg letters per 100 words, S = avg sentences per 100 words
 */
function colemanLiau(words: string[], sentences: number): number {
  if (words.length === 0 || sentences === 0) return 0;
  
  const totalLetters = words.join('').replace(/[^a-zA-Z]/g, '').length;
  const L = (totalLetters / words.length) * 100;
  const S = (sentences / words.length) * 100;
  
  const index = 0.0588 * L - 0.296 * S - 15.8;
  return Math.max(0, Math.round(index * 10) / 10);
}

/**
 * Calculate Automated Readability Index.
 * Formula: 4.71 × (characters/words) + 0.5 × (words/sentences) − 21.43
 */
function automatedReadability(words: string[], sentences: number): number {
  if (words.length === 0 || sentences === 0) return 0;
  
  const characters = words.join('').length;
  const avgCharsPerWord = characters / words.length;
  const avgWordsPerSentence = words.length / sentences;
  
  const ari = 4.71 * avgCharsPerWord + 0.5 * avgWordsPerSentence - 21.43;
  return Math.max(0, Math.round(ari * 10) / 10);
}

/**
 * Get reading level description based on grade level.
 */
function getReadingLevel(grade: number): { level: string; description: string } {
  if (grade <= 1) return { level: 'Kindergarten', description: 'Very easy to read' };
  if (grade <= 3) return { level: 'Elementary', description: 'Easy to read' };
  if (grade <= 5) return { level: 'Middle School', description: 'Fairly easy to read' };
  if (grade <= 7) return { level: 'Junior High', description: 'Standard reading level' };
  if (grade <= 9) return { level: 'High School', description: 'Fairly difficult to read' };
  if (grade <= 12) return { level: 'College', description: 'Difficult to read' };
  return { level: 'Graduate', description: 'Very difficult to read' };
}

/**
 * Calculate all readability scores for a text.
 */
export function calculateReadability(text: string): ReadabilityScores {
  const { words, sentences } = parseText(text);
  
  if (words.length === 0) {
    return {
      fleschKincaidGrade: 0,
      fleschReadingEase: 100,
      gunningFog: 0,
      colemanLiau: 0,
      automatedReadability: 0,
      averageGrade: 0,
      readingLevel: 'N/A',
      description: 'Add some text to see readability scores',
    };
  }
  
  const fkGrade = fleschKincaidGrade(words, sentences);
  const fkEase = fleschReadingEase(words, sentences);
  const fog = gunningFog(words, sentences);
  const cl = colemanLiau(words, sentences);
  const ari = automatedReadability(words, sentences);
  
  // Average of grade-level metrics
  const averageGrade = Math.round((fkGrade + fog + cl + ari) / 4 * 10) / 10;
  
  const { level, description } = getReadingLevel(averageGrade);
  
  return {
    fleschKincaidGrade: fkGrade,
    fleschReadingEase: fkEase,
    gunningFog: fog,
    colemanLiau: cl,
    automatedReadability: ari,
    averageGrade,
    readingLevel: level,
    description,
  };
}

/**
 * Get color for Flesch Reading Ease score.
 */
export function getReadabilityColor(ease: number): string {
  if (ease >= 80) return 'text-green-600 dark:text-green-400';
  if (ease >= 60) return 'text-blue-600 dark:text-blue-400';
  if (ease >= 40) return 'text-yellow-600 dark:text-yellow-400';
  if (ease >= 20) return 'text-orange-600 dark:text-orange-400';
  return 'text-red-600 dark:text-red-400';
}
