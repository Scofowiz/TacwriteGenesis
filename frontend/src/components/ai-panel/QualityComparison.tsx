/**
 * Quality Comparison Component (T109)
 * 
 * Side-by-side comparison of original and enhanced text with quality metrics.
 */

import React, { useState, useMemo } from 'react';
import type { QualityMetricsData } from './QualityMetrics';

interface QualityComparisonProps {
  originalText: string;
  enhancedText: string;
  originalMetrics: QualityMetricsData;
  enhancedMetrics: QualityMetricsData;
  onAccept?: (text: string) => void;
  onReject?: () => void;
  className?: string;
}

type ViewMode = 'side-by-side' | 'diff' | 'metrics';

export function QualityComparison({
  originalText,
  enhancedText,
  originalMetrics,
  enhancedMetrics,
  onAccept,
  onReject,
  className = '',
}: QualityComparisonProps): React.ReactElement {
  const [viewMode, setViewMode] = useState<ViewMode>('side-by-side');
  const [showFullText, setShowFullText] = useState(false);

  const improvement = useMemo(() => ({
    overall: enhancedMetrics.overall_score - originalMetrics.overall_score,
    clarity: enhancedMetrics.clarity_score - originalMetrics.clarity_score,
    coherence: enhancedMetrics.coherence_score - originalMetrics.coherence_score,
    engagement: enhancedMetrics.engagement_score - originalMetrics.engagement_score,
    readability: enhancedMetrics.readability_score - originalMetrics.readability_score,
    style: enhancedMetrics.style_score - originalMetrics.style_score,
  }), [originalMetrics, enhancedMetrics]);

  const isImproved = improvement.overall > 0;

  const renderDelta = (delta: number, showPercentage = true) => {
    const formatted = showPercentage
      ? `${delta > 0 ? '+' : ''}${Math.round(delta * 100)}%`
      : `${delta > 0 ? '+' : ''}${delta.toFixed(2)}`;

    if (delta > 0.05) {
      return <span className="text-green-500">{formatted}</span>;
    }
    if (delta < -0.05) {
      return <span className="text-red-500">{formatted}</span>;
    }
    return <span className="text-gray-400">{formatted}</span>;
  };

  const truncateText = (text: string, maxLength: number = 500) => {
    if (showFullText || text.length <= maxLength) return text;
    return text.slice(0, maxLength) + '...';
  };

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 ${className}`}>
      {/* Header with View Mode Toggle */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Quality Comparison
          </span>
          {isImproved ? (
            <span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-full">
              Improved
            </span>
          ) : (
            <span className="px-2 py-0.5 text-xs font-medium bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 rounded-full">
              Similar
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 rounded-md p-0.5">
          {(['side-by-side', 'diff', 'metrics'] as ViewMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1 text-xs rounded transition-colors ${
                viewMode === mode
                  ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {mode === 'side-by-side' ? 'Compare' : mode === 'diff' ? 'Diff' : 'Metrics'}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {viewMode === 'side-by-side' && (
          <div className="grid grid-cols-2 gap-4">
            {/* Original */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  Original
                </span>
                <span className="text-xs text-gray-400">
                  Score: {Math.round(originalMetrics.overall_score * 100)}
                </span>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-md text-sm text-gray-700 dark:text-gray-300 max-h-64 overflow-y-auto">
                {truncateText(originalText)}
              </div>
            </div>

            {/* Enhanced */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-green-600 dark:text-green-400">
                  Enhanced
                </span>
                <span className="text-xs">
                  Score: {Math.round(enhancedMetrics.overall_score * 100)}
                  {' '}
                  {renderDelta(improvement.overall)}
                </span>
              </div>
              <div className="p-3 bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-md text-sm text-gray-700 dark:text-gray-300 max-h-64 overflow-y-auto">
                {truncateText(enhancedText)}
              </div>
            </div>
          </div>
        )}

        {viewMode === 'diff' && (
          <DiffView original={originalText} enhanced={enhancedText} />
        )}

        {viewMode === 'metrics' && (
          <div className="space-y-4">
            {/* Overall Comparison */}
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-md">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Overall Quality
              </span>
              <div className="flex items-center gap-4">
                <span className="text-gray-500">
                  {Math.round(originalMetrics.overall_score * 100)}
                </span>
                <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
                <span className={isImproved ? 'text-green-500 font-medium' : 'text-gray-500'}>
                  {Math.round(enhancedMetrics.overall_score * 100)}
                </span>
                {renderDelta(improvement.overall)}
              </div>
            </div>

            {/* Metric Breakdown */}
            <div className="grid grid-cols-1 gap-2">
              <MetricRow label="Clarity" original={originalMetrics.clarity_score} enhanced={enhancedMetrics.clarity_score} delta={improvement.clarity} />
              <MetricRow label="Coherence" original={originalMetrics.coherence_score} enhanced={enhancedMetrics.coherence_score} delta={improvement.coherence} />
              <MetricRow label="Engagement" original={originalMetrics.engagement_score} enhanced={enhancedMetrics.engagement_score} delta={improvement.engagement} />
              <MetricRow label="Readability" original={originalMetrics.readability_score} enhanced={enhancedMetrics.readability_score} delta={improvement.readability} />
              <MetricRow label="Style" original={originalMetrics.style_score} enhanced={enhancedMetrics.style_score} delta={improvement.style} />
            </div>

            {/* Word Stats */}
            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="grid grid-cols-3 gap-4 text-center text-sm">
                <div>
                  <div className="text-gray-500 dark:text-gray-400">Words</div>
                  <div className="font-medium text-gray-900 dark:text-white">
                    {originalMetrics.word_count} → {enhancedMetrics.word_count}
                  </div>
                </div>
                <div>
                  <div className="text-gray-500 dark:text-gray-400">Sentences</div>
                  <div className="font-medium text-gray-900 dark:text-white">
                    {originalMetrics.sentence_count} → {enhancedMetrics.sentence_count}
                  </div>
                </div>
                <div>
                  <div className="text-gray-500 dark:text-gray-400">Avg Length</div>
                  <div className="font-medium text-gray-900 dark:text-white">
                    {originalMetrics.avg_sentence_length.toFixed(1)} → {enhancedMetrics.avg_sentence_length.toFixed(1)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Show More Button */}
        {(originalText.length > 500 || enhancedText.length > 500) && viewMode !== 'metrics' && (
          <button
            onClick={() => setShowFullText(!showFullText)}
            className="mt-2 text-xs text-blue-500 hover:underline"
          >
            {showFullText ? 'Show less' : 'Show full text'}
          </button>
        )}
      </div>

      {/* Actions */}
      {(onAccept || onReject) && (
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-gray-200 dark:border-gray-700">
          {onReject && (
            <button
              onClick={onReject}
              className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
            >
              Keep Original
            </button>
          )}
          {onAccept && (
            <button
              onClick={() => onAccept(enhancedText)}
              className="px-4 py-2 text-sm bg-green-600 text-white hover:bg-green-700 rounded-md transition-colors"
            >
              Apply Enhanced
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Metric row component
function MetricRow({
  label,
  original,
  enhanced,
  delta,
}: {
  label: string;
  original: number;
  enhanced: number;
  delta: number;
}): React.ReactElement {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-gray-600 dark:text-gray-400">{label}</span>
      <div className="flex items-center gap-3">
        <div className="w-16 text-right text-sm text-gray-500">
          {Math.round(original * 100)}
        </div>
        <div className="w-24 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden flex">
          <div
            className="h-full bg-gray-400"
            style={{ width: `${original * 100}%` }}
          />
        </div>
        <svg className="w-3 h-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <div className="w-24 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden flex">
          <div
            className={`h-full ${delta > 0 ? 'bg-green-500' : delta < 0 ? 'bg-red-500' : 'bg-gray-400'}`}
            style={{ width: `${enhanced * 100}%` }}
          />
        </div>
        <div className="w-16 text-sm">
          <span className={delta > 0 ? 'text-green-500' : delta < 0 ? 'text-red-500' : 'text-gray-500'}>
            {Math.round(enhanced * 100)}
          </span>
        </div>
      </div>
    </div>
  );
}

// Simple diff view component
function DiffView({
  original,
  enhanced,
}: {
  original: string;
  enhanced: string;
}): React.ReactElement {
  // Simple word-level diff
  const originalWords = original.split(/\s+/);
  const enhancedWords = enhanced.split(/\s+/);

  // Very basic diff - just show added/removed
  // In production, use a proper diff algorithm
  const originalSet = new Set(originalWords);
  const enhancedSet = new Set(enhancedWords);

  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-medium text-red-500 mb-1">Removed / Changed</div>
        <div className="p-3 bg-red-50 dark:bg-red-900/10 rounded-md text-sm text-gray-700 dark:text-gray-300 max-h-32 overflow-y-auto">
          {originalWords.filter(w => !enhancedSet.has(w)).slice(0, 50).join(' ') || 'No significant removals'}
        </div>
      </div>
      <div>
        <div className="text-xs font-medium text-green-500 mb-1">Added / Changed</div>
        <div className="p-3 bg-green-50 dark:bg-green-900/10 rounded-md text-sm text-gray-700 dark:text-gray-300 max-h-32 overflow-y-auto">
          {enhancedWords.filter(w => !originalSet.has(w)).slice(0, 50).join(' ') || 'No significant additions'}
        </div>
      </div>
    </div>
  );
}

export default QualityComparison;
