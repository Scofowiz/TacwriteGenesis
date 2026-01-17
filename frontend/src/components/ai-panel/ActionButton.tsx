/**
 * Action Button Component (T125)
 * 
 * Reusable button component for AI actions.
 * Supports loading state, keyboard shortcuts, and tooltips.
 */

import React, { useCallback, useEffect, useRef } from 'react';

export interface ActionConfig {
  id: string;
  label: string;
  icon: string | React.ReactNode;
  description: string;
  shortcut?: string;
  category?: string;
}

interface ActionButtonProps {
  config: ActionConfig;
  onClick: () => void;
  isLoading?: boolean;
  disabled?: boolean;
  variant?: 'default' | 'compact' | 'large';
  showShortcut?: boolean;
  className?: string;
}

export function ActionButton({
  config,
  onClick,
  isLoading = false,
  disabled = false,
  variant = 'default',
  showShortcut = true,
  className = '',
}: ActionButtonProps): React.ReactElement {
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Handle keyboard shortcut
  useEffect(() => {
    if (!config.shortcut || disabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Only trigger if no modifier keys except Shift
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      
      if (e.key.toLowerCase() === config.shortcut?.toLowerCase()) {
        // Check if we're not in an input field
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
          return;
        }

        e.preventDefault();
        buttonRef.current?.click();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [config.shortcut, disabled]);

  const handleClick = useCallback(() => {
    if (!isLoading && !disabled) {
      onClick();
    }
  }, [onClick, isLoading, disabled]);

  if (variant === 'compact') {
    return (
      <button
        ref={buttonRef}
        onClick={handleClick}
        disabled={disabled || isLoading}
        className={`
          flex items-center gap-1 px-2 py-1 text-xs rounded
          transition-colors
          ${
            isLoading
              ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'
              : disabled
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-800 dark:text-gray-500'
              : 'bg-gray-100 text-gray-600 hover:bg-purple-100 hover:text-purple-600 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-purple-900/30 dark:hover:text-purple-400'
          }
          ${className}
        `}
        title={`${config.description}${config.shortcut ? ` (${config.shortcut})` : ''}`}
      >
        {isLoading ? (
          <LoadingSpinner size="xs" />
        ) : (
          <span>{config.icon}</span>
        )}
        <span>{config.label}</span>
      </button>
    );
  }

  if (variant === 'large') {
    return (
      <button
        ref={buttonRef}
        onClick={handleClick}
        disabled={disabled || isLoading}
        className={`
          flex flex-col items-center gap-2 p-4 rounded-lg
          transition-colors border
          ${
            isLoading
              ? 'bg-purple-50 border-purple-200 dark:bg-purple-900/20 dark:border-purple-800'
              : disabled
              ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed dark:bg-gray-800 dark:border-gray-700 dark:text-gray-500'
              : 'bg-white border-gray-200 hover:border-purple-300 hover:bg-purple-50 dark:bg-gray-800 dark:border-gray-700 dark:hover:border-purple-600 dark:hover:bg-purple-900/20'
          }
          ${className}
        `}
      >
        {isLoading ? (
          <LoadingSpinner size="lg" />
        ) : (
          <span className="text-3xl">{config.icon}</span>
        )}
        <span className="font-medium text-gray-700 dark:text-gray-300">
          {config.label}
        </span>
        <span className="text-xs text-gray-400 text-center">
          {config.description}
        </span>
        {showShortcut && config.shortcut && (
          <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded">
            {config.shortcut}
          </span>
        )}
      </button>
    );
  }

  // Default variant
  return (
    <button
      ref={buttonRef}
      onClick={handleClick}
      disabled={disabled || isLoading}
      className={`
        flex flex-col items-center gap-1 p-3 rounded-lg
        transition-colors border
        ${
          isLoading
            ? 'bg-purple-50 border-purple-200 dark:bg-purple-900/20 dark:border-purple-800'
            : disabled
            ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed dark:bg-gray-800 dark:border-gray-700 dark:text-gray-500'
            : 'bg-white border-gray-200 hover:border-purple-300 hover:bg-purple-50 dark:bg-gray-800 dark:border-gray-700 dark:hover:border-purple-600 dark:hover:bg-purple-900/20'
        }
        ${className}
      `}
      title={config.description}
    >
      <div className="flex items-center justify-center w-8 h-8">
        {isLoading ? (
          <LoadingSpinner size="md" />
        ) : (
          <span className="text-xl">{config.icon}</span>
        )}
      </div>
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {config.label}
      </span>
      {showShortcut && config.shortcut && (
        <span className="text-[10px] text-gray-400 uppercase">
          {config.shortcut}
        </span>
      )}
    </button>
  );
}

interface LoadingSpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

function LoadingSpinner({ size = 'md', className = '' }: LoadingSpinnerProps): React.ReactElement {
  const sizeClasses = {
    xs: 'w-3 h-3',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-8 h-8',
  };

  return (
    <svg
      className={`animate-spin text-purple-500 ${sizeClasses[size]} ${className}`}
      fill="none"
      viewBox="0 0 24 24"
    >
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
  );
}

/**
 * Action Button Group - For rendering multiple actions in a consistent layout
 */
interface ActionButtonGroupProps {
  actions: ActionConfig[];
  onAction: (actionId: string) => void;
  loadingAction?: string | null;
  disabled?: boolean;
  variant?: 'default' | 'compact' | 'large';
  columns?: 2 | 3 | 4;
  className?: string;
}

export function ActionButtonGroup({
  actions,
  onAction,
  loadingAction = null,
  disabled = false,
  variant = 'default',
  columns = 3,
  className = '',
}: ActionButtonGroupProps): React.ReactElement {
  const gridCols = {
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
  };

  return (
    <div className={`grid ${gridCols[columns]} gap-2 ${className}`}>
      {actions.map((action) => (
        <ActionButton
          key={action.id}
          config={action}
          onClick={() => onAction(action.id)}
          isLoading={loadingAction === action.id}
          disabled={disabled || loadingAction !== null}
          variant={variant}
        />
      ))}
    </div>
  );
}

export default ActionButton;
