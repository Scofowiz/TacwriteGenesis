/**
 * Stats Panel Component - displays document statistics.
 */

import React, { useMemo } from 'react';
import type { Editor } from '@tiptap/core';
import { useDocStats, formatStats, type DocStats } from '../../hooks/useDocStats';
import { calculateReadability, getReadabilityColor } from '../../lib/readability';
import { analyzeRepetitions, getRepetitionSeverity } from '../../lib/repetition';
import { getSynonymSuggestions } from '../../lib/synonyms';

interface StatsPanelProps {
  editor: Editor | null;
  isOpen: boolean;
  onClose: () => void;
}

export function StatsPanel({ editor, isOpen, onClose }: StatsPanelProps) {
  const stats = useDocStats(editor);
  
  const readability = useMemo(() => {
    if (!editor) return null;
    return calculateReadability(editor.getText());
  }, [editor]);
  
  const repetitions = useMemo(() => {
    if (!editor) return null;
    return analyzeRepetitions(editor.getText());
  }, [editor]);
  
  const synonymSuggestions = useMemo(() => {
    if (!repetitions) return [];
    return getSynonymSuggestions(repetitions.overusedWords);
  }, [repetitions]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-80 bg-white dark:bg-gray-900 shadow-lg border-l border-gray-200 dark:border-gray-700 z-50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Document Stats
        </h2>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Basic Stats */}
        <section>
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
            Overview
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Words" value={stats.words.toLocaleString()} />
            <StatCard label="Characters" value={stats.characters.toLocaleString()} />
            <StatCard label="Sentences" value={stats.sentences.toLocaleString()} />
            <StatCard label="Paragraphs" value={stats.paragraphs.toLocaleString()} />
          </div>
        </section>

        {/* Time Estimates */}
        <section>
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
            Time Estimates
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <StatCard 
              label="Reading Time" 
              value={stats.readingTime === 1 ? '1 min' : `${stats.readingTime} mins`}
              icon="📖"
            />
            <StatCard 
              label="Speaking Time" 
              value={stats.speakingTime === 1 ? '1 min' : `${stats.speakingTime} mins`}
              icon="🎤"
            />
          </div>
        </section>

        {/* Readability */}
        {readability && (
          <section>
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
              Readability
            </h3>
            <div className="space-y-3">
              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Reading Ease</span>
                  <span className={`text-lg font-bold ${getReadabilityColor(readability.fleschReadingEase)}`}>
                    {readability.fleschReadingEase}
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${readability.fleschReadingEase}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {readability.readingLevel} • {readability.description}
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="bg-gray-50 dark:bg-gray-800 rounded p-2">
                  <span className="text-gray-500 dark:text-gray-400">Grade Level</span>
                  <div className="font-medium">{readability.averageGrade}</div>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800 rounded p-2">
                  <span className="text-gray-500 dark:text-gray-400">Avg Words/Sentence</span>
                  <div className="font-medium">{stats.avgWordsPerSentence}</div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Word Variety */}
        {repetitions && (
          <section>
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
              Word Variety
            </h3>
            <div className="space-y-3">
              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Variety Score</span>
                  <span className={`text-lg font-bold ${getRepetitionSeverity(repetitions.repetitionScore).color}`}>
                    {repetitions.repetitionScore}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${
                      repetitions.repetitionScore >= 80 ? 'bg-green-500' :
                      repetitions.repetitionScore >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${repetitions.repetitionScore}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {getRepetitionSeverity(repetitions.repetitionScore).label}
                </p>
              </div>

              {/* Overused Words */}
              {repetitions.overusedWords.length > 0 && (
                <div>
                  <h4 className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                    Frequently Used Words
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {repetitions.overusedWords.slice(0, 6).map((item) => (
                      <span
                        key={item.word}
                        className="px-2 py-0.5 text-xs bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 rounded"
                      >
                        {item.word} ({item.count}×)
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Synonym Suggestions */}
              {synonymSuggestions.length > 0 && (
                <div>
                  <h4 className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                    Try These Alternatives
                  </h4>
                  <div className="space-y-2">
                    {synonymSuggestions.slice(0, 3).map((suggestion) => (
                      <div key={suggestion.word} className="text-sm">
                        <span className="text-gray-600 dark:text-gray-300">{suggestion.word}:</span>
                        <span className="ml-1 text-blue-600 dark:text-blue-400">
                          {suggestion.synonyms.slice(0, 3).join(', ')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Document Structure */}
        <section>
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
            Structure
          </h3>
          <div className="grid grid-cols-3 gap-2">
            <StatCard label="Headings" value={stats.headings.toString()} compact />
            <StatCard label="Lists" value={stats.lists.toString()} compact />
            <StatCard label="Links" value={stats.links.toString()} compact />
          </div>
        </section>
      </div>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  icon?: string;
  compact?: boolean;
}

function StatCard({ label, value, icon, compact }: StatCardProps) {
  if (compact) {
    return (
      <div className="bg-gray-50 dark:bg-gray-800 rounded p-2 text-center">
        <div className="text-lg font-bold text-gray-900 dark:text-white">{value}</div>
        <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
      <div className="flex items-center gap-2">
        {icon && <span>{icon}</span>}
        <div>
          <div className="text-xl font-bold text-gray-900 dark:text-white">{value}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
        </div>
      </div>
    </div>
  );
}
