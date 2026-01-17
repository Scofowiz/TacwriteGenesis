/**
 * Quality Metrics Component (T108)
 * 
 * Displays quality metrics for AI-generated content.
 */

import React from 'react';

export interface QualityMetricsData {
  overall_score: number;
  clarity_score: number;
  coherence_score: number;
  engagement_score: number;
  readability_score: number;
  style_score: number;
  word_count: number;
  sentence_count: number;
  avg_sentence_length: number;
  flesch_reading_ease: number;
  repetition_rate: number;
  improvement_delta: number;
}

interface QualityMetricsProps {
  metrics: QualityMetricsData;
  showDetails?: boolean;
  compact?: boolean;
  className?: string;
}

function getScoreColor(score: number): string {
  if (score >= 0.8) return 'text-green-500';
  if (score >= 0.6) return 'text-yellow-500';
  if (score >= 0.4) return 'text-orange-500';
  return 'text-red-500';
}

function getScoreBackground(score: number): string {
  if (score >= 0.8) return 'bg-green-500';
  if (score >= 0.6) return 'bg-yellow-500';
  if (score >= 0.4) return 'bg-orange-500';
  return 'bg-red-500';
}

function getScoreLabel(score: number): string {
  if (score >= 0.9) return 'Excellent';
  if (score >= 0.8) return 'Great';
  if (score >= 0.7) return 'Good';
  if (score >= 0.6) return 'Fair';
  if (score >= 0.5) return 'Needs Work';
  return 'Poor';
}

function getFleschLabel(score: number): string {
  if (score >= 90) return 'Very Easy';
  if (score >= 80) return 'Easy';
  if (score >= 70) return 'Fairly Easy';
  if (score >= 60) return 'Standard';
  if (score >= 50) return 'Fairly Difficult';
  if (score >= 30) return 'Difficult';
  return 'Very Difficult';
}

export function QualityMetrics({
  metrics,
  showDetails = true,
  compact = false,
  className = '',
}: QualityMetricsProps): React.ReactElement {
  const overallPercent = Math.round(metrics.overall_score * 100);

  if (compact) {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <div className="flex items-center gap-2">
          <span className={`text-lg font-bold ${getScoreColor(metrics.overall_score)}`}>
            {overallPercent}
          </span>
          <span className="text-xs text-gray-400">/ 100</span>
        </div>
        {metrics.improvement_delta !== 0 && (
          <span
            className={`text-xs font-medium ${
              metrics.improvement_delta > 0 ? 'text-green-500' : 'text-red-500'
            }`}
          >
            {metrics.improvement_delta > 0 ? '+' : ''}
            {Math.round(metrics.improvement_delta * 100)}%
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 ${className}`}>
      {/* Overall Score */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Quality Score
          </span>
          <span className="text-xs text-gray-500">
            {getScoreLabel(metrics.overall_score)}
          </span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${getScoreBackground(metrics.overall_score)}`}
                style={{ width: `${overallPercent}%` }}
              />
            </div>
          </div>
          <span className={`text-2xl font-bold ${getScoreColor(metrics.overall_score)}`}>
            {overallPercent}
          </span>
        </div>

        {metrics.improvement_delta !== 0 && (
          <div className="mt-2 flex items-center gap-2">
            {metrics.improvement_delta > 0 ? (
              <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            ) : (
              <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
              </svg>
            )}
            <span
              className={`text-sm font-medium ${
                metrics.improvement_delta > 0 ? 'text-green-500' : 'text-red-500'
              }`}
            >
              {metrics.improvement_delta > 0 ? '+' : ''}
              {Math.round(metrics.improvement_delta * 100)}% from original
            </span>
          </div>
        )}
      </div>

      {/* Detailed Metrics */}
      {showDetails && (
        <div className="p-4">
          <div className="grid grid-cols-2 gap-4">
            <MetricBar
              label="Clarity"
              value={metrics.clarity_score}
              icon="💡"
            />
            <MetricBar
              label="Coherence"
              value={metrics.coherence_score}
              icon="🔗"
            />
            <MetricBar
              label="Engagement"
              value={metrics.engagement_score}
              icon="✨"
            />
            <MetricBar
              label="Readability"
              value={metrics.readability_score}
              icon="📖"
            />
            <MetricBar
              label="Style"
              value={metrics.style_score}
              icon="🎨"
            />
          </div>

          {/* Stats */}
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-lg font-semibold text-gray-900 dark:text-white">
                  {metrics.word_count}
                </div>
                <div className="text-xs text-gray-500">Words</div>
              </div>
              <div>
                <div className="text-lg font-semibold text-gray-900 dark:text-white">
                  {metrics.sentence_count}
                </div>
                <div className="text-xs text-gray-500">Sentences</div>
              </div>
              <div>
                <div className="text-lg font-semibold text-gray-900 dark:text-white">
                  {metrics.avg_sentence_length.toFixed(1)}
                </div>
                <div className="text-xs text-gray-500">Avg Length</div>
              </div>
            </div>
          </div>

          {/* Flesch Reading Ease */}
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Flesch Reading Ease
              </span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {metrics.flesch_reading_ease.toFixed(0)} - {getFleschLabel(metrics.flesch_reading_ease)}
              </span>
            </div>
            <div className="mt-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full"
                style={{ width: `${Math.min(100, metrics.flesch_reading_ease)}%` }}
              />
            </div>
          </div>

          {/* Repetition Warning */}
          {metrics.repetition_rate > 0.1 && (
            <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span className="text-sm text-yellow-700 dark:text-yellow-300">
                  High word repetition detected ({Math.round(metrics.repetition_rate * 100)}%)
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Helper component for individual metric bars
function MetricBar({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: string;
}): React.ReactElement {
  const percent = Math.round(value * 100);

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1">
          <span>{icon}</span>
          {label}
        </span>
        <span className={`text-xs font-medium ${getScoreColor(value)}`}>
          {percent}
        </span>
      </div>
      <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${getScoreBackground(value)}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export default QualityMetrics;
