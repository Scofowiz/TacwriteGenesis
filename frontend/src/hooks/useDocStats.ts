/**
 * Document stats hook - comprehensive document analysis.
 */

import { useState, useEffect, useMemo } from 'react';
import type { Editor } from '@tiptap/core';

export interface DocStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  headings: number;
  lists: number;
  links: number;
  images: number;
  codeBlocks: number;
  avgWordsPerSentence: number;
  avgWordsPerParagraph: number;
  readingTime: number; // in minutes
  speakingTime: number; // in minutes
}

/**
 * Parse document and extract all stats.
 */
function analyzeDocument(editor: Editor): DocStats {
  const text = editor.getText();
  const json = editor.getJSON();
  
  // Basic counts
  const words = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  
  // Sentence count (simple heuristic)
  const sentenceMatches = text.match(/[.!?]+(?:\s|$)/g);
  const sentences = sentenceMatches ? sentenceMatches.length : 0;
  
  // Paragraph count
  const paragraphTexts = text.split(/\n\n+/).filter((p) => p.trim().length > 0);
  const paragraphs = paragraphTexts.length;
  
  // Count node types
  let headings = 0;
  let lists = 0;
  let links = 0;
  let images = 0;
  let codeBlocks = 0;
  
  function countNodes(node: any) {
    if (node.type === 'heading') headings++;
    if (node.type === 'bulletList' || node.type === 'orderedList' || node.type === 'taskList') lists++;
    if (node.type === 'link') links++;
    if (node.type === 'image') images++;
    if (node.type === 'codeBlock') codeBlocks++;
    
    if (node.content) {
      for (const child of node.content) {
        countNodes(child);
      }
    }
    
    if (node.marks) {
      for (const mark of node.marks) {
        if (mark.type === 'link') links++;
      }
    }
  }
  
  if (json.content) {
    for (const node of json.content) {
      countNodes(node);
    }
  }
  
  // Averages
  const avgWordsPerSentence = sentences > 0 ? Math.round(words / sentences) : 0;
  const avgWordsPerParagraph = paragraphs > 0 ? Math.round(words / paragraphs) : 0;
  
  // Time estimates
  const readingTime = Math.ceil(words / 225); // 225 WPM average
  const speakingTime = Math.ceil(words / 140); // 140 WPM average
  
  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    headings,
    lists,
    links,
    images,
    codeBlocks,
    avgWordsPerSentence,
    avgWordsPerParagraph,
    readingTime,
    speakingTime,
  };
}

/**
 * Hook for comprehensive document statistics.
 */
export function useDocStats(editor: Editor | null): DocStats {
  const [stats, setStats] = useState<DocStats>({
    words: 0,
    characters: 0,
    charactersNoSpaces: 0,
    sentences: 0,
    paragraphs: 0,
    headings: 0,
    lists: 0,
    links: 0,
    images: 0,
    codeBlocks: 0,
    avgWordsPerSentence: 0,
    avgWordsPerParagraph: 0,
    readingTime: 0,
    speakingTime: 0,
  });

  useEffect(() => {
    if (!editor) return;

    const updateStats = () => {
      setStats(analyzeDocument(editor));
    };

    // Initial analysis
    updateStats();

    // Subscribe to updates (debounced for performance)
    let timeout: ReturnType<typeof setTimeout>;
    const debouncedUpdate = () => {
      clearTimeout(timeout);
      timeout = setTimeout(updateStats, 300);
    };

    editor.on('update', debouncedUpdate);

    return () => {
      clearTimeout(timeout);
      editor.off('update', debouncedUpdate);
    };
  }, [editor]);

  return stats;
}

/**
 * Format stats for display.
 */
export function formatStats(stats: DocStats): Record<string, string> {
  return {
    words: stats.words.toLocaleString(),
    characters: stats.characters.toLocaleString(),
    sentences: stats.sentences.toLocaleString(),
    paragraphs: stats.paragraphs.toLocaleString(),
    readingTime: stats.readingTime === 1 ? '1 min' : `${stats.readingTime} mins`,
    speakingTime: stats.speakingTime === 1 ? '1 min' : `${stats.speakingTime} mins`,
    avgWordsPerSentence: `${stats.avgWordsPerSentence} words/sentence`,
  };
}
