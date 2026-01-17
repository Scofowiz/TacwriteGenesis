/**
 * Word count hook - real-time word counting.
 */

import { useState, useEffect, useMemo } from 'react';
import type { Editor } from '@tiptap/core';
import { useEditorStore } from '../../stores/editor';

interface WordCountStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
}

/**
 * Calculate word count from text.
 */
function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/**
 * Calculate sentence count.
 */
function countSentences(text: string): number {
  if (!text.trim()) return 0;
  // Match sentence endings: . ! ? followed by space or end
  const matches = text.match(/[.!?]+(?:\s|$)/g);
  return matches ? matches.length : 0;
}

/**
 * Calculate paragraph count.
 */
function countParagraphs(text: string): number {
  if (!text.trim()) return 0;
  // Split by double newlines or single newlines with content
  const paragraphs = text.split(/\n\n+/).filter((p) => p.trim().length > 0);
  return paragraphs.length;
}

/**
 * Hook for word count with debouncing.
 */
export function useWordCount(editor: Editor | null): WordCountStats {
  const [stats, setStats] = useState<WordCountStats>({
    words: 0,
    characters: 0,
    charactersNoSpaces: 0,
    sentences: 0,
    paragraphs: 0,
  });

  useEffect(() => {
    if (!editor) return;

    const updateStats = () => {
      const text = editor.getText();
      
      setStats({
        words: countWords(text),
        characters: text.length,
        charactersNoSpaces: text.replace(/\s/g, '').length,
        sentences: countSentences(text),
        paragraphs: countParagraphs(text),
      });
    };

    // Initial count
    updateStats();

    // Subscribe to updates
    editor.on('update', updateStats);

    return () => {
      editor.off('update', updateStats);
    };
  }, [editor]);

  return stats;
}

/**
 * Hook for document stats from store.
 */
export function useDocStats() {
  const { wordCount, characterCount } = useEditorStore();
  
  return useMemo(() => ({
    words: wordCount,
    characters: characterCount,
  }), [wordCount, characterCount]);
}

/**
 * Estimate reading time based on word count.
 * Average reading speed: 200-250 words per minute
 */
export function useReadingTime(wordCount: number): string {
  return useMemo(() => {
    const minutes = Math.ceil(wordCount / 225);
    if (minutes < 1) return 'Less than a minute';
    if (minutes === 1) return '1 minute';
    return `${minutes} minutes`;
  }, [wordCount]);
}

/**
 * Estimate speaking time based on word count.
 * Average speaking speed: 130-150 words per minute
 */
export function useSpeakingTime(wordCount: number): string {
  return useMemo(() => {
    const minutes = Math.ceil(wordCount / 140);
    if (minutes < 1) return 'Less than a minute';
    if (minutes === 1) return '1 minute';
    return `${minutes} minutes`;
  }, [wordCount]);
}
