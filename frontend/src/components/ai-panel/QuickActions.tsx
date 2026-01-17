/**
 * Quick Actions Tab Component (T124)
 * 
 * Provides a grid of quick action buttons for common AI operations.
 * Supports keyboard navigation and context-aware actions.
 */

import React, { useState, useCallback, useMemo } from 'react';
import { ActionButton, ActionConfig } from './ActionButton';
import { useQuickAction } from '@/hooks/useQuickAction';

interface QuickActionsProps {
  selectedText?: string;
  contextType?: 'narrative' | 'dialogue' | 'description' | 'general';
  onActionComplete?: (action: string, result: string) => void;
  onApply?: (text: string) => void;
  className?: string;
}

const BASE_ACTIONS: ActionConfig[] = [
  {
    id: 'enhance',
    label: 'Enhance',
    icon: '✨',
    description: 'Improve writing quality and flow',
    shortcut: 'E',
    category: 'improve',
  },
  {
    id: 'continue',
    label: 'Continue',
    icon: '📝',
    description: 'Continue writing naturally',
    shortcut: 'C',
    category: 'generate',
  },
  {
    id: 'clarity',
    label: 'Clarify',
    icon: '💡',
    description: 'Simplify and clarify text',
    shortcut: 'L',
    category: 'improve',
  },
  {
    id: 'confidence',
    label: 'Confidence',
    icon: '💪',
    description: 'Remove hedging language',
    shortcut: 'F',
    category: 'improve',
  },
  {
    id: 'dialogue',
    label: 'Dialogue',
    icon: '💬',
    description: 'Improve dialogue quality',
    shortcut: 'D',
    category: 'improve',
  },
  {
    id: 'expand',
    label: 'Expand',
    icon: '📖',
    description: 'Add more detail and depth',
    shortcut: 'X',
    category: 'generate',
  },
  {
    id: 'condense',
    label: 'Condense',
    icon: '🔍',
    description: 'Make more concise',
    shortcut: 'K',
    category: 'improve',
  },
  {
    id: 'tone',
    label: 'Adjust Tone',
    icon: '🎭',
    description: 'Change emotional tone',
    shortcut: 'T',
    category: 'transform',
  },
];

const CONTEXT_ACTIONS: Record<string, ActionConfig[]> = {
  narrative: [
    {
      id: 'pacing',
      label: 'Pacing',
      icon: '⏱️',
      description: 'Adjust narrative pacing',
      shortcut: 'P',
      category: 'narrative',
    },
    {
      id: 'tension',
      label: 'Tension',
      icon: '⚡',
      description: 'Increase dramatic tension',
      shortcut: 'N',
      category: 'narrative',
    },
  ],
  dialogue: [
    {
      id: 'voice',
      label: 'Character Voice',
      icon: '🗣️',
      description: 'Strengthen character voice',
      shortcut: 'V',
      category: 'dialogue',
    },
    {
      id: 'subtext',
      label: 'Subtext',
      icon: '🎭',
      description: 'Add subtext and nuance',
      shortcut: 'S',
      category: 'dialogue',
    },
  ],
  description: [
    {
      id: 'sensory',
      label: 'Sensory',
      icon: '👁️',
      description: 'Add sensory details',
      shortcut: 'S',
      category: 'description',
    },
    {
      id: 'atmosphere',
      label: 'Atmosphere',
      icon: '🌙',
      description: 'Enhance atmosphere',
      shortcut: 'A',
      category: 'description',
    },
  ],
};

export function QuickActions({
  selectedText = '',
  contextType = 'general',
  onActionComplete,
  onApply,
  className = '',
}: QuickActionsProps): React.ReactElement {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  
  const { executeAction, isLoading, error, result } = useQuickAction({
    onComplete: (action, resultText) => {
      onActionComplete?.(action, resultText);
    },
  });

  // Combine base actions with context-specific actions
  const actions = useMemo(() => {
    const contextActions = CONTEXT_ACTIONS[contextType] || [];
    return [...BASE_ACTIONS, ...contextActions];
  }, [contextType]);

  // Filter by category if one is selected
  const filteredActions = useMemo(() => {
    if (!activeCategory) return actions;
    return actions.filter((a) => a.category === activeCategory);
  }, [actions, activeCategory]);

  // Get unique categories
  const categories = useMemo(() => {
    const cats = new Set(actions.map((a) => a.category).filter(Boolean));
    return Array.from(cats);
  }, [actions]);

  const handleActionClick = useCallback(
    async (actionId: string) => {
      if (!selectedText.trim()) return;
      
      const resultText = await executeAction(actionId, selectedText);
      if (resultText && onApply) {
        // Don't auto-apply, let user decide
      }
    },
    [executeAction, selectedText, onApply]
  );

  const handleApplyResult = useCallback(() => {
    if (result && onApply) {
      onApply(result);
    }
  }, [result, onApply]);

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Category filter */}
      {categories.length > 1 && (
        <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => setActiveCategory(null)}
              className={`
                px-2 py-0.5 text-xs rounded-full transition-colors
                ${
                  !activeCategory
                    ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'
                    : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
                }
              `}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`
                  px-2 py-0.5 text-xs rounded-full capitalize transition-colors
                  ${
                    activeCategory === cat
                      ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'
                      : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
                  }
                `}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Action grid */}
      <div className="flex-1 overflow-y-auto p-3">
        {!selectedText.trim() ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <svg className="w-12 h-12 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
            <p className="text-sm">Select some text to use quick actions</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {filteredActions.map((action) => (
              <ActionButton
                key={action.id}
                config={action}
                onClick={() => handleActionClick(action.id)}
                isLoading={isLoading === action.id}
                disabled={isLoading !== null}
              />
            ))}
          </div>
        )}

        {/* Result display */}
        {result && (
          <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-green-600 dark:text-green-400">
                Result
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    // Clear result
                  }}
                  className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                >
                  Dismiss
                </button>
                <button
                  onClick={handleApplyResult}
                  className="text-xs text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300"
                >
                  Apply
                </button>
              </div>
            </div>
            <div className="text-sm text-gray-700 dark:text-gray-300">
              {result}
            </div>
          </div>
        )}

        {/* Error display */}
        {error && (
          <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg">
            <div className="text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-3 py-2 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>
            {selectedText ? `${selectedText.length} characters selected` : 'No selection'}
          </span>
          <span>Press shortcut key for quick access</span>
        </div>
      </div>
    </div>
  );
}

export default QuickActions;
