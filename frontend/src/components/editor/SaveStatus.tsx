/**
 * Save status indicator component.
 * T082: Create save status indicator
 */

import React, { useMemo } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { type SaveState, formatLastSaved } from '../../hooks/useSaveStatus';

interface SaveStatusProps {
  state: SaveState;
  lastSavedAt: Date | null;
  error?: Error | null;
  pendingChanges?: number;
  onRetry?: () => void;
  className?: string;
  showDetails?: boolean;
}

export const SaveStatus: React.FC<SaveStatusProps> = ({
  state,
  lastSavedAt,
  error,
  pendingChanges = 0,
  onRetry,
  className = '',
  showDetails = false,
}) => {
  const statusConfig = useMemo(() => {
    switch (state) {
      case 'saving':
        return {
          icon: <Loader2 className="w-4 h-4 animate-spin" />,
          text: 'Saving...',
          color: 'text-blue-600',
          bgColor: 'bg-blue-50',
        };
      case 'saved':
        return {
          icon: <Check className="w-4 h-4" />,
          text: 'Saved',
          color: 'text-green-600',
          bgColor: 'bg-green-50',
        };
      case 'error':
        return {
          icon: <AlertCircle className="w-4 h-4" />,
          text: 'Save failed',
          color: 'text-red-600',
          bgColor: 'bg-red-50',
        };
      case 'offline':
        return {
          icon: <CloudOff className="w-4 h-4" />,
          text: 'Offline',
          color: 'text-amber-600',
          bgColor: 'bg-amber-50',
        };
      case 'idle':
      default:
        return {
          icon: <Cloud className="w-4 h-4" />,
          text: pendingChanges > 0 ? 'Unsaved changes' : 'All changes saved',
          color: pendingChanges > 0 ? 'text-gray-500' : 'text-gray-400',
          bgColor: 'bg-gray-50',
        };
    }
  }, [state, pendingChanges]);

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Status badge */}
      <div
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${statusConfig.bgColor} ${statusConfig.color}`}
      >
        {statusConfig.icon}
        <span className="text-xs font-medium">{statusConfig.text}</span>
      </div>

      {/* Last saved time */}
      {showDetails && lastSavedAt && state !== 'saving' && (
        <span className="text-xs text-gray-400">
          {formatLastSaved(lastSavedAt)}
        </span>
      )}

      {/* Pending changes count */}
      {showDetails && pendingChanges > 0 && state === 'idle' && (
        <span className="text-xs text-gray-400">
          ({pendingChanges} pending)
        </span>
      )}

      {/* Retry button for errors */}
      {state === 'error' && onRetry && (
        <button
          onClick={onRetry}
          className="flex items-center gap-1 px-2 py-1 text-xs text-red-600 hover:bg-red-100 rounded transition-colors"
          title="Retry save"
        >
          <RefreshCw className="w-3 h-3" />
          Retry
        </button>
      )}

      {/* Error message tooltip */}
      {state === 'error' && error && showDetails && (
        <span className="text-xs text-red-500" title={error.message}>
          {error.message.slice(0, 50)}
          {error.message.length > 50 ? '...' : ''}
        </span>
      )}

      {/* Offline indicator details */}
      {state === 'offline' && showDetails && (
        <span className="text-xs text-amber-600">
          Changes saved locally
        </span>
      )}
    </div>
  );
};

/**
 * Minimal save status indicator (just icon).
 */
interface SaveStatusIconProps {
  state: SaveState;
  className?: string;
}

export const SaveStatusIcon: React.FC<SaveStatusIconProps> = ({
  state,
  className = '',
}) => {
  const config = useMemo(() => {
    switch (state) {
      case 'saving':
        return {
          icon: <Loader2 className="w-4 h-4 animate-spin" />,
          color: 'text-blue-500',
          title: 'Saving...',
        };
      case 'saved':
        return {
          icon: <Check className="w-4 h-4" />,
          color: 'text-green-500',
          title: 'Saved',
        };
      case 'error':
        return {
          icon: <AlertCircle className="w-4 h-4" />,
          color: 'text-red-500',
          title: 'Save failed',
        };
      case 'offline':
        return {
          icon: <CloudOff className="w-4 h-4" />,
          color: 'text-amber-500',
          title: 'Offline',
        };
      default:
        return {
          icon: <Cloud className="w-4 h-4" />,
          color: 'text-gray-400',
          title: 'Synced',
        };
    }
  }, [state]);

  return (
    <span className={`${config.color} ${className}`} title={config.title}>
      {config.icon}
    </span>
  );
};

/**
 * Save status in header bar style.
 */
interface SaveStatusBarProps {
  state: SaveState;
  lastSavedAt: Date | null;
  pendingChanges?: number;
  className?: string;
}

export const SaveStatusBar: React.FC<SaveStatusBarProps> = ({
  state,
  lastSavedAt,
  pendingChanges = 0,
  className = '',
}) => {
  return (
    <div className={`flex items-center justify-between px-4 py-2 border-b ${className}`}>
      <SaveStatus
        state={state}
        lastSavedAt={lastSavedAt}
        pendingChanges={pendingChanges}
        showDetails
      />
      
      {lastSavedAt && (
        <span className="text-xs text-gray-400">
          Last saved: {lastSavedAt.toLocaleString()}
        </span>
      )}
    </div>
  );
};

export default SaveStatus;
