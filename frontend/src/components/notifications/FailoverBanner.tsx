/**
 * Failover Banner Component (T114)
 * 
 * Notification banner shown when AI provider failover occurs.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { providerFailover, type FailoverEvent, type FailoverReason } from '@/services/ai/failover';

interface FailoverBannerProps {
  className?: string;
  autoDismissMs?: number;
}

const REASON_MESSAGES: Record<FailoverReason, string> = {
  rate_limit: 'Rate limit exceeded',
  auth_error: 'Authentication failed',
  network_error: 'Network connection issue',
  timeout: 'Request timed out',
  server_error: 'Server error',
  unknown: 'Unknown error',
};

const PROVIDER_NAMES: Record<string, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  local: 'Ollama (Local)',
};

export function FailoverBanner({
  className = '',
  autoDismissMs = 10000,
}: FailoverBannerProps): React.ReactElement | null {
  const [event, setEvent] = useState<FailoverEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const dismiss = useCallback(() => {
    setIsExiting(true);
    setTimeout(() => {
      setIsVisible(false);
      setIsExiting(false);
      setEvent(null);
    }, 300);
  }, []);

  useEffect(() => {
    const unsubscribe = providerFailover.onFailover((failoverEvent) => {
      setEvent(failoverEvent);
      setIsVisible(true);
      setIsExiting(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isVisible || autoDismissMs <= 0) return;

    const timer = setTimeout(dismiss, autoDismissMs);
    return () => clearTimeout(timer);
  }, [isVisible, autoDismissMs, dismiss]);

  if (!isVisible || !event) return null;

  const fromName = PROVIDER_NAMES[event.fromProvider] || event.fromProvider;
  const toName = PROVIDER_NAMES[event.toProvider] || event.toProvider;
  const reasonMessage = REASON_MESSAGES[event.reason];

  return (
    <div
      className={`
        fixed top-4 right-4 z-50 max-w-md w-full
        transform transition-all duration-300
        ${isExiting ? 'opacity-0 translate-x-4' : 'opacity-100 translate-x-0'}
        ${className}
      `}
    >
      <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg shadow-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-yellow-100 dark:bg-yellow-900/50">
          <div className="flex items-center gap-2">
            <svg
              className="w-5 h-5 text-yellow-600 dark:text-yellow-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <span className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
              AI Provider Switched
            </span>
          </div>
          <button
            onClick={dismiss}
            className="text-yellow-600 dark:text-yellow-400 hover:text-yellow-800 dark:hover:text-yellow-200 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-4 py-3">
          <p className="text-sm text-yellow-700 dark:text-yellow-300">
            Switched from <strong>{fromName}</strong> to <strong>{toName}</strong>
          </p>
          <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
            Reason: {reasonMessage}
          </p>
        </div>

        {/* Actions */}
        <div className="px-4 py-2 bg-yellow-100/50 dark:bg-yellow-900/20 border-t border-yellow-200 dark:border-yellow-800">
          <div className="flex items-center justify-between">
            <span className="text-xs text-yellow-600 dark:text-yellow-400">
              {new Date(event.timestamp).toLocaleTimeString()}
            </span>
            <a
              href="/settings/providers"
              className="text-xs text-yellow-700 dark:text-yellow-300 hover:underline"
            >
              Manage providers →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Compact failover indicator for status bars
 */
export function FailoverIndicator(): React.ReactElement | null {
  const [state, setState] = useState(providerFailover.getState());

  useEffect(() => {
    const unsubscribe = providerFailover.onFailover(() => {
      setState(providerFailover.getState());
    });

    return () => unsubscribe();
  }, []);

  if (!state.isFailedOver) return null;

  const providerName = state.currentProvider
    ? PROVIDER_NAMES[state.currentProvider] || state.currentProvider
    : 'Unknown';

  return (
    <div
      className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
      title={`Using backup provider: ${providerName}`}
    >
      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
      </svg>
      <span>Failover: {providerName}</span>
    </div>
  );
}

/**
 * Failover history panel for settings
 */
export function FailoverHistory(): React.ReactElement {
  const [events, setEvents] = useState(providerFailover.getRecentEvents(10));

  useEffect(() => {
    const unsubscribe = providerFailover.onFailover(() => {
      setEvents(providerFailover.getRecentEvents(10));
    });

    return () => unsubscribe();
  }, []);

  if (events.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500 dark:text-gray-400">
        <svg className="w-8 h-8 mx-auto mb-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-sm">No failover events</p>
        <p className="text-xs">All providers are working normally</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
        Recent Failover Events
      </h3>
      {events.map((event, index) => (
        <div
          key={event.timestamp.getTime()}
          className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {PROVIDER_NAMES[event.fromProvider]}
              </span>
              <svg className="w-3 h-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {PROVIDER_NAMES[event.toProvider]}
              </span>
            </div>
            <span className="text-xs text-gray-500">
              {event.timestamp.toLocaleString()}
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {REASON_MESSAGES[event.reason]}
            {event.errorMessage && `: ${event.errorMessage}`}
          </p>
        </div>
      ))}
    </div>
  );
}

export default FailoverBanner;
