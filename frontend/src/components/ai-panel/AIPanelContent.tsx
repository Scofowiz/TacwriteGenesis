/**
 * AI Panel Content Component (T118)
 * 
 * Main content component for the floating AI panel.
 * Provides action buttons, input, and response display.
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useAIStore } from '@/stores/ai-store';
import { QualityMetrics } from './QualityMetrics';
import { QualityComparison } from './QualityComparison';
import { FeedbackButtons } from './FeedbackButtons';

type AIAction = 'enhance' | 'continue' | 'clarity' | 'confidence' | 'dialogue';

interface AIActionConfig {
  id: AIAction;
  label: string;
  icon: React.ReactNode;
  description: string;
  shortcut: string;
}

const AI_ACTIONS: AIActionConfig[] = [
  {
    id: 'enhance',
    label: 'Enhance',
    icon: '✨',
    description: 'Improve writing quality',
    shortcut: 'Ctrl+Shift+E',
  },
  {
    id: 'continue',
    label: 'Continue',
    icon: '📝',
    description: 'Continue writing',
    shortcut: 'Ctrl+Shift+C',
  },
  {
    id: 'clarity',
    label: 'Clarify',
    icon: '💡',
    description: 'Improve clarity',
    shortcut: 'Ctrl+Shift+L',
  },
  {
    id: 'confidence',
    label: 'Confidence',
    icon: '💪',
    description: 'Remove hedging language',
    shortcut: 'Ctrl+Shift+F',
  },
  {
    id: 'dialogue',
    label: 'Dialogue',
    icon: '💬',
    description: 'Improve dialogue',
    shortcut: 'Ctrl+Shift+D',
  },
];

interface AIPanelContentProps {
  selectedText?: string;
  onApply?: (text: string) => void;
  className?: string;
}

interface AIResponse {
  id: string;
  sessionId: string;
  originalText: string;
  enhancedText: string;
  action: AIAction;
  metrics?: {
    original: any;
    enhanced: any;
  };
  isStreaming: boolean;
}

export function AIPanelContent({
  selectedText = '',
  onApply,
  className = '',
}: AIPanelContentProps): React.ReactElement {
  const [inputText, setInputText] = useState(selectedText);
  const [selectedAction, setSelectedAction] = useState<AIAction | null>(null);
  const [response, setResponse] = useState<AIResponse | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const { provider, isConfigured } = useAIStore();

  // Update input when selected text changes
  useEffect(() => {
    if (selectedText) {
      setInputText(selectedText);
    }
  }, [selectedText]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleActionClick = useCallback(async (action: AIAction) => {
    if (!inputText.trim() || isProcessing) return;

    setSelectedAction(action);
    setIsProcessing(true);
    setError(null);

    // Create abort controller for cancellation
    abortControllerRef.current = new AbortController();

    try {
      const res = await fetch('/api/ai/enhance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: inputText,
          action,
          stream: true,
        }),
        signal: abortControllerRef.current.signal,
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error(`AI request failed: ${res.statusText}`);
      }

      const data = res.headers.get('Content-Type')?.includes('text/event-stream')
        ? await handleStreamResponse(res, action)
        : await res.json();

      setResponse({
        id: data.message_id || Date.now().toString(),
        sessionId: data.session_id || '',
        originalText: inputText,
        enhancedText: data.enhanced_text || data.text || '',
        action,
        metrics: data.metrics,
        isStreaming: false,
      });
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        // Request was cancelled
        return;
      }
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsProcessing(false);
    }
  }, [inputText, isProcessing]);

  const handleStreamResponse = async (res: Response, action: AIAction): Promise<any> => {
    const reader = res.body?.getReader();
    if (!reader) throw new Error('No reader available');

    const decoder = new TextDecoder();
    let fullText = '';
    let sessionId = '';
    let messageId = '';

    setResponse({
      id: Date.now().toString(),
      sessionId: '',
      originalText: inputText,
      enhancedText: '',
      action,
      isStreaming: true,
    });

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            
            if (data.type === 'session_start') {
              sessionId = data.session_id;
              messageId = data.message_id;
            } else if (data.type === 'content') {
              fullText += data.text;
              setResponse((prev) =>
                prev
                  ? { ...prev, enhancedText: fullText, sessionId, id: messageId }
                  : null
              );
            } else if (data.type === 'complete') {
              return {
                text: fullText,
                session_id: sessionId,
                message_id: messageId,
                metrics: data.metrics,
              };
            }
          } catch {}
        }
      }
    }

    return { text: fullText, session_id: sessionId, message_id: messageId };
  };

  const handleCancel = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsProcessing(false);
  }, []);

  const handleApply = useCallback(() => {
    if (response?.enhancedText && onApply) {
      onApply(response.enhancedText);
      setResponse(null);
      setInputText('');
    }
  }, [response, onApply]);

  const handleReject = useCallback(() => {
    setResponse(null);
    setSelectedAction(null);
  }, []);

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Action Buttons */}
      <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
        <div className="flex flex-wrap gap-1">
          {AI_ACTIONS.map((action) => (
            <button
              key={action.id}
              onClick={() => handleActionClick(action.id)}
              disabled={isProcessing || !inputText.trim()}
              className={`
                flex items-center gap-1 px-2 py-1 text-xs rounded-md
                transition-colors
                ${
                  selectedAction === action.id
                    ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
                }
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
              title={`${action.description} (${action.shortcut})`}
            >
              <span>{action.icon}</span>
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Input Area */}
      <div className="flex-1 flex flex-col min-h-0">
        {!response ? (
          <div className="flex-1 p-3">
            <textarea
              ref={inputRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Select text in your document or paste here..."
              className="w-full h-full resize-none border-0 focus:ring-0 text-sm text-gray-700 dark:text-gray-300 bg-transparent placeholder-gray-400"
              disabled={isProcessing}
            />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3">
            {/* Show comparison if we have metrics */}
            {response.metrics ? (
              <QualityComparison
                originalText={response.originalText}
                enhancedText={response.enhancedText}
                originalMetrics={response.metrics.original}
                enhancedMetrics={response.metrics.enhanced}
                onAccept={handleApply}
                onReject={handleReject}
              />
            ) : (
              <div className="space-y-3">
                {/* Original */}
                <div>
                  <div className="text-xs font-medium text-gray-500 mb-1">Original</div>
                  <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded text-sm text-gray-600 dark:text-gray-400">
                    {response.originalText}
                  </div>
                </div>

                {/* Enhanced */}
                <div>
                  <div className="text-xs font-medium text-green-600 dark:text-green-400 mb-1">
                    Enhanced
                    {response.isStreaming && (
                      <span className="ml-2 inline-flex">
                        <span className="animate-pulse">●</span>
                      </span>
                    )}
                  </div>
                  <div className="p-2 bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded text-sm text-gray-700 dark:text-gray-300">
                    {response.enhancedText || (
                      <span className="text-gray-400">Generating...</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Feedback */}
            {response && !response.isStreaming && !response.metrics && (
              <div className="mt-4">
                <FeedbackButtons
                  sessionId={response.sessionId}
                  messageId={response.id}
                  compact
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-3 py-2 border-t border-gray-200 dark:border-gray-700">
        {isProcessing ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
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
              <span>Processing...</span>
            </div>
            <button
              onClick={handleCancel}
              className="text-sm text-red-500 hover:text-red-600"
            >
              Cancel
            </button>
          </div>
        ) : response && !response.metrics ? (
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={handleReject}
              className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md"
            >
              Discard
            </button>
            <button
              onClick={handleApply}
              className="px-3 py-1.5 text-sm bg-purple-600 text-white hover:bg-purple-700 rounded-md"
            >
              Apply
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">
              {isConfigured ? `Using ${provider}` : 'No AI provider configured'}
            </span>
            <span className="text-xs text-gray-400">
              Press Ctrl+Shift+A for quick access
            </span>
          </div>
        )}

        {error && (
          <div className="mt-2 p-2 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

export default AIPanelContent;
