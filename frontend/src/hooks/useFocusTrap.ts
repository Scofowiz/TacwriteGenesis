/**
 * Focus Trap Hook - T218
 * 
 * Manages keyboard focus within a container for modals and dialogs.
 */

import { useRef, useEffect, useCallback } from 'react';

interface UseFocusTrapOptions {
  /** Whether the trap is currently active */
  active?: boolean;
  /** Element to focus when trap activates */
  initialFocus?: HTMLElement | null;
  /** Element to return focus to when trap deactivates */
  returnFocus?: HTMLElement | null;
  /** Allow focus to escape with specific keys */
  escapeDeactivates?: boolean;
  /** Callback when escape is pressed */
  onEscape?: () => void;
  /** Allow clicking outside to deactivate */
  clickOutsideDeactivates?: boolean;
  /** Callback when clicking outside */
  onClickOutside?: () => void;
}

const FOCUSABLE_SELECTORS = [
  'a[href]:not([disabled]):not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"]):not([disabled])',
  '[contenteditable="true"]:not([disabled])'
].join(',');

export function useFocusTrap<T extends HTMLElement = HTMLElement>(
  options: UseFocusTrapOptions = {}
) {
  const {
    active = true,
    initialFocus = null,
    returnFocus = null,
    escapeDeactivates = true,
    onEscape,
    clickOutsideDeactivates = false,
    onClickOutside
  } = options;
  
  const containerRef = useRef<T>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  
  // Get focusable elements
  const getFocusableElements = useCallback((): HTMLElement[] => {
    if (!containerRef.current) return [];
    
    const elements = containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS);
    return Array.from(elements).filter((el) => {
      // Check if element is visible
      const style = window.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden';
    });
  }, []);
  
  // Focus first focusable element
  const focusFirst = useCallback(() => {
    const elements = getFocusableElements();
    if (elements.length > 0) {
      elements[0].focus();
    }
  }, [getFocusableElements]);
  
  // Focus last focusable element
  const focusLast = useCallback(() => {
    const elements = getFocusableElements();
    if (elements.length > 0) {
      elements[elements.length - 1].focus();
    }
  }, [getFocusableElements]);
  
  // Handle tab key navigation
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!active || !containerRef.current) return;
    
    // Handle escape
    if (event.key === 'Escape' && escapeDeactivates) {
      event.preventDefault();
      onEscape?.();
      return;
    }
    
    // Handle tab
    if (event.key === 'Tab') {
      const focusable = getFocusableElements();
      
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      
      const firstElement = focusable[0];
      const lastElement = focusable[focusable.length - 1];
      const activeElement = document.activeElement;
      
      if (event.shiftKey) {
        // Shift+Tab: Going backwards
        if (activeElement === firstElement || !containerRef.current.contains(activeElement)) {
          event.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab: Going forwards
        if (activeElement === lastElement || !containerRef.current.contains(activeElement)) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    }
  }, [active, escapeDeactivates, onEscape, getFocusableElements]);
  
  // Handle clicks outside
  const handleClickOutside = useCallback((event: MouseEvent) => {
    if (!active || !containerRef.current || !clickOutsideDeactivates) return;
    
    if (!containerRef.current.contains(event.target as Node)) {
      onClickOutside?.();
    }
  }, [active, clickOutsideDeactivates, onClickOutside]);
  
  // Activate trap
  useEffect(() => {
    if (!active) return;
    
    // Store previous active element
    previousActiveElement.current = document.activeElement as HTMLElement;
    
    // Focus initial element or first focusable
    if (initialFocus) {
      initialFocus.focus();
    } else {
      // Small delay to ensure DOM is ready
      requestAnimationFrame(() => {
        focusFirst();
      });
    }
    
    // Add event listeners
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
      
      // Return focus
      const elementToFocus = returnFocus || previousActiveElement.current;
      if (elementToFocus && typeof elementToFocus.focus === 'function') {
        elementToFocus.focus();
      }
    };
  }, [active, initialFocus, returnFocus, focusFirst, handleKeyDown, handleClickOutside]);
  
  // Pause/resume trap
  const pause = useCallback(() => {
    document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
  
  const resume = useCallback(() => {
    document.addEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
  
  return {
    containerRef,
    focusFirst,
    focusLast,
    pause,
    resume,
    getFocusableElements
  };
}

/**
 * Focus Management Utilities
 */

// Check if element is focusable
export function isFocusable(element: HTMLElement): boolean {
  return element.matches(FOCUSABLE_SELECTORS);
}

// Get next focusable element
export function getNextFocusable(container: HTMLElement, current?: HTMLElement): HTMLElement | null {
  const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS));
  
  if (!current || !focusable.includes(current)) {
    return focusable[0] || null;
  }
  
  const index = focusable.indexOf(current);
  return focusable[index + 1] || focusable[0];
}

// Get previous focusable element
export function getPreviousFocusable(container: HTMLElement, current?: HTMLElement): HTMLElement | null {
  const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS));
  
  if (!current || !focusable.includes(current)) {
    return focusable[focusable.length - 1] || null;
  }
  
  const index = focusable.indexOf(current);
  return focusable[index - 1] || focusable[focusable.length - 1];
}

// Focus visible only (keyboard focus)
export function useFocusVisible() {
  const ref = useRef<HTMLElement>(null);
  
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    
    const handleFocus = () => {
      if (element.matches(':focus-visible')) {
        element.setAttribute('data-focus-visible', 'true');
      }
    };
    
    const handleBlur = () => {
      element.removeAttribute('data-focus-visible');
    };
    
    element.addEventListener('focus', handleFocus);
    element.addEventListener('blur', handleBlur);
    
    return () => {
      element.removeEventListener('focus', handleFocus);
      element.removeEventListener('blur', handleBlur);
    };
  }, []);
  
  return ref;
}

// Roving tabindex for arrow key navigation
export function useRovingTabIndex<T extends HTMLElement = HTMLElement>(
  items: T[],
  options: {
    orientation?: 'horizontal' | 'vertical' | 'both';
    loop?: boolean;
    onSelect?: (element: T, index: number) => void;
  } = {}
) {
  const { orientation = 'vertical', loop = true, onSelect } = options;
  const currentIndex = useRef(0);
  
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    const { key } = event;
    let nextIndex = currentIndex.current;
    
    const isHorizontal = orientation === 'horizontal' || orientation === 'both';
    const isVertical = orientation === 'vertical' || orientation === 'both';
    
    if ((key === 'ArrowRight' && isHorizontal) || (key === 'ArrowDown' && isVertical)) {
      event.preventDefault();
      nextIndex = currentIndex.current + 1;
      if (nextIndex >= items.length) {
        nextIndex = loop ? 0 : items.length - 1;
      }
    } else if ((key === 'ArrowLeft' && isHorizontal) || (key === 'ArrowUp' && isVertical)) {
      event.preventDefault();
      nextIndex = currentIndex.current - 1;
      if (nextIndex < 0) {
        nextIndex = loop ? items.length - 1 : 0;
      }
    } else if (key === 'Home') {
      event.preventDefault();
      nextIndex = 0;
    } else if (key === 'End') {
      event.preventDefault();
      nextIndex = items.length - 1;
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      onSelect?.(items[currentIndex.current], currentIndex.current);
      return;
    }
    
    if (nextIndex !== currentIndex.current && items[nextIndex]) {
      currentIndex.current = nextIndex;
      items[nextIndex].focus();
    }
  }, [items, orientation, loop, onSelect]);
  
  useEffect(() => {
    // Set tabindex for all items
    items.forEach((item, index) => {
      item.setAttribute('tabindex', index === currentIndex.current ? '0' : '-1');
    });
    
    // Add keydown listener to first item's parent
    const container = items[0]?.parentElement;
    if (container) {
      container.addEventListener('keydown', handleKeyDown);
      return () => container.removeEventListener('keydown', handleKeyDown);
    }
  }, [items, handleKeyDown]);
  
  return {
    currentIndex: currentIndex.current,
    setCurrentIndex: (index: number) => {
      if (items[index]) {
        currentIndex.current = index;
        items[index].focus();
      }
    }
  };
}

export default useFocusTrap;
