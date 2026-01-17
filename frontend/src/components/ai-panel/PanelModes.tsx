/**
 * Panel Mode Components (T119-T122)
 * 
 * Different display modes for the AI panel:
 * - Normal: Standard view with actions and responses
 * - Expanded: Full-featured view with history and settings
 * - Lens: Compact, focused view for quick actions
 * - Minimized: Collapsed to just the header bar
 */

import React, { useState, useCallback } from 'react';
import { AIPanelContent } from './AIPanelContent';
import { QualityMetrics } from './QualityMetrics';
import { FeedbackButtons } from './FeedbackButtons';

// ============================================================================
// Types
// ============================================================================

export type PanelMode = 'normal' | 'expanded' | 'lens' | 'minimized';

interface BaseModeProps {
  selectedText?: string;
  onApply?: (text: string) => void;
  onModeChange?: (mode: PanelMode) => void;
  className?: string;
}

interface HistoryItem {
  id: string;
  action: string;
  originalText: string;
  enhancedText: string;
  timestamp: Date;
  feedback?: 'good' | 'ok' | 'poor';
}

// ============================================================================
// Normal Mode (T119)
// ============================================================================

export function NormalMode({
  selectedText,
  onApply,
  onModeChange,
  className = '',
}: BaseModeProps): React.ReactElement {
  return (
    <div className={`flex flex-col h-full ${className}`}>
      <AIPanelContent selectedText={selectedText} onApply={onApply} />
      
      {/* Mode switch hint */}
      <div className="px-3 py-1 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>Normal mode</span>
          <button
            onClick={() => onModeChange?.('expanded')}
            className="hover:text-purple-500 transition-colors"
          >
            Expand →
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Expanded Mode (T120)
// ============================================================================

interface ExpandedModeProps extends BaseModeProps {
  history?: HistoryItem[];
}

export function ExpandedMode({
  selectedText,
  onApply,
  onModeChange,
  history = [],
  className = '',
}: ExpandedModeProps): React.ReactElement {
  const [activeTab, setActiveTab] = useState<'actions' | 'history' | 'settings'>('actions');

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Tab navigation */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
        {(['actions', 'history', 'settings'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`
              flex-1 px-4 py-2 text-sm font-medium transition-colors
              ${
                activeTab === tab
                  ? 'text-purple-600 dark:text-purple-400 border-b-2 border-purple-600 dark:border-purple-400'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }
            `}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'actions' && (
          <AIPanelContent selectedText={selectedText} onApply={onApply} />
        )}

        {activeTab === 'history' && (
          <HistoryTab history={history} />
        )}

        {activeTab === 'settings' && (
          <SettingsTab />
        )}
      </div>

      {/* Mode switch */}
      <div className="px-3 py-1 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>Expanded mode</span>
          <button
            onClick={() => onModeChange?.('normal')}
            className="hover:text-purple-500 transition-colors"
          >
            ← Collapse
          </button>
        </div>
      </div>
    </div>
  );
}

function HistoryTab({ history }: { history: HistoryItem[] }): React.ReactElement {
  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400">
        <svg className="w-12 h-12 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-sm">No history yet</p>
        <p className="text-xs">Your AI interactions will appear here</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-3 space-y-3">
      {history.map((item) => (
        <div
          key={item.id}
          className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-purple-600 dark:text-purple-400 uppercase">
              {item.action}
            </span>
            <span className="text-xs text-gray-400">
              {formatRelativeTime(item.timestamp)}
            </span>
          </div>
          
          <div className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
            {item.enhancedText}
          </div>

          {item.feedback && (
            <div className="mt-2">
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                item.feedback === 'good' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                item.feedback === 'ok' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
              }`}>
                {item.feedback.toUpperCase()}
              </span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function SettingsTab(): React.ReactElement {
  const [autoApply, setAutoApply] = useState(false);
  const [showMetrics, setShowMetrics] = useState(true);
  const [qualityThreshold, setQualityThreshold] = useState(0.7);

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4">
      <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
        Panel Settings
      </h3>

      <div className="space-y-4">
        <label className="flex items-center justify-between">
          <span className="text-sm text-gray-600 dark:text-gray-400">
            Auto-apply high-quality results
          </span>
          <input
            type="checkbox"
            checked={autoApply}
            onChange={(e) => setAutoApply(e.target.checked)}
            className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
          />
        </label>

        <label className="flex items-center justify-between">
          <span className="text-sm text-gray-600 dark:text-gray-400">
            Show quality metrics
          </span>
          <input
            type="checkbox"
            checked={showMetrics}
            onChange={(e) => setShowMetrics(e.target.checked)}
            className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
          />
        </label>

        <div>
          <label className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
            <span>Quality threshold</span>
            <span className="font-mono">{qualityThreshold.toFixed(2)}</span>
          </label>
          <input
            type="range"
            min="0.5"
            max="0.95"
            step="0.05"
            value={qualityThreshold}
            onChange={(e) => setQualityThreshold(parseFloat(e.target.value))}
            className="w-full mt-1"
          />
        </div>
      </div>

      <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
        <button className="w-full px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md">
          Reset to defaults
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// Lens Mode (T121)
// ============================================================================

interface LensModeProps extends BaseModeProps {
  onQuickAction?: (action: string) => void;
}

export function LensMode({
  selectedText,
  onApply,
  onModeChange,
  onQuickAction,
  className = '',
}: LensModeProps): React.ReactElement {
  const quickActions = [
    { id: 'enhance', icon: '✨', label: 'Enhance' },
    { id: 'continue', icon: '📝', label: 'Continue' },
    { id: 'clarity', icon: '💡', label: 'Clarify' },
  ];

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Compact text display */}
      {selectedText && (
        <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
          <div className="text-xs text-gray-400 mb-1">Selected text</div>
          <div className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
            {selectedText}
          </div>
        </div>
      )}

      {/* Quick action buttons */}
      <div className="flex-1 flex items-center justify-center p-3">
        <div className="flex gap-4">
          {quickActions.map((action) => (
            <button
              key={action.id}
              onClick={() => onQuickAction?.(action.id)}
              disabled={!selectedText}
              className={`
                flex flex-col items-center gap-1 p-3 rounded-lg
                transition-colors
                ${
                  selectedText
                    ? 'hover:bg-purple-100 dark:hover:bg-purple-900/30'
                    : 'opacity-50 cursor-not-allowed'
                }
              `}
            >
              <span className="text-2xl">{action.icon}</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {action.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Mode indicator */}
      <div className="px-3 py-1 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>Lens mode</span>
          <button
            onClick={() => onModeChange?.('normal')}
            className="hover:text-purple-500 transition-colors"
          >
            Expand
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Minimized Mode (T122)
// ============================================================================

interface MinimizedModeProps {
  onRestore?: () => void;
  isProcessing?: boolean;
  className?: string;
}

export function MinimizedMode({
  onRestore,
  isProcessing = false,
  className = '',
}: MinimizedModeProps): React.ReactElement {
  return (
    <div
      className={`
        flex items-center justify-between px-3 h-full cursor-pointer
        hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors
        ${className}
      `}
      onClick={onRestore}
    >
      <div className="flex items-center gap-2">
        <span className="text-purple-500">✨</span>
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          AI Panel
        </span>
        {isProcessing && (
          <svg className="w-3 h-3 animate-spin text-purple-500" fill="none" viewBox="0 0 24 24">
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
      </div>

      <svg
        className="w-4 h-4 text-gray-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    </div>
  );
}

// ============================================================================
// Utilities
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  
  return date.toLocaleDateString();
}

export default {
  NormalMode,
  ExpandedMode,
  LensMode,
  MinimizedMode,
};
