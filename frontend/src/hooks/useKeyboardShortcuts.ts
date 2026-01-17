/**
 * Keyboard Shortcuts Configuration - T211
 * 
 * Configurable keyboard shortcuts for the writing interface.
 */

import { useEffect, useCallback, useState } from 'react';

export interface Shortcut {
  id: string;
  name: string;
  description: string;
  keys: string[];
  action: () => void;
  category: 'editing' | 'navigation' | 'ai' | 'formatting' | 'view';
  enabled: boolean;
}

interface ShortcutConfig {
  [id: string]: string[];
}

const DEFAULT_SHORTCUTS: Omit<Shortcut, 'action'>[] = [
  // Editing
  {
    id: 'save',
    name: 'Save Document',
    description: 'Save the current document',
    keys: ['mod', 's'],
    category: 'editing',
    enabled: true
  },
  {
    id: 'undo',
    name: 'Undo',
    description: 'Undo last action',
    keys: ['mod', 'z'],
    category: 'editing',
    enabled: true
  },
  {
    id: 'redo',
    name: 'Redo',
    description: 'Redo last undone action',
    keys: ['mod', 'shift', 'z'],
    category: 'editing',
    enabled: true
  },
  {
    id: 'selectAll',
    name: 'Select All',
    description: 'Select all text in document',
    keys: ['mod', 'a'],
    category: 'editing',
    enabled: true
  },
  {
    id: 'find',
    name: 'Find',
    description: 'Open find dialog',
    keys: ['mod', 'f'],
    category: 'editing',
    enabled: true
  },
  {
    id: 'findReplace',
    name: 'Find & Replace',
    description: 'Open find and replace dialog',
    keys: ['mod', 'h'],
    category: 'editing',
    enabled: true
  },

  // Formatting
  {
    id: 'bold',
    name: 'Bold',
    description: 'Toggle bold formatting',
    keys: ['mod', 'b'],
    category: 'formatting',
    enabled: true
  },
  {
    id: 'italic',
    name: 'Italic',
    description: 'Toggle italic formatting',
    keys: ['mod', 'i'],
    category: 'formatting',
    enabled: true
  },
  {
    id: 'underline',
    name: 'Underline',
    description: 'Toggle underline formatting',
    keys: ['mod', 'u'],
    category: 'formatting',
    enabled: true
  },
  {
    id: 'heading1',
    name: 'Heading 1',
    description: 'Format as heading 1',
    keys: ['mod', 'alt', '1'],
    category: 'formatting',
    enabled: true
  },
  {
    id: 'heading2',
    name: 'Heading 2',
    description: 'Format as heading 2',
    keys: ['mod', 'alt', '2'],
    category: 'formatting',
    enabled: true
  },
  {
    id: 'heading3',
    name: 'Heading 3',
    description: 'Format as heading 3',
    keys: ['mod', 'alt', '3'],
    category: 'formatting',
    enabled: true
  },
  {
    id: 'paragraph',
    name: 'Paragraph',
    description: 'Format as normal paragraph',
    keys: ['mod', 'alt', '0'],
    category: 'formatting',
    enabled: true
  },

  // Navigation
  {
    id: 'nextChapter',
    name: 'Next Chapter',
    description: 'Go to next chapter',
    keys: ['mod', 'pagedown'],
    category: 'navigation',
    enabled: true
  },
  {
    id: 'prevChapter',
    name: 'Previous Chapter',
    description: 'Go to previous chapter',
    keys: ['mod', 'pageup'],
    category: 'navigation',
    enabled: true
  },
  {
    id: 'goToTop',
    name: 'Go to Top',
    description: 'Scroll to document top',
    keys: ['mod', 'home'],
    category: 'navigation',
    enabled: true
  },
  {
    id: 'goToBottom',
    name: 'Go to Bottom',
    description: 'Scroll to document bottom',
    keys: ['mod', 'end'],
    category: 'navigation',
    enabled: true
  },
  {
    id: 'showOutline',
    name: 'Show Outline',
    description: 'Toggle document outline panel',
    keys: ['mod', 'shift', 'o'],
    category: 'navigation',
    enabled: true
  },

  // AI Features
  {
    id: 'aiAutocomplete',
    name: 'AI Autocomplete',
    description: 'Trigger AI autocomplete suggestion',
    keys: ['ctrl', 'space'],
    category: 'ai',
    enabled: true
  },
  {
    id: 'acceptSuggestion',
    name: 'Accept Suggestion',
    description: 'Accept AI suggestion',
    keys: ['tab'],
    category: 'ai',
    enabled: true
  },
  {
    id: 'rejectSuggestion',
    name: 'Reject Suggestion',
    description: 'Reject AI suggestion',
    keys: ['escape'],
    category: 'ai',
    enabled: true
  },
  {
    id: 'openAiChat',
    name: 'Open AI Chat',
    description: 'Open AI assistant chat',
    keys: ['mod', 'j'],
    category: 'ai',
    enabled: true
  },
  {
    id: 'aiRewrite',
    name: 'AI Rewrite',
    description: 'Rewrite selected text with AI',
    keys: ['mod', 'shift', 'r'],
    category: 'ai',
    enabled: true
  },
  {
    id: 'aiExpand',
    name: 'AI Expand',
    description: 'Expand selected text with AI',
    keys: ['mod', 'shift', 'e'],
    category: 'ai',
    enabled: true
  },

  // View
  {
    id: 'toggleFocusMode',
    name: 'Focus Mode',
    description: 'Toggle distraction-free focus mode',
    keys: ['mod', 'shift', 'f'],
    category: 'view',
    enabled: true
  },
  {
    id: 'toggleDarkMode',
    name: 'Dark Mode',
    description: 'Toggle dark/light theme',
    keys: ['mod', 'shift', 'd'],
    category: 'view',
    enabled: true
  },
  {
    id: 'toggleSidebar',
    name: 'Toggle Sidebar',
    description: 'Show/hide sidebar',
    keys: ['mod', '\\'],
    category: 'view',
    enabled: true
  },
  {
    id: 'zoomIn',
    name: 'Zoom In',
    description: 'Increase editor zoom',
    keys: ['mod', '='],
    category: 'view',
    enabled: true
  },
  {
    id: 'zoomOut',
    name: 'Zoom Out',
    description: 'Decrease editor zoom',
    keys: ['mod', '-'],
    category: 'view',
    enabled: true
  },
  {
    id: 'resetZoom',
    name: 'Reset Zoom',
    description: 'Reset editor zoom to default',
    keys: ['mod', '0'],
    category: 'view',
    enabled: true
  },
];

// Detect Mac vs Windows/Linux
const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);

/**
 * Convert key array to display string
 */
export function formatShortcut(keys: string[]): string {
  return keys.map(key => {
    if (key === 'mod') return isMac ? '⌘' : 'Ctrl';
    if (key === 'alt') return isMac ? '⌥' : 'Alt';
    if (key === 'shift') return isMac ? '⇧' : 'Shift';
    if (key === 'ctrl') return isMac ? '⌃' : 'Ctrl';
    if (key === 'enter') return '↵';
    if (key === 'escape') return 'Esc';
    if (key === 'tab') return 'Tab';
    if (key === 'space') return 'Space';
    if (key === 'pageup') return 'PgUp';
    if (key === 'pagedown') return 'PgDn';
    if (key === 'home') return 'Home';
    if (key === 'end') return 'End';
    return key.toUpperCase();
  }).join(isMac ? '' : '+');
}

/**
 * Check if a keyboard event matches a shortcut
 */
function matchesShortcut(event: KeyboardEvent, keys: string[]): boolean {
  const modKey = isMac ? event.metaKey : event.ctrlKey;
  
  for (const key of keys) {
    if (key === 'mod' && !modKey) return false;
    if (key === 'ctrl' && !event.ctrlKey) return false;
    if (key === 'alt' && !event.altKey) return false;
    if (key === 'shift' && !event.shiftKey) return false;
    if (key === 'meta' && !event.metaKey) return false;
    
    // Check actual key
    if (!['mod', 'ctrl', 'alt', 'shift', 'meta'].includes(key)) {
      const eventKey = event.key.toLowerCase();
      const keyCode = event.code.toLowerCase();
      
      if (key === 'space' && eventKey !== ' ') return false;
      if (key === 'enter' && eventKey !== 'enter') return false;
      if (key === 'escape' && eventKey !== 'escape') return false;
      if (key === 'tab' && eventKey !== 'tab') return false;
      if (key === 'pageup' && eventKey !== 'pageup') return false;
      if (key === 'pagedown' && eventKey !== 'pagedown') return false;
      if (key === 'home' && eventKey !== 'home') return false;
      if (key === 'end' && eventKey !== 'end') return false;
      
      // Number keys
      if (/^\d$/.test(key) && eventKey !== key && !keyCode.endsWith(key)) return false;
      
      // Letter keys
      if (/^[a-z]$/.test(key) && eventKey !== key) return false;
      
      // Special characters
      if (['=', '-', '\\', '[', ']'].includes(key) && eventKey !== key) return false;
    }
  }
  
  return true;
}

/**
 * Hook for using keyboard shortcuts
 */
export function useKeyboardShortcuts(
  actions: Record<string, () => void>,
  customConfig?: ShortcutConfig
) {
  const [shortcuts, setShortcuts] = useState<Shortcut[]>([]);

  // Initialize shortcuts with actions
  useEffect(() => {
    const configured = DEFAULT_SHORTCUTS.map(shortcut => ({
      ...shortcut,
      keys: customConfig?.[shortcut.id] || shortcut.keys,
      action: actions[shortcut.id] || (() => {}),
    }));
    setShortcuts(configured);
  }, [actions, customConfig]);

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't trigger shortcuts in input fields (unless it's a special shortcut)
      const target = event.target as HTMLElement;
      const isInput = ['INPUT', 'TEXTAREA'].includes(target.tagName) || 
                      target.isContentEditable;

      for (const shortcut of shortcuts) {
        if (!shortcut.enabled) continue;
        
        if (matchesShortcut(event, shortcut.keys)) {
          // Allow some shortcuts in inputs
          const allowInInput = ['save', 'undo', 'redo', 'bold', 'italic', 'underline', 
                                'acceptSuggestion', 'rejectSuggestion', 'aiAutocomplete'].includes(shortcut.id);
          
          if (isInput && !allowInInput) continue;
          
          event.preventDefault();
          shortcut.action();
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);

  const updateShortcut = useCallback((id: string, newKeys: string[]) => {
    setShortcuts(prev => prev.map(s => 
      s.id === id ? { ...s, keys: newKeys } : s
    ));
  }, []);

  const toggleShortcut = useCallback((id: string, enabled: boolean) => {
    setShortcuts(prev => prev.map(s =>
      s.id === id ? { ...s, enabled } : s
    ));
  }, []);

  const resetToDefaults = useCallback(() => {
    setShortcuts(prev => prev.map(s => ({
      ...s,
      keys: DEFAULT_SHORTCUTS.find(d => d.id === s.id)?.keys || s.keys
    })));
  }, []);

  return {
    shortcuts,
    updateShortcut,
    toggleShortcut,
    resetToDefaults,
    formatShortcut
  };
}

/**
 * Get grouped shortcuts for display
 */
export function getGroupedShortcuts(shortcuts: Shortcut[]): Record<string, Shortcut[]> {
  return shortcuts.reduce((acc, shortcut) => {
    if (!acc[shortcut.category]) {
      acc[shortcut.category] = [];
    }
    acc[shortcut.category].push(shortcut);
    return acc;
  }, {} as Record<string, Shortcut[]>);
}

export default useKeyboardShortcuts;
