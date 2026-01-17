/**
 * Stage Review Card (T166)
 * 
 * Component for reviewing and providing feedback on ending stages.
 */

import React, { useState } from 'react';
import type { EndingStage, EndingStageFeedback } from './types';

interface StageReviewCardProps {
  stage: EndingStage;
  onApprove: () => void;
  onRequestRevision: (feedback: EndingStageFeedback) => void;
  onRegenerate: () => void;
  isLoading?: boolean;
  showFullContent?: boolean;
}

export const StageReviewCard: React.FC<StageReviewCardProps> = ({
  stage,
  onApprove,
  onRequestRevision,
  onRegenerate,
  isLoading = false,
  showFullContent = false,
}) => {
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [rating, setRating] = useState<number>(4);
  const [keepElements, setKeepElements] = useState('');
  const [changeElements, setChangeElements] = useState('');
  const [notes, setNotes] = useState('');
  const [contentExpanded, setContentExpanded] = useState(showFullContent);
  
  const handleSubmitFeedback = () => {
    const feedback: EndingStageFeedback = {
      rating,
      keepElements: keepElements.split('\n').filter(s => s.trim()),
      changeElements: changeElements.split('\n').filter(s => s.trim()),
      notes: notes.trim() || undefined,
      requestRevision: true,
    };
    
    onRequestRevision(feedback);
    setShowFeedbackForm(false);
  };
  
  return (
    <div className="stage-review-card bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900">
        <div>
          <h4 className="font-semibold text-gray-900 dark:text-gray-100">
            {stage.name}
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {stage.description}
          </p>
        </div>
        <StatusBadge status={stage.status} />
      </div>
      
      {/* Content Preview */}
      {stage.content && (
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className={`relative ${!contentExpanded ? 'max-h-40 overflow-hidden' : ''}`}>
            <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
              {stage.content}
            </p>
            
            {!contentExpanded && stage.content.length > 500 && (
              <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-white dark:from-gray-800 to-transparent" />
            )}
          </div>
          
          {stage.content.length > 500 && (
            <button
              onClick={() => setContentExpanded(!contentExpanded)}
              className="mt-2 text-sm text-blue-500 hover:text-blue-600"
            >
              {contentExpanded ? 'Show less' : 'Show more'}
            </button>
          )}
          
          {/* Stats */}
          <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 dark:text-gray-400">
            <span>📝 {stage.wordCount} words</span>
            {stage.qualityScore && (
              <span>
                ⭐ {Math.round(stage.qualityScore * 100)}% quality
              </span>
            )}
          </div>
        </div>
      )}
      
      {/* Feedback Form */}
      {showFeedbackForm && (
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 space-y-4">
          <h5 className="font-medium text-gray-800 dark:text-gray-200">
            Provide Feedback
          </h5>
          
          {/* Rating */}
          <div>
            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
              Rating
            </label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  onClick={() => setRating(n)}
                  className={`w-8 h-8 rounded ${n <= rating ? 'bg-yellow-400 text-white' : 'bg-gray-200 dark:bg-gray-700'}`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
          
          {/* Keep Elements */}
          <div>
            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
              What to Keep (one per line)
            </label>
            <textarea
              value={keepElements}
              onChange={e => setKeepElements(e.target.value)}
              placeholder="e.g., The emotional tension&#10;The dialogue between characters"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
              rows={3}
            />
          </div>
          
          {/* Change Elements */}
          <div>
            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
              What to Change (one per line)
            </label>
            <textarea
              value={changeElements}
              onChange={e => setChangeElements(e.target.value)}
              placeholder="e.g., Slow down the pacing&#10;Add more sensory details"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
              rows={3}
            />
          </div>
          
          {/* Notes */}
          <div>
            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
              Additional Notes
            </label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Any other feedback..."
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
              rows={2}
            />
          </div>
          
          {/* Feedback Actions */}
          <div className="flex gap-2">
            <button
              onClick={handleSubmitFeedback}
              className="flex-1 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
            >
              Request Revision
            </button>
            <button
              onClick={() => setShowFeedbackForm(false)}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      
      {/* Actions */}
      {stage.content && stage.status !== 'approved' && !showFeedbackForm && (
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex gap-2">
          <button
            onClick={onApprove}
            disabled={isLoading}
            className="flex-1 py-2.5 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            ✓ Approve
          </button>
          <button
            onClick={() => setShowFeedbackForm(true)}
            disabled={isLoading}
            className="flex-1 py-2.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            💬 Feedback
          </button>
          <button
            onClick={onRegenerate}
            disabled={isLoading}
            className="px-4 py-2.5 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50"
          >
            ↻
          </button>
        </div>
      )}
      
      {/* Approved State */}
      {stage.status === 'approved' && (
        <div className="p-4 border-t border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 text-center">
          <span className="text-green-700 dark:text-green-300 font-medium">
            ✓ Approved
          </span>
        </div>
      )}
      
      {/* Previous Feedback Display */}
      {stage.userFeedback && (
        <div className="px-4 pb-4">
          <details className="text-xs text-gray-500">
            <summary className="cursor-pointer hover:text-gray-700 dark:hover:text-gray-300">
              Previous feedback
            </summary>
            <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-900 rounded">
              {stage.userFeedback.rating && (
                <div>Rating: {'★'.repeat(stage.userFeedback.rating)}</div>
              )}
              {stage.userFeedback.keepElements.length > 0 && (
                <div>Keep: {stage.userFeedback.keepElements.join(', ')}</div>
              )}
              {stage.userFeedback.changeElements.length > 0 && (
                <div>Change: {stage.userFeedback.changeElements.join(', ')}</div>
              )}
              {stage.userFeedback.notes && (
                <div>Notes: {stage.userFeedback.notes}</div>
              )}
            </div>
          </details>
        </div>
      )}
    </div>
  );
};

const StatusBadge: React.FC<{ status: EndingStage['status'] }> = ({ status }) => {
  const styles = {
    pending: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
    generating: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
    completed: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
    'needs-revision': 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
    approved: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  };
  
  const labels = {
    pending: 'Pending',
    generating: 'Generating...',
    completed: 'Review',
    'needs-revision': 'Revising',
    approved: 'Approved',
  };
  
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
      {status === 'generating' && (
        <span className="inline-block w-2 h-2 mr-1 bg-current rounded-full animate-pulse" />
      )}
      {labels[status]}
    </span>
  );
};

export default StageReviewCard;
