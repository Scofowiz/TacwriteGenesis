/**
 * Mode Switcher Component (T123)
 * 
 * Provides UI for switching between panel modes.
 * Includes keyboard shortcuts and visual indicators.
 */

import React, { useCallback, useEffect } from 'react';

export type PanelMode = 'normal' | 'expanded' | 'lens' | 'minimized';

interface ModeConfig {
  id: PanelMode;
  label: string;
  icon: React.ReactNode;
  description: string;
  shortcut: string;
}

const MODES: ModeConfig[] = [
  {
    id: 'normal',
    label: 'Normal',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
      </svg>
    ),
    description: 'Standard view',
    shortcut: 'Alt+1',
  },
  {
    id: 'expanded',
    label: 'Expanded',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
      </svg>
    ),
    description: 'Full-featured view',
    shortcut: 'Alt+2',
  },
  {
    id: 'lens',
    label: 'Lens',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    ),
    description: 'Quick actions only',
    shortcut: 'Alt+3',
  },
  {
    id: 'minimized',
    label: 'Minimized',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
      </svg>
    ),
    description: 'Collapsed',
    shortcut: 'Alt+4',
  },
];

interface ModeSwitcherProps {
  currentMode: PanelMode;
  onModeChange: (mode: PanelMode) => void;
  variant?: 'icons' | 'buttons' | 'dropdown';
  showShortcuts?: boolean;
  className?: string;
}

export function ModeSwitcher({
  currentMode,
  onModeChange,
  variant = 'icons',
  showShortcuts = false,
  className = '',
}: ModeSwitcherProps): React.ReactElement {
  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;

      switch (e.key) {
        case '1':
          e.preventDefault();
          onModeChange('normal');
          break;
        case '2':
          e.preventDefault();
          onModeChange('expanded');
          break;
        case '3':
          e.preventDefault();
          onModeChange('lens');
          break;
        case '4':
          e.preventDefault();
          onModeChange('minimized');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onModeChange]);

  if (variant === 'dropdown') {
    return (
      <DropdownSwitcher
        currentMode={currentMode}
        onModeChange={onModeChange}
        showShortcuts={showShortcuts}
        className={className}
      />
    );
  }

  if (variant === 'buttons') {
    return (
      <ButtonsSwitcher
        currentMode={currentMode}
        onModeChange={onModeChange}
        showShortcuts={showShortcuts}
        className={className}
      />
    );
  }

  return (
    <IconsSwitcher
      currentMode={currentMode}
      onModeChange={onModeChange}
      showShortcuts={showShortcuts}
      className={className}
    />
  );
}

// Icons variant (default)
function IconsSwitcher({
  currentMode,
  onModeChange,
  showShortcuts,
  className,
}: Omit<ModeSwitcherProps, 'variant'>): React.ReactElement {
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {MODES.map((mode) => (
        <button
          key={mode.id}
          onClick={() => onModeChange(mode.id)}
          className={`
            p-1.5 rounded transition-colors
            ${
              currentMode === mode.id
                ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'
                : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-300 dark:hover:bg-gray-800'
            }
          `}
          title={`${mode.label} (${mode.shortcut})`}
        >
          {mode.icon}
        </button>
      ))}
    </div>
  );
}

// Buttons variant
function ButtonsSwitcher({
  currentMode,
  onModeChange,
  showShortcuts,
  className,
}: Omit<ModeSwitcherProps, 'variant'>): React.ReactElement {
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {MODES.map((mode) => (
        <button
          key={mode.id}
          onClick={() => onModeChange(mode.id)}
          className={`
            flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors
            ${
              currentMode === mode.id
                ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-gray-300 dark:hover:bg-gray-800'
            }
          `}
        >
          {mode.icon}
          <span>{mode.label}</span>
          {showShortcuts && (
            <span className="ml-1 text-gray-400 text-[10px]">
              {mode.shortcut.replace('Alt+', '⌥')}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

// Dropdown variant
function DropdownSwitcher({
  currentMode,
  onModeChange,
  showShortcuts,
  className,
}: Omit<ModeSwitcherProps, 'variant'>): React.ReactElement {
  const [isOpen, setIsOpen] = React.useState(false);
  const currentModeConfig = MODES.find((m) => m.id === currentMode) || MODES[0];

  const handleSelect = useCallback((mode: PanelMode) => {
    onModeChange(mode);
    setIsOpen(false);
  }, [onModeChange]);

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2 py-1 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
      >
        {currentModeConfig.icon}
        <span>{currentModeConfig.label}</span>
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />

          {/* Menu */}
          <div className="absolute top-full right-0 mt-1 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-20 py-1">
            {MODES.map((mode) => (
              <button
                key={mode.id}
                onClick={() => handleSelect(mode.id)}
                className={`
                  w-full flex items-center gap-3 px-3 py-2 text-left transition-colors
                  ${
                    currentMode === mode.id
                      ? 'bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }
                `}
              >
                {mode.icon}
                <div className="flex-1">
                  <div className="text-sm font-medium">{mode.label}</div>
                  <div className="text-xs text-gray-400">{mode.description}</div>
                </div>
                {showShortcuts && (
                  <span className="text-xs text-gray-400">
                    {mode.shortcut.replace('Alt+', '⌥')}
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Compact mode indicator for minimized views
 */
export function ModeIndicator({
  mode,
  className = '',
}: {
  mode: PanelMode;
  className?: string;
}): React.ReactElement {
  const modeConfig = MODES.find((m) => m.id === mode) || MODES[0];

  return (
    <div className={`flex items-center gap-1 text-gray-400 ${className}`}>
      {modeConfig.icon}
      <span className="text-xs">{modeConfig.label}</span>
    </div>
  );
}

export default ModeSwitcher;
