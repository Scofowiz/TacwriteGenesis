/**
 * usePanelPosition Hook (T118)
 * 
 * Persists panel position and size to localStorage.
 * Handles viewport bounds checking and reset functionality.
 */

import { useState, useEffect, useCallback, useRef } from 'react';

export interface Position {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface PanelState {
  position: Position;
  size: Size;
  mode: 'normal' | 'expanded' | 'lens' | 'minimized';
  isVisible: boolean;
}

const STORAGE_KEY = 'tacwrite:ai-panel-state';

const DEFAULT_STATE: PanelState = {
  position: { x: window.innerWidth - 420, y: 100 },
  size: { width: 400, height: 500 },
  mode: 'normal',
  isVisible: true,
};

const MODE_SIZES: Record<string, Size> = {
  normal: { width: 400, height: 500 },
  expanded: { width: 600, height: 700 },
  lens: { width: 300, height: 200 },
  minimized: { width: 200, height: 40 },
};

interface UsePanelPositionOptions {
  storageKey?: string;
  defaultState?: Partial<PanelState>;
  bounds?: {
    minX?: number;
    minY?: number;
    maxX?: number;
    maxY?: number;
  };
  persistMode?: boolean;
}

interface UsePanelPositionReturn {
  state: PanelState;
  setPosition: (position: Position) => void;
  setSize: (size: Size) => void;
  setMode: (mode: PanelState['mode']) => void;
  setVisible: (isVisible: boolean) => void;
  toggleVisible: () => void;
  reset: () => void;
  ensureInBounds: () => void;
}

export function usePanelPosition(
  options: UsePanelPositionOptions = {}
): UsePanelPositionReturn {
  const {
    storageKey = STORAGE_KEY,
    defaultState = {},
    bounds = {},
    persistMode = true,
  } = options;

  const initialState: PanelState = {
    ...DEFAULT_STATE,
    ...defaultState,
    position: {
      ...DEFAULT_STATE.position,
      ...defaultState.position,
    },
    size: {
      ...DEFAULT_STATE.size,
      ...defaultState.size,
    },
  };

  const [state, setState] = useState<PanelState>(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          ...initialState,
          ...parsed,
          position: { ...initialState.position, ...parsed.position },
          size: { ...initialState.size, ...parsed.size },
        };
      }
    } catch (err) {
      console.warn('Failed to load panel state from localStorage:', err);
    }
    return initialState;
  });

  // Debounced save to localStorage
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveState = useCallback((newState: PanelState) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(newState));
      } catch (err) {
        console.warn('Failed to save panel state to localStorage:', err);
      }
    }, 100);
  }, [storageKey]);

  // Save state on changes
  useEffect(() => {
    saveState(state);
  }, [state, saveState]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Handle window resize to keep panel in bounds
  useEffect(() => {
    const handleResize = () => {
      setState((prev) => {
        const newPosition = ensurePositionInBounds(prev.position, prev.size);
        if (
          newPosition.x !== prev.position.x ||
          newPosition.y !== prev.position.y
        ) {
          return { ...prev, position: newPosition };
        }
        return prev;
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [bounds]);

  const ensurePositionInBounds = useCallback(
    (position: Position, size: Size): Position => {
      const minX = bounds.minX ?? 0;
      const minY = bounds.minY ?? 0;
      const maxX = bounds.maxX ?? window.innerWidth - size.width;
      const maxY = bounds.maxY ?? window.innerHeight - size.height;

      return {
        x: Math.max(minX, Math.min(maxX, position.x)),
        y: Math.max(minY, Math.min(maxY, position.y)),
      };
    },
    [bounds]
  );

  const setPosition = useCallback(
    (position: Position) => {
      setState((prev) => ({
        ...prev,
        position: ensurePositionInBounds(position, prev.size),
      }));
    },
    [ensurePositionInBounds]
  );

  const setSize = useCallback(
    (size: Size) => {
      setState((prev) => {
        const newSize = {
          width: Math.max(200, Math.min(800, size.width)),
          height: Math.max(100, Math.min(900, size.height)),
        };
        return {
          ...prev,
          size: newSize,
          position: ensurePositionInBounds(prev.position, newSize),
        };
      });
    },
    [ensurePositionInBounds]
  );

  const setMode = useCallback(
    (mode: PanelState['mode']) => {
      setState((prev) => {
        const modeSize = MODE_SIZES[mode] || MODE_SIZES.normal;
        const newState: PanelState = {
          ...prev,
          mode,
          size: persistMode ? modeSize : prev.size,
        };
        
        // Ensure the new size stays in bounds
        newState.position = ensurePositionInBounds(newState.position, newState.size);
        
        return newState;
      });
    },
    [persistMode, ensurePositionInBounds]
  );

  const setVisible = useCallback((isVisible: boolean) => {
    setState((prev) => ({ ...prev, isVisible }));
  }, []);

  const toggleVisible = useCallback(() => {
    setState((prev) => ({ ...prev, isVisible: !prev.isVisible }));
  }, []);

  const reset = useCallback(() => {
    setState(initialState);
    try {
      localStorage.removeItem(storageKey);
    } catch (err) {
      console.warn('Failed to remove panel state from localStorage:', err);
    }
  }, [initialState, storageKey]);

  const ensureInBounds = useCallback(() => {
    setState((prev) => ({
      ...prev,
      position: ensurePositionInBounds(prev.position, prev.size),
    }));
  }, [ensurePositionInBounds]);

  return {
    state,
    setPosition,
    setSize,
    setMode,
    setVisible,
    toggleVisible,
    reset,
    ensureInBounds,
  };
}

/**
 * Hook for managing panel docking behavior
 */
export function usePanelDocking(
  position: Position,
  size: Size,
  onDock: (side: 'left' | 'right' | 'none') => void
) {
  const DOCK_THRESHOLD = 50;

  useEffect(() => {
    const handleMouseUp = () => {
      if (position.x <= DOCK_THRESHOLD) {
        onDock('left');
      } else if (position.x + size.width >= window.innerWidth - DOCK_THRESHOLD) {
        onDock('right');
      }
    };

    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, [position, size, onDock]);
}

export default usePanelPosition;
