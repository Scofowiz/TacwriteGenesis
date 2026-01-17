/**
 * Auto-Complete Panel (T158)
 * 
 * UI component for controlling auto-complete generation.
 */

import React from 'react';
import type { AutoCompleteState, AutoCompleteConfig } from './types';

interface AutoCompletePanelProps {
  state: AutoCompleteState;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  onAccept: () => void;
  onReject: () => void;
  onConfigChange?: (config: Partial<AutoCompleteConfig>) => void;
  showConfig?: boolean;
}

export const AutoCompletePanel: React.FC<AutoCompletePanelProps> = ({
  state,
  onStart,
  onPause,
  onResume,
  onCancel,
  onAccept,
  onReject,
  onConfigChange,
  showConfig = false,
}) => {
  const { status, progress, config, error, chunks } = state;
  
  return (
    <div className="auto-complete-panel bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          ✨ Auto-Complete
        </h3>
        <StatusBadge status={status} />
      </div>
      
      {/* Progress */}
      <ProgressDisplay progress={progress} />
      
      {/* Error display */}
      {error && (
        <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-300">
            Error: {error.message}
          </p>
        </div>
      )}
      
      {/* Controls */}
      <ControlButtons
        status={status}
        onStart={onStart}
        onPause={onPause}
        onResume={onResume}
        onCancel={onCancel}
        onAccept={onAccept}
        onReject={onReject}
        hasChunks={chunks.length > 0}
      />
      
      {/* Chunk preview */}
      {chunks.length > 0 && (
        <ChunkPreview chunks={chunks} />
      )}
      
      {/* Configuration */}
      {showConfig && onConfigChange && (
        <ConfigEditor config={config} onChange={onConfigChange} />
      )}
    </div>
  );
};

interface StatusBadgeProps {
  status: AutoCompleteState['status'];
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const colors = {
    idle: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
    running: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
    paused: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
    completed: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
    error: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
    cancelled: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400',
  };
  
  const labels = {
    idle: 'Ready',
    running: 'Generating...',
    paused: 'Paused',
    completed: 'Complete',
    error: 'Error',
    cancelled: 'Cancelled',
  };
  
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status]}`}>
      {status === 'running' && (
        <span className="inline-block w-2 h-2 mr-1 bg-current rounded-full animate-pulse" />
      )}
      {labels[status]}
    </span>
  );
};

interface ProgressDisplayProps {
  progress: AutoCompleteState['progress'];
}

const ProgressDisplay: React.FC<ProgressDisplayProps> = ({ progress }) => {
  const formatTime = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${Math.round(ms / 1000)}s`;
    return `${Math.round(ms / 60000)}m`;
  };
  
  return (
    <div className="space-y-2">
      {/* Progress bar */}
      <div className="relative h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 bg-blue-500 transition-all duration-300"
          style={{ width: `${Math.min(100, progress.percentage)}%` }}
        />
      </div>
      
      {/* Stats */}
      <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
        <span>
          {progress.currentWordCount.toLocaleString()} / {progress.targetWordCount.toLocaleString()} words
        </span>
        <span>
          {progress.chunksGenerated} chunks
        </span>
      </div>
      
      {/* Time estimates */}
      {progress.elapsedTime > 0 && (
        <div className="flex justify-between text-xs text-gray-400 dark:text-gray-500">
          <span>Elapsed: {formatTime(progress.elapsedTime)}</span>
          {progress.estimatedTimeRemaining > 0 && (
            <span>Est. remaining: {formatTime(progress.estimatedTimeRemaining)}</span>
          )}
        </div>
      )}
    </div>
  );
};

interface ControlButtonsProps {
  status: AutoCompleteState['status'];
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  onAccept: () => void;
  onReject: () => void;
  hasChunks: boolean;
}

const ControlButtons: React.FC<ControlButtonsProps> = ({
  status,
  onStart,
  onPause,
  onResume,
  onCancel,
  onAccept,
  onReject,
  hasChunks,
}) => {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {status === 'idle' && (
        <button
          onClick={onStart}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2"
        >
          ▶️ Start
        </button>
      )}
      
      {status === 'running' && (
        <>
          <button
            onClick={onPause}
            className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors flex items-center gap-2"
          >
            ⏸️ Pause
          </button>
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
          >
            ⏹️ Stop
          </button>
        </>
      )}
      
      {status === 'paused' && (
        <>
          <button
            onClick={onResume}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2"
          >
            ▶️ Resume
          </button>
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
          >
            ⏹️ Stop
          </button>
        </>
      )}
      
      {(status === 'completed' || status === 'cancelled' || status === 'paused') && hasChunks && (
        <>
          <button
            onClick={onAccept}
            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2"
          >
            ✓ Accept All
          </button>
          <button
            onClick={onReject}
            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-2"
          >
            ✕ Reject
          </button>
        </>
      )}
    </div>
  );
};

interface ChunkPreviewProps {
  chunks: AutoCompleteState['chunks'];
}

const ChunkPreview: React.FC<ChunkPreviewProps> = ({ chunks }) => {
  const [expanded, setExpanded] = React.useState(false);
  const displayChunks = expanded ? chunks : chunks.slice(-3);
  
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Generated Content
        </span>
        {chunks.length > 3 && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xs text-blue-500 hover:text-blue-600"
          >
            {expanded ? 'Show less' : `Show all (${chunks.length})`}
          </button>
        )}
      </div>
      
      <div className="max-h-48 overflow-y-auto space-y-2">
        {displayChunks.map((chunk, i) => (
          <div
            key={chunk.id}
            className="p-2 bg-gray-50 dark:bg-gray-700/50 rounded text-sm text-gray-700 dark:text-gray-300"
          >
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
              <span>Chunk #{chunk.sequenceNumber}</span>
              <span>{chunk.wordCount} words</span>
            </div>
            <p className="line-clamp-3">{chunk.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

interface ConfigEditorProps {
  config: AutoCompleteConfig;
  onChange: (config: Partial<AutoCompleteConfig>) => void;
}

const ConfigEditor: React.FC<ConfigEditorProps> = ({ config, onChange }) => {
  return (
    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
      <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
        Configuration
      </h4>
      
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
            Target Word Count
          </label>
          <input
            type="number"
            value={config.targetWordCount}
            onChange={e => onChange({ targetWordCount: parseInt(e.target.value) || 1000 })}
            min={100}
            max={50000}
            step={100}
            className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"
          />
        </div>
        
        <div>
          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
            Chunk Size (tokens)
          </label>
          <input
            type="number"
            value={config.chunkSize}
            onChange={e => onChange({ chunkSize: parseInt(e.target.value) || 500 })}
            min={100}
            max={2000}
            step={50}
            className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"
          />
        </div>
        
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="continuous"
            checked={config.continuous}
            onChange={e => onChange({ continuous: e.target.checked })}
            className="rounded"
          />
          <label htmlFor="continuous" className="text-sm text-gray-700 dark:text-gray-300">
            Continuous mode (no word limit)
          </label>
        </div>
      </div>
    </div>
  );
};

export default AutoCompletePanel;
