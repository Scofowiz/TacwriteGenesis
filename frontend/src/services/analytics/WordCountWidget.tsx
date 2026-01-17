/**
 * Word Count Widget (T181)
 * 
 * Compact widget showing live word count and session stats.
 */

import React, { useState, useEffect, useMemo } from 'react';
import type { DocumentStats, GoalProgress } from './types';
import { calculateReadingTime, calculateSpeakingTime, formatDuration } from './types';

interface WordCountWidgetProps {
  text: string;
  documentStats?: DocumentStats | null;
  goalProgress?: GoalProgress | null;
  sessionWordCount?: number;
  sessionTime?: number;
  variant?: 'minimal' | 'compact' | 'expanded';
  showGoals?: boolean;
}

export const WordCountWidget: React.FC<WordCountWidgetProps> = ({
  text,
  documentStats,
  goalProgress,
  sessionWordCount = 0,
  sessionTime = 0,
  variant = 'compact',
  showGoals = true,
}) => {
  const stats = useMemo(() => calculateTextStats(text), [text]);
  
  if (variant === 'minimal') {
    return (
      <div className="word-count-widget-minimal flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
        <span>{stats.wordCount.toLocaleString()} words</span>
        <span>•</span>
        <span>{stats.readingTime} min read</span>
      </div>
    );
  }
  
  if (variant === 'compact') {
    return (
      <div className="word-count-widget-compact bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {stats.wordCount.toLocaleString()}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">words</div>
            </div>
            
            {sessionWordCount !== 0 && (
              <div className={`text-sm ${sessionWordCount > 0 ? 'text-green-500' : 'text-red-500'}`}>
                {sessionWordCount > 0 ? '+' : ''}{sessionWordCount}
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
            <span>{stats.readingTime} min read</span>
            <span>{stats.paragraphCount} para</span>
          </div>
        </div>
        
        {showGoals && goalProgress && (
          <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500 dark:text-gray-400">
                Daily: {goalProgress.daily.current}/{goalProgress.daily.goal}
              </span>
              <div className="w-24 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className={`h-full ${goalProgress.daily.percentage >= 100 ? 'bg-green-500' : 'bg-blue-500'}`}
                  style={{ width: `${Math.min(100, goalProgress.daily.percentage)}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
  
  // Expanded variant
  return (
    <div className="word-count-widget-expanded bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            {stats.wordCount.toLocaleString()}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">words</div>
        </div>
        
        {sessionWordCount !== 0 && (
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${
            sessionWordCount > 0 
              ? 'bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300'
              : 'bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300'
          }`}>
            {sessionWordCount > 0 ? '+' : ''}{sessionWordCount} this session
          </div>
        )}
      </div>
      
      <div className="grid grid-cols-3 gap-4 text-sm">
        <div>
          <div className="text-gray-500 dark:text-gray-400">Characters</div>
          <div className="font-medium text-gray-900 dark:text-gray-100">
            {stats.characterCount.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-gray-500 dark:text-gray-400">Paragraphs</div>
          <div className="font-medium text-gray-900 dark:text-gray-100">
            {stats.paragraphCount}
          </div>
        </div>
        <div>
          <div className="text-gray-500 dark:text-gray-400">Sentences</div>
          <div className="font-medium text-gray-900 dark:text-gray-100">
            {stats.sentenceCount}
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-3 gap-4 text-sm mt-4">
        <div>
          <div className="text-gray-500 dark:text-gray-400">Reading Time</div>
          <div className="font-medium text-gray-900 dark:text-gray-100">
            {stats.readingTime} min
          </div>
        </div>
        <div>
          <div className="text-gray-500 dark:text-gray-400">Speaking Time</div>
          <div className="font-medium text-gray-900 dark:text-gray-100">
            {stats.speakingTime} min
          </div>
        </div>
        <div>
          <div className="text-gray-500 dark:text-gray-400">Session Time</div>
          <div className="font-medium text-gray-900 dark:text-gray-100">
            {formatDuration(sessionTime)}
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4 text-sm mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <div>
          <div className="text-gray-500 dark:text-gray-400">Avg Word Length</div>
          <div className="font-medium text-gray-900 dark:text-gray-100">
            {stats.avgWordLength.toFixed(1)} chars
          </div>
        </div>
        <div>
          <div className="text-gray-500 dark:text-gray-400">Avg Sentence Length</div>
          <div className="font-medium text-gray-900 dark:text-gray-100">
            {stats.avgSentenceLength.toFixed(1)} words
          </div>
        </div>
      </div>
      
      {showGoals && goalProgress && (
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
          <GoalMiniBar label="Daily" progress={goalProgress.daily} />
          <GoalMiniBar label="Weekly" progress={goalProgress.weekly} />
        </div>
      )}
    </div>
  );
};

const GoalMiniBar: React.FC<{
  label: string;
  progress: { current: number; goal: number; percentage: number };
}> = ({ label, progress }) => (
  <div className="flex items-center gap-2">
    <span className="text-xs text-gray-500 dark:text-gray-400 w-12">{label}</span>
    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
      <div
        className={`h-full transition-all ${progress.percentage >= 100 ? 'bg-green-500' : 'bg-blue-500'}`}
        style={{ width: `${Math.min(100, progress.percentage)}%` }}
      />
    </div>
    <span className="text-xs text-gray-500 dark:text-gray-400 w-16 text-right">
      {Math.round(progress.percentage)}%
    </span>
  </div>
);

interface TextStats {
  wordCount: number;
  characterCount: number;
  characterCountNoSpaces: number;
  paragraphCount: number;
  sentenceCount: number;
  avgWordLength: number;
  avgSentenceLength: number;
  readingTime: number;
  speakingTime: number;
}

function calculateTextStats(text: string): TextStats {
  const trimmed = text.trim();
  
  if (!trimmed) {
    return {
      wordCount: 0,
      characterCount: 0,
      characterCountNoSpaces: 0,
      paragraphCount: 0,
      sentenceCount: 0,
      avgWordLength: 0,
      avgSentenceLength: 0,
      readingTime: 0,
      speakingTime: 0,
    };
  }
  
  const words = trimmed.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  const characterCount = trimmed.length;
  const characterCountNoSpaces = trimmed.replace(/\s/g, '').length;
  
  // Paragraphs (separated by blank lines)
  const paragraphs = trimmed.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const paragraphCount = paragraphs.length;
  
  // Sentences (rough estimate)
  const sentences = trimmed.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const sentenceCount = sentences.length;
  
  // Averages
  const avgWordLength = wordCount > 0 ? characterCountNoSpaces / wordCount : 0;
  const avgSentenceLength = sentenceCount > 0 ? wordCount / sentenceCount : 0;
  
  return {
    wordCount,
    characterCount,
    characterCountNoSpaces,
    paragraphCount,
    sentenceCount,
    avgWordLength,
    avgSentenceLength,
    readingTime: calculateReadingTime(wordCount),
    speakingTime: calculateSpeakingTime(wordCount),
  };
}

export default WordCountWidget;
