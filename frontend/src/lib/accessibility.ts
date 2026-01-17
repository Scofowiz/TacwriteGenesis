/**
 * Accessibility Utilities - T217 & T219
 * 
 * ARIA labels, keyboard navigation, and screen reader announcements.
 */

import { useRef, useEffect, useCallback, useState } from 'react';

/**
 * Screen Reader Announcements
 * 
 * Uses a live region to announce messages to screen readers.
 */
class ScreenReaderAnnouncer {
  private static instance: ScreenReaderAnnouncer;
  private politeContainer: HTMLElement | null = null;
  private assertiveContainer: HTMLElement | null = null;
  
  private constructor() {
    if (typeof document !== 'undefined') {
      this.politeContainer = this.createContainer('polite');
      this.assertiveContainer = this.createContainer('assertive');
    }
  }
  
  static getInstance(): ScreenReaderAnnouncer {
    if (!ScreenReaderAnnouncer.instance) {
      ScreenReaderAnnouncer.instance = new ScreenReaderAnnouncer();
    }
    return ScreenReaderAnnouncer.instance;
  }
  
  private createContainer(politeness: 'polite' | 'assertive'): HTMLElement {
    const container = document.createElement('div');
    container.setAttribute('role', 'status');
    container.setAttribute('aria-live', politeness);
    container.setAttribute('aria-atomic', 'true');
    container.className = 'sr-only';
    container.style.cssText = `
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    `;
    document.body.appendChild(container);
    return container;
  }
  
  announce(message: string, politeness: 'polite' | 'assertive' = 'polite'): void {
    const container = politeness === 'polite' ? this.politeContainer : this.assertiveContainer;
    if (!container) return;
    
    // Clear first, then set message (forces screen reader to announce)
    container.textContent = '';
    requestAnimationFrame(() => {
      container.textContent = message;
    });
  }
  
  clear(): void {
    if (this.politeContainer) this.politeContainer.textContent = '';
    if (this.assertiveContainer) this.assertiveContainer.textContent = '';
  }
}

/**
 * Announce a message to screen readers
 */
export function announce(message: string, politeness: 'polite' | 'assertive' = 'polite'): void {
  ScreenReaderAnnouncer.getInstance().announce(message, politeness);
}

/**
 * Hook for screen reader announcements
 */
export function useAnnounce() {
  return {
    announce,
    announcePolite: (message: string) => announce(message, 'polite'),
    announceAssertive: (message: string) => announce(message, 'assertive'),
    clear: () => ScreenReaderAnnouncer.getInstance().clear()
  };
}

/**
 * ARIA Label Generator
 * 
 * Generates consistent ARIA labels for common UI patterns.
 */
export const ariaLabels = {
  // Navigation
  mainNav: 'Main navigation',
  sidebarNav: 'Sidebar navigation',
  breadcrumbs: 'Breadcrumb navigation',
  pagination: 'Pagination navigation',
  
  // Buttons
  close: 'Close',
  closeDialog: (title: string) => `Close ${title} dialog`,
  menu: 'Open menu',
  menuExpanded: 'Close menu',
  moreOptions: 'More options',
  expand: 'Expand',
  collapse: 'Collapse',
  
  // Documents
  documentList: 'Document list',
  document: (title: string) => `Document: ${title}`,
  createDocument: 'Create new document',
  deleteDocument: (title: string) => `Delete document: ${title}`,
  openDocument: (title: string) => `Open document: ${title}`,
  
  // Editor
  editor: 'Text editor',
  formatting: 'Text formatting toolbar',
  bold: 'Bold (Cmd+B)',
  italic: 'Italic (Cmd+I)',
  underline: 'Underline (Cmd+U)',
  heading: (level: number) => `Heading level ${level}`,
  bulletList: 'Bullet list',
  numberedList: 'Numbered list',
  link: 'Insert link',
  image: 'Insert image',
  
  // AI Panel
  aiPanel: 'AI Assistant panel',
  aiChat: 'AI chat conversation',
  aiMessage: (role: 'user' | 'assistant') => 
    role === 'user' ? 'Your message' : 'AI response',
  aiInput: 'Type your message to AI',
  sendMessage: 'Send message',
  
  // Search
  search: 'Search',
  searchResults: (count: number) => 
    count === 0 ? 'No results found' 
    : count === 1 ? '1 result found' 
    : `${count} results found`,
  clearSearch: 'Clear search',
  
  // Status
  loading: 'Loading',
  saving: 'Saving',
  saved: 'Saved',
  error: (message: string) => `Error: ${message}`,
  success: (message: string) => `Success: ${message}`,
  
  // Form
  required: (field: string) => `${field} is required`,
  invalid: (field: string) => `${field} is invalid`,
  characterCount: (current: number, max: number) => 
    `${current} of ${max} characters`,
  passwordStrength: (strength: string) => `Password strength: ${strength}`
};

/**
 * Generate unique IDs for ARIA relationships
 */
let idCounter = 0;

export function useUniqueId(prefix: string = 'aria'): string {
  const [id] = useState(() => `${prefix}-${++idCounter}`);
  return id;
}

export function useAriaIds(count: number, prefix: string = 'aria'): string[] {
  const [ids] = useState(() => 
    Array.from({ length: count }, () => `${prefix}-${++idCounter}`)
  );
  return ids;
}

/**
 * Hook for managing described-by relationships
 */
export function useAriaDescribedBy() {
  const descriptionRef = useRef<HTMLElement>(null);
  const [id] = useState(() => `description-${++idCounter}`);
  
  return {
    descriptionId: id,
    descriptionRef,
    ariaProps: { 'aria-describedby': id }
  };
}

/**
 * Keyboard Navigation Hook
 * 
 * Provides keyboard navigation for lists and grids.
 */
interface UseKeyboardNavigationOptions<T> {
  items: T[];
  onSelect?: (item: T, index: number) => void;
  onActivate?: (item: T, index: number) => void;
  orientation?: 'horizontal' | 'vertical' | 'grid';
  columns?: number; // For grid orientation
  wrap?: boolean;
  typeahead?: boolean;
  getLabel?: (item: T) => string;
}

export function useKeyboardNavigation<T>({
  items,
  onSelect,
  onActivate,
  orientation = 'vertical',
  columns = 1,
  wrap = true,
  typeahead = true,
  getLabel = () => ''
}: UseKeyboardNavigationOptions<T>) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [typeaheadBuffer, setTypeaheadBuffer] = useState('');
  const typeaheadTimeout = useRef<NodeJS.Timeout>();
  
  // Clear typeahead buffer after delay
  useEffect(() => {
    if (typeaheadBuffer) {
      typeaheadTimeout.current = setTimeout(() => {
        setTypeaheadBuffer('');
      }, 500);
      
      return () => {
        if (typeaheadTimeout.current) {
          clearTimeout(typeaheadTimeout.current);
        }
      };
    }
  }, [typeaheadBuffer]);
  
  // Find item by typeahead
  const findByTypeahead = useCallback((char: string) => {
    const search = (typeaheadBuffer + char).toLowerCase();
    
    const matchIndex = items.findIndex((item, index) => {
      if (index <= activeIndex) return false;
      return getLabel(item).toLowerCase().startsWith(search);
    });
    
    if (matchIndex !== -1) {
      return matchIndex;
    }
    
    // Wrap to beginning
    return items.findIndex((item) =>
      getLabel(item).toLowerCase().startsWith(search)
    );
  }, [items, activeIndex, typeaheadBuffer, getLabel]);
  
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    const { key } = event;
    let nextIndex = activeIndex;
    
    // Navigation keys
    switch (key) {
      case 'ArrowDown':
        if (orientation === 'vertical' || orientation === 'grid') {
          event.preventDefault();
          nextIndex = activeIndex + (orientation === 'grid' ? columns : 1);
        }
        break;
        
      case 'ArrowUp':
        if (orientation === 'vertical' || orientation === 'grid') {
          event.preventDefault();
          nextIndex = activeIndex - (orientation === 'grid' ? columns : 1);
        }
        break;
        
      case 'ArrowRight':
        if (orientation === 'horizontal' || orientation === 'grid') {
          event.preventDefault();
          nextIndex = activeIndex + 1;
        }
        break;
        
      case 'ArrowLeft':
        if (orientation === 'horizontal' || orientation === 'grid') {
          event.preventDefault();
          nextIndex = activeIndex - 1;
        }
        break;
        
      case 'Home':
        event.preventDefault();
        nextIndex = 0;
        break;
        
      case 'End':
        event.preventDefault();
        nextIndex = items.length - 1;
        break;
        
      case 'Enter':
      case ' ':
        event.preventDefault();
        onActivate?.(items[activeIndex], activeIndex);
        return;
        
      default:
        // Typeahead
        if (typeahead && key.length === 1 && !event.ctrlKey && !event.metaKey) {
          const foundIndex = findByTypeahead(key);
          if (foundIndex !== -1) {
            nextIndex = foundIndex;
            setTypeaheadBuffer((prev) => prev + key);
          }
        }
        return;
    }
    
    // Wrap or clamp index
    if (wrap) {
      if (nextIndex < 0) nextIndex = items.length - 1;
      if (nextIndex >= items.length) nextIndex = 0;
    } else {
      nextIndex = Math.max(0, Math.min(items.length - 1, nextIndex));
    }
    
    if (nextIndex !== activeIndex && items[nextIndex]) {
      setActiveIndex(nextIndex);
      onSelect?.(items[nextIndex], nextIndex);
    }
  }, [activeIndex, items, orientation, columns, wrap, typeahead, onSelect, onActivate, findByTypeahead]);
  
  return {
    activeIndex,
    setActiveIndex,
    handleKeyDown,
    getItemProps: (index: number) => ({
      tabIndex: index === activeIndex ? 0 : -1,
      'aria-selected': index === activeIndex,
      onFocus: () => setActiveIndex(index)
    })
  };
}

/**
 * Skip Link Component
 */
export function SkipLink({ targetId, children = 'Skip to main content' }: {
  targetId: string;
  children?: React.ReactNode;
}) {
  const handleClick = (event: React.MouseEvent) => {
    event.preventDefault();
    const target = document.getElementById(targetId);
    if (target) {
      target.focus();
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };
  
  return (
    <a
      href={`#${targetId}`}
      onClick={handleClick}
      className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:top-4 focus:left-4 focus:px-4 focus:py-2 focus:bg-indigo-600 focus:text-white focus:rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
    >
      {children}
    </a>
  );
}

/**
 * Visually Hidden Component
 */
export function VisuallyHidden({ children, as: Component = 'span' }: {
  children: React.ReactNode;
  as?: React.ElementType;
}) {
  return (
    <Component className="sr-only">
      {children}
    </Component>
  );
}

/**
 * Hook for reduced motion preference
 */
export function usePrefersReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    
    const handler = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);
  
  return prefersReducedMotion;
}

/**
 * Hook for high contrast preference
 */
export function usePrefersHighContrast(): boolean {
  const [prefersHighContrast, setPrefersHighContrast] = useState(false);
  
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-contrast: more)');
    setPrefersHighContrast(mediaQuery.matches);
    
    const handler = (event: MediaQueryListEvent) => {
      setPrefersHighContrast(event.matches);
    };
    
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);
  
  return prefersHighContrast;
}

export default {
  announce,
  useAnnounce,
  ariaLabels,
  useUniqueId,
  useAriaIds,
  useAriaDescribedBy,
  useKeyboardNavigation,
  SkipLink,
  VisuallyHidden,
  usePrefersReducedMotion,
  usePrefersHighContrast
};
