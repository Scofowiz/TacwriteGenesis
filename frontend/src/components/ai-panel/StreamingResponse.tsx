/**
 * Streaming Response Renderer (T102)
 * 
 * Component for rendering streaming AI responses with typing animation.
 * Shows quality metrics and provides accept/reject controls.
 */

import React, { useEffect, useRef, useState } from 'react';
import type { StreamStatus, QualityMetrics, StreamError } from '@/hooks/useAIStream';

interface StreamingResponseProps {
  content: string;
  status: StreamStatus;
  quality?: QualityMetrics | null;
  error?: StreamError | null;
  onAccept?: (content: string) => void;
  onReject?: () => void;
  onRetry?: () => void;
  showMetrics?: boolean;
  className?: string;
}

export function StreamingResponse({
  content,
  status,
  quality,
  error,
  onAccept,
  onReject,
  onRetry,
  showMetrics = true,
  className = '',
}: StreamingResponseProps): React.ReactElement {
  const contentRef = useRef<HTMLDivElement>(null);
  const [showCursor, setShowCursor] = useState(true);

  // Auto-scroll as content streams
  useEffect(() => {
    if (contentRef.current && status === 'streaming') {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [content, status]);

  // Blink cursor during streaming
  useEffect(() => {
    if (status !== 'streaming') {
      setShowCursor(false);
      return;
    }

    const interval = setInterval(() => {
      setShowCursor((prev) => !prev);
    }, 530);

    return () => clearInterval(interval);
  }, [status]);

  // Render status indicator
  const renderStatus = () => {
    switch (status) {
      case 'connecting':
        return (
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <span>Connecting to AI...</span>
          </div>
        );
      case 'streaming':
        return (
          <div className="flex items-center gap-2 text-sm text-blue-500">
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span>Generating...</span>
          </div>
        );
      case 'complete':
        return (
          <div className="flex items-center gap-2 text-sm text-green-500">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span>Complete</span>
          </div>
        );
      case 'error':
        return (
          <div className="flex items-center gap-2 text-sm text-red-500">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            <span>Error</span>
          </div>
        );
      default:
        return null;
    }
  };

  // Render quality metrics
  const renderMetrics = () => {
    if (!showMetrics || !quality) return null;

    const getScoreColor = (score: number) => {
      if (score >= 0.8) return 'text-green-500';
      if (score >= 0.6) return 'text-yellow-500';
      return 'text-red-500';
    };

    const getImprovementBadge = () => {
      const delta = quality.improvement_delta;
      if (delta > 0.1) {
        return (
          <span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-full">
            +{(delta * 100).toFixed(0)}% improved
          </span>
        );
      }
      if (delta > 0) {
        return (
          <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 rounded-full">
            +{(delta * 100).toFixed(0)}%
          </span>
        );
      }
      return null;
    };

    return (
      <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Quality Score
          </span>
          {getImprovementBadge()}
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className={`text-2xl font-bold ${getScoreColor(quality.overall_score)}`}>
                {(quality.overall_score * 100).toFixed(0)}
              </span>
              <span className="text-xs text-gray-400">/ 100</span>
            </div>
            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  quality.overall_score >= 0.8
                    ? 'bg-green-500'
                    : quality.overall_score >= 0.6
                    ? 'bg-yellow-500'
                    : 'bg-red-500'
                }`}
                style={{ width: `${quality.overall_score * 100}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
          <div className="text-center">
            <div className={`font-medium ${getScoreColor(quality.clarity_score)}`}>
              {(quality.clarity_score * 100).toFixed(0)}
            </div>
            <div className="text-gray-400">Clarity</div>
          </div>
          <div className="text-center">
            <div className={`font-medium ${getScoreColor(quality.coherence_score)}`}>
              {(quality.coherence_score * 100).toFixed(0)}
            </div>
            <div className="text-gray-400">Coherence</div>
          </div>
          <div className="text-center">
            <div className={`font-medium ${getScoreColor(quality.engagement_score)}`}>
              {(quality.engagement_score * 100).toFixed(0)}
            </div>
            <div className="text-gray-400">Engagement</div>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-center gap-4 text-xs text-gray-500 dark:text-gray-400">
          <span>{quality.word_count} words</span>
          <span>•</span>
          <span>{quality.sentence_count} sentences</span>
        </div>
      </div>
    );
  };

  // Render error state
  const renderError = () => {
    if (!error) return null;

    return (
      <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800 dark:text-red-200">
              {error.message}
            </p>
            {error.retryable && onRetry && (
              <button
                onClick={onRetry}
                className="mt-2 text-sm text-red-600 dark:text-red-400 hover:underline"
              >
                Try again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Render action buttons
  const renderActions = () => {
    if (status !== 'complete' || !content) return null;

    return (
      <div className="flex items-center justify-end gap-2 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        {onReject && (
          <button
            onClick={onReject}
            className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
          >
            Discard
          </button>
        )}
        {onAccept && (
          <button
            onClick={() => onAccept(content)}
            className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-md transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Apply Changes
          </button>
        )}
      </div>
    );
  };

  return (
    <div className={`rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          AI Response
        </span>
        {renderStatus()}
      </div>

      {/* Content */}
      <div className="p-4">
        {error ? (
          renderError()
        ) : (
          <>
            <div
              ref={contentRef}
              className="prose prose-sm dark:prose-invert max-w-none max-h-96 overflow-y-auto"
            >
              {content || (
                <span className="text-gray-400 italic">
                  {status === 'idle' ? 'Waiting for input...' : ''}
                </span>
              )}
              {status === 'streaming' && showCursor && (
                <span className="inline-block w-0.5 h-4 bg-blue-500 ml-0.5 animate-pulse" />
              )}
            </div>

            {renderMetrics()}
          </>
        )}

        {renderActions()}
      </div>
    </div>
  );
}

/**
 * Compact streaming indicator for inline use
 */
export function StreamingIndicator({
  status,
  className = '',
}: {
  status: StreamStatus;
  className?: string;
}): React.ReactElement | null {
  if (status === 'idle') return null;

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      {status === 'streaming' || status === 'connecting' ? (
        <>
          <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-blue-500">
            {status === 'connecting' ? 'Connecting...' : 'Generating...'}
          </span>
        </>
      ) : status === 'complete' ? (
        <>
          <svg className="w-3 h-3 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <span className="text-xs text-green-500">Done</span>
        </>
      ) : status === 'error' ? (
        <>
          <svg className="w-3 h-3 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          <span className="text-xs text-red-500">Error</span>
        </>
      ) : null}
    </div>
  );
}

export default StreamingResponse;
