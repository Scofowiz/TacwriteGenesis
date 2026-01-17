/**
 * Feedback Buttons Component (T110)
 * 
 * Good/OK/Poor/Decline feedback buttons for AI responses.
 */

import React, { useState, useCallback } from 'react';

export type FeedbackRating = 'good' | 'ok' | 'poor' | 'declined';

interface FeedbackButtonsProps {
  sessionId: string;
  messageId: string;
  onFeedback?: (rating: FeedbackRating, applied: boolean) => void;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
}

interface FeedbackButtonConfig {
  rating: FeedbackRating;
  label: string;
  icon: React.ReactNode;
  activeColor: string;
  hoverColor: string;
}

const FEEDBACK_BUTTONS: FeedbackButtonConfig[] = [
  {
    rating: 'good',
    label: 'Good',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
      </svg>
    ),
    activeColor: 'bg-green-100 text-green-700 border-green-300 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700',
    hoverColor: 'hover:bg-green-50 hover:border-green-200 dark:hover:bg-green-900/20',
  },
  {
    rating: 'ok',
    label: 'OK',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    activeColor: 'bg-yellow-100 text-yellow-700 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-700',
    hoverColor: 'hover:bg-yellow-50 hover:border-yellow-200 dark:hover:bg-yellow-900/20',
  },
  {
    rating: 'poor',
    label: 'Poor',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
      </svg>
    ),
    activeColor: 'bg-red-100 text-red-700 border-red-300 dark:bg-red-900/30 dark:text-red-400 dark:border-red-700',
    hoverColor: 'hover:bg-red-50 hover:border-red-200 dark:hover:bg-red-900/20',
  },
  {
    rating: 'declined',
    label: 'Decline',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
      </svg>
    ),
    activeColor: 'bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600',
    hoverColor: 'hover:bg-gray-50 hover:border-gray-200 dark:hover:bg-gray-700/50',
  },
];

export function FeedbackButtons({
  sessionId,
  messageId,
  onFeedback,
  disabled = false,
  compact = false,
  className = '',
}: FeedbackButtonsProps): React.ReactElement {
  const [selectedRating, setSelectedRating] = useState<FeedbackRating | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFeedback = useCallback(async (rating: FeedbackRating) => {
    if (disabled || isSubmitting) return;

    setIsSubmitting(true);
    setSelectedRating(rating);

    try {
      // Submit feedback to API
      const response = await fetch(`/api/ai/feedback/${sessionId}/${messageId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          feedback: rating,
          applied: rating !== 'declined',
        }),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to submit feedback');
      }

      onFeedback?.(rating, rating !== 'declined');
    } catch (error) {
      console.error('Feedback submission failed:', error);
      setSelectedRating(null);
    } finally {
      setIsSubmitting(false);
    }
  }, [sessionId, messageId, disabled, isSubmitting, onFeedback]);

  if (compact) {
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        {FEEDBACK_BUTTONS.map((btn) => (
          <button
            key={btn.rating}
            onClick={() => handleFeedback(btn.rating)}
            disabled={disabled || isSubmitting || selectedRating !== null}
            className={`p-1.5 rounded transition-colors ${
              selectedRating === btn.rating
                ? btn.activeColor
                : selectedRating !== null
                ? 'opacity-30 cursor-not-allowed'
                : `text-gray-400 ${btn.hoverColor}`
            }`}
            title={btn.label}
          >
            {btn.icon}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={`${className}`}>
      <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
        How was this response?
      </div>
      <div className="flex items-center gap-2">
        {FEEDBACK_BUTTONS.map((btn) => (
          <button
            key={btn.rating}
            onClick={() => handleFeedback(btn.rating)}
            disabled={disabled || isSubmitting || selectedRating !== null}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-sm border rounded-md transition-all ${
              selectedRating === btn.rating
                ? btn.activeColor
                : selectedRating !== null
                ? 'opacity-30 cursor-not-allowed border-gray-200 dark:border-gray-700'
                : `border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 ${btn.hoverColor}`
            }`}
          >
            {btn.icon}
            {btn.label}
          </button>
        ))}
      </div>
      {selectedRating && (
        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          Thanks for your feedback!
        </div>
      )}
    </div>
  );
}

/**
 * Inline feedback indicator for already-rated messages
 */
export function FeedbackIndicator({
  rating,
}: {
  rating: FeedbackRating;
}): React.ReactElement {
  const config = FEEDBACK_BUTTONS.find((b) => b.rating === rating);

  if (!config) return <></>;

  return (
    <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs ${config.activeColor}`}>
      {config.icon}
      <span>{config.label}</span>
    </div>
  );
}

export default FeedbackButtons;
