/**
 * Lesson Viewer Component - T190
 * 
 * Displays lesson content with markdown rendering and progress tracking.
 */

import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import type { LearningLesson, LessonProgress } from './LearningSection';

interface LessonViewerProps {
  lesson: LearningLesson;
  progress?: LessonProgress;
  onBack: () => void;
  onStartExercise: () => void;
  onUpdateProgress: (lessonId: string, data: Partial<LessonProgress>) => void;
  onOpenTutor: () => void;
}

export const LessonViewer: React.FC<LessonViewerProps> = ({
  lesson,
  progress,
  onBack,
  onStartExercise,
  onUpdateProgress,
  onOpenTutor
}) => {
  const [notes, setNotes] = useState(progress?.notes || '');
  const [showNotes, setShowNotes] = useState(false);
  const [readingProgress, setReadingProgress] = useState(progress?.progressPercentage || 0);
  const contentRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef<number>(Date.now());

  // Track reading progress based on scroll position
  useEffect(() => {
    const handleScroll = () => {
      if (!contentRef.current) return;
      
      const { scrollTop, scrollHeight, clientHeight } = contentRef.current;
      const scrollPercentage = Math.round((scrollTop / (scrollHeight - clientHeight)) * 100);
      
      if (scrollPercentage > readingProgress) {
        setReadingProgress(scrollPercentage);
      }
    };

    const content = contentRef.current;
    if (content) {
      content.addEventListener('scroll', handleScroll);
      return () => content.removeEventListener('scroll', handleScroll);
    }
  }, [readingProgress]);

  // Save progress on unmount
  useEffect(() => {
    return () => {
      const timeSpent = Math.round((Date.now() - startTimeRef.current) / 60000);
      onUpdateProgress(lesson.id, {
        progressPercentage: readingProgress,
        timeSpentMinutes: timeSpent,
        notes: notes || null,
        status: readingProgress >= 90 ? 'completed' : readingProgress > 0 ? 'in_progress' : 'not_started'
      });
    };
  }, [lesson.id, readingProgress, notes, onUpdateProgress]);

  const handleBookmark = () => {
    onUpdateProgress(lesson.id, {
      isBookmarked: !progress?.isBookmarked
    });
  };

  const handleMarkComplete = () => {
    const timeSpent = Math.round((Date.now() - startTimeRef.current) / 60000);
    onUpdateProgress(lesson.id, {
      status: 'completed',
      progressPercentage: 100,
      timeSpentMinutes: timeSpent
    });
  };

  const handleSaveNotes = () => {
    onUpdateProgress(lesson.id, { notes: notes || null });
    setShowNotes(false);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            aria-label="Back to modules"
          >
            ← Back
          </button>
          
          <div>
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
              {lesson.title}
            </h1>
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <span>⏱️ {lesson.estimatedDurationMinutes} min read</span>
              {lesson.contentSource && (
                <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                  {lesson.contentSource}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleBookmark}
            className={`
              p-2 rounded-lg transition-colors
              ${progress?.isBookmarked 
                ? 'text-yellow-500 bg-yellow-50 dark:bg-yellow-900/20' 
                : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }
            `}
            aria-label={progress?.isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
          >
            {progress?.isBookmarked ? '★' : '☆'}
          </button>
          
          <button
            onClick={() => setShowNotes(!showNotes)}
            className={`
              p-2 rounded-lg transition-colors
              ${showNotes 
                ? 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }
            `}
            aria-label="Toggle notes"
          >
            📝
          </button>
          
          <button
            onClick={onOpenTutor}
            className="px-4 py-2 flex items-center gap-2 text-sm bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors"
          >
            🤖 Ask Tutor
          </button>
        </div>
      </div>

      {/* Reading Progress Bar */}
      <div className="h-1 bg-gray-200 dark:bg-gray-700">
        <div
          className="h-full bg-blue-500 transition-all duration-300"
          style={{ width: `${readingProgress}%` }}
        />
      </div>

      {/* Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Main Content */}
        <div 
          ref={contentRef}
          className="flex-1 overflow-y-auto px-8 py-6"
        >
          <div className="max-w-3xl mx-auto prose prose-lg dark:prose-invert">
            <ReactMarkdown
              components={{
                h1: ({ children }) => (
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100 mt-8 mb-3">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="text-lg font-medium text-gray-700 dark:text-gray-200 mt-6 mb-2">
                    {children}
                  </h3>
                ),
                p: ({ children }) => (
                  <p className="text-gray-600 dark:text-gray-300 leading-relaxed mb-4">
                    {children}
                  </p>
                ),
                ul: ({ children }) => (
                  <ul className="list-disc list-inside space-y-1 mb-4 text-gray-600 dark:text-gray-300">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="list-decimal list-inside space-y-1 mb-4 text-gray-600 dark:text-gray-300">
                    {children}
                  </ol>
                ),
                strong: ({ children }) => (
                  <strong className="font-semibold text-gray-900 dark:text-white">
                    {children}
                  </strong>
                ),
                em: ({ children }) => (
                  <em className="italic text-gray-700 dark:text-gray-200">
                    {children}
                  </em>
                ),
                code: ({ children }) => (
                  <code className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded text-sm font-mono text-pink-600 dark:text-pink-400">
                    {children}
                  </code>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="border-l-4 border-blue-500 pl-4 py-1 my-4 bg-blue-50 dark:bg-blue-900/20 rounded-r">
                    {children}
                  </blockquote>
                )
              }}
            >
              {lesson.content}
            </ReactMarkdown>
          </div>

          {/* Action Buttons */}
          <div className="max-w-3xl mx-auto mt-8 flex items-center justify-between pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={handleMarkComplete}
              disabled={progress?.status === 'completed'}
              className={`
                px-6 py-3 rounded-lg font-medium transition-colors
                ${progress?.status === 'completed'
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
                }
              `}
            >
              {progress?.status === 'completed' ? '✓ Completed' : 'Mark as Complete'}
            </button>

            {lesson.hasExercise && (
              <button
                onClick={onStartExercise}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors"
              >
                Start Exercise →
              </button>
            )}
          </div>
        </div>

        {/* Notes Panel */}
        {showNotes && (
          <div className="w-80 border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-gray-900 dark:text-white">
                📝 Notes
              </h3>
              <button
                onClick={() => setShowNotes(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Take notes while reading..."
              className="flex-1 w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg resize-none bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            
            <button
              onClick={handleSaveNotes}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Save Notes
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default LessonViewer;
