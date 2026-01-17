/**
 * Narrative Mode Selector (T152)
 * 
 * UI for selecting between narrative modes.
 */

import React from 'react';
import { NarrativeMode } from '../../services/ai/narrative/types';

export interface NarrativeModeOption {
  id: NarrativeMode;
  name: string;
  icon: string;
  description: string;
  shortcut: string;
}

const NARRATIVE_MODES: NarrativeModeOption[] = [
  {
    id: 'continue',
    name: 'Continue',
    icon: '📖',
    description: 'Continue the story, auto-complete, or begin ending',
    shortcut: 'C',
  },
  {
    id: 'branch',
    name: 'Branch',
    icon: '🔀',
    description: 'Explore alternative paths or endings',
    shortcut: 'B',
  },
  {
    id: 'deepen',
    name: 'Deepen',
    icon: '🔍',
    description: 'Add depth, thoughts, sensory details, world-building',
    shortcut: 'D',
  },
  {
    id: 'transform',
    name: 'Transform',
    icon: '✨',
    description: 'Convert to different styles or formats',
    shortcut: 'T',
  },
  {
    id: 'analyze',
    name: 'Analyze',
    icon: '📊',
    description: 'Analyze themes, pacing, characters, prose',
    shortcut: 'A',
  },
];

interface NarrativeModeSelectorProps {
  selectedMode: NarrativeMode;
  onModeChange: (mode: NarrativeMode) => void;
  variant?: 'tabs' | 'dropdown' | 'buttons' | 'icons';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
}

export const NarrativeModeSelector: React.FC<NarrativeModeSelectorProps> = ({
  selectedMode,
  onModeChange,
  variant = 'tabs',
  size = 'md',
  disabled = false,
}) => {
  // Keyboard navigation
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      if (!e.altKey) return;
      
      const mode = NARRATIVE_MODES.find(
        m => m.shortcut.toLowerCase() === e.key.toLowerCase()
      );
      
      if (mode) {
        e.preventDefault();
        onModeChange(mode.id);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onModeChange, disabled]);

  const sizeClasses = {
    sm: 'text-xs px-2 py-1',
    md: 'text-sm px-3 py-2',
    lg: 'text-base px-4 py-3',
  };

  if (variant === 'tabs') {
    return (
      <div className="narrative-mode-tabs flex border-b border-gray-200 dark:border-gray-700">
        {NARRATIVE_MODES.map(mode => (
          <button
            key={mode.id}
            onClick={() => onModeChange(mode.id)}
            disabled={disabled}
            className={`
              ${sizeClasses[size]}
              flex items-center gap-1.5
              border-b-2 transition-colors
              ${selectedMode === mode.id
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
            title={`${mode.description} (Alt+${mode.shortcut})`}
          >
            <span>{mode.icon}</span>
            <span className="hidden sm:inline">{mode.name}</span>
          </button>
        ))}
      </div>
    );
  }

  if (variant === 'dropdown') {
    const selected = NARRATIVE_MODES.find(m => m.id === selectedMode)!;
    
    return (
      <div className="narrative-mode-dropdown relative">
        <select
          value={selectedMode}
          onChange={e => onModeChange(e.target.value as NarrativeMode)}
          disabled={disabled}
          className={`
            ${sizeClasses[size]}
            w-full appearance-none
            bg-white dark:bg-gray-800
            border border-gray-300 dark:border-gray-600
            rounded-lg
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          `}
        >
          {NARRATIVE_MODES.map(mode => (
            <option key={mode.id} value={mode.id}>
              {mode.icon} {mode.name}
            </option>
          ))}
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
          ▼
        </div>
      </div>
    );
  }

  if (variant === 'buttons') {
    return (
      <div className="narrative-mode-buttons flex flex-wrap gap-2">
        {NARRATIVE_MODES.map(mode => (
          <button
            key={mode.id}
            onClick={() => onModeChange(mode.id)}
            disabled={disabled}
            className={`
              ${sizeClasses[size]}
              flex items-center gap-1.5
              rounded-lg border transition-all
              ${selectedMode === mode.id
                ? 'bg-blue-500 text-white border-blue-500'
                : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 hover:border-blue-400'
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
            title={mode.description}
          >
            <span>{mode.icon}</span>
            <span>{mode.name}</span>
          </button>
        ))}
      </div>
    );
  }

  // Icons variant
  return (
    <div className="narrative-mode-icons flex gap-1">
      {NARRATIVE_MODES.map(mode => (
        <button
          key={mode.id}
          onClick={() => onModeChange(mode.id)}
          disabled={disabled}
          className={`
            ${size === 'sm' ? 'w-8 h-8 text-lg' : size === 'lg' ? 'w-12 h-12 text-2xl' : 'w-10 h-10 text-xl'}
            flex items-center justify-center
            rounded-lg transition-all
            ${selectedMode === mode.id
              ? 'bg-blue-500 text-white'
              : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
            }
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          `}
          title={`${mode.name}: ${mode.description} (Alt+${mode.shortcut})`}
        >
          {mode.icon}
        </button>
      ))}
    </div>
  );
};

export { NARRATIVE_MODES };
export default NarrativeModeSelector;
