/**
 * Auto-scroll component and hook for editor navigation.
 * T069: Implement auto-scroll on undo
 */

import { useCallback, useEffect, useRef } from 'react';
import { Editor } from '@tiptap/react';

interface AutoScrollOptions {
  /** Scroll behavior */
  behavior?: ScrollBehavior;
  /** Vertical alignment of cursor in viewport */
  block?: ScrollLogicalPosition;
  /** Horizontal alignment */
  inline?: ScrollLogicalPosition;
  /** Margin from viewport edges in pixels */
  margin?: number;
}

const DEFAULT_OPTIONS: AutoScrollOptions = {
  behavior: 'smooth',
  block: 'center',
  inline: 'nearest',
  margin: 100,
};

/**
 * Hook to auto-scroll editor to cursor position.
 */
export function useAutoScroll(editor: Editor | null, options: AutoScrollOptions = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const lastSelectionRef = useRef<{ from: number; to: number } | null>(null);
  const isUndoRedoRef = useRef(false);

  /**
   * Scroll cursor into view.
   */
  const scrollToCursor = useCallback(() => {
    if (!editor) return;

    const { view } = editor;
    const { from } = editor.state.selection;

    // Get DOM position of cursor
    const coords = view.coordsAtPos(from);
    if (!coords) return;

    // Check if cursor is in viewport
    const viewportTop = window.scrollY;
    const viewportBottom = window.scrollY + window.innerHeight;
    const cursorY = coords.top;

    // Scroll if cursor is outside viewport with margin
    if (cursorY < viewportTop + opts.margin! || cursorY > viewportBottom - opts.margin!) {
      window.scrollTo({
        top: cursorY - window.innerHeight / 2,
        behavior: opts.behavior,
      });
    }
  }, [editor, opts.behavior, opts.margin]);

  /**
   * Scroll to a specific DOM element.
   */
  const scrollToElement = useCallback(
    (element: HTMLElement | null) => {
      if (!element) return;

      element.scrollIntoView({
        behavior: opts.behavior,
        block: opts.block,
        inline: opts.inline,
      });
    },
    [opts.behavior, opts.block, opts.inline]
  );

  /**
   * Scroll to a specific position in the document.
   */
  const scrollToPosition = useCallback(
    (pos: number) => {
      if (!editor) return;

      const { view } = editor;
      const coords = view.coordsAtPos(pos);
      if (!coords) return;

      window.scrollTo({
        top: coords.top - window.innerHeight / 2,
        behavior: opts.behavior,
      });
    },
    [editor, opts.behavior]
  );

  // Listen for undo/redo operations and auto-scroll
  useEffect(() => {
    if (!editor) return;

    const handleTransaction = () => {
      const { from, to } = editor.state.selection;
      const lastSelection = lastSelectionRef.current;

      // Detect if this might be an undo/redo (position jumped significantly)
      if (lastSelection) {
        const jumpDistance = Math.abs(from - lastSelection.from);
        
        // If position jumped more than 50 chars, likely an undo/redo
        if (jumpDistance > 50) {
          // Delay scroll to let DOM update
          requestAnimationFrame(() => {
            scrollToCursor();
          });
        }
      }

      lastSelectionRef.current = { from, to };
    };

    editor.on('transaction', handleTransaction);
    return () => {
      editor.off('transaction', handleTransaction);
    };
  }, [editor, scrollToCursor]);

  // Override undo/redo to trigger scroll
  useEffect(() => {
    if (!editor) return;

    const originalUndo = editor.commands.undo;
    const originalRedo = editor.commands.redo;

    // Wrap undo command
    editor.commands.undo = () => {
      isUndoRedoRef.current = true;
      const result = originalUndo.call(editor.commands);
      requestAnimationFrame(() => {
        scrollToCursor();
        isUndoRedoRef.current = false;
      });
      return result;
    };

    // Wrap redo command
    editor.commands.redo = () => {
      isUndoRedoRef.current = true;
      const result = originalRedo.call(editor.commands);
      requestAnimationFrame(() => {
        scrollToCursor();
        isUndoRedoRef.current = false;
      });
      return result;
    };

    return () => {
      editor.commands.undo = originalUndo;
      editor.commands.redo = originalRedo;
    };
  }, [editor, scrollToCursor]);

  return {
    scrollToCursor,
    scrollToElement,
    scrollToPosition,
    isUndoRedo: isUndoRedoRef.current,
  };
}

/**
 * Component wrapper for auto-scroll functionality.
 */
interface AutoScrollProps {
  editor: Editor | null;
  children: React.ReactNode;
  options?: AutoScrollOptions;
}

export const AutoScroll: React.FC<AutoScrollProps> = ({ editor, children, options }) => {
  useAutoScroll(editor, options);
  return <>{children}</>;
};

export default AutoScroll;
