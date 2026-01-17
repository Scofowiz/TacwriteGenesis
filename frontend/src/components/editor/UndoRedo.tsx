/**
 * Undo/Redo component with keyboard shortcuts.
 * T068: Implement undo/redo with Cmd+Z/Y
 */

import React, { useCallback, useEffect } from 'react';
import { Editor } from '@tiptap/react';
import { Undo2, Redo2 } from 'lucide-react';

interface UndoRedoProps {
  editor: Editor | null;
  className?: string;
}

export const UndoRedo: React.FC<UndoRedoProps> = ({ editor, className = '' }) => {
  const handleUndo = useCallback(() => {
    if (editor?.can().undo()) {
      editor.chain().focus().undo().run();
    }
  }, [editor]);

  const handleRedo = useCallback(() => {
    if (editor?.can().redo()) {
      editor.chain().focus().redo().run();
    }
  }, [editor]);

  // Keyboard shortcuts are handled by TipTap by default
  // This component provides UI buttons and can extend with custom behavior
  useEffect(() => {
    if (!editor) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Cmd/Ctrl + Z for undo
      if ((event.metaKey || event.ctrlKey) && event.key === 'z' && !event.shiftKey) {
        // TipTap handles this natively, but we can add custom logic here
        return;
      }
      // Cmd/Ctrl + Shift + Z or Cmd/Ctrl + Y for redo
      if (
        ((event.metaKey || event.ctrlKey) && event.key === 'z' && event.shiftKey) ||
        ((event.metaKey || event.ctrlKey) && event.key === 'y')
      ) {
        // TipTap handles this natively
        return;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [editor]);

  if (!editor) return null;

  const canUndo = editor.can().undo();
  const canRedo = editor.can().redo();

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <button
        type="button"
        onClick={handleUndo}
        disabled={!canUndo}
        className={`p-2 rounded hover:bg-gray-100 transition-colors ${
          canUndo ? 'text-gray-700' : 'text-gray-300 cursor-not-allowed'
        }`}
        title="Undo (Cmd+Z)"
        aria-label="Undo"
      >
        <Undo2 className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={handleRedo}
        disabled={!canRedo}
        className={`p-2 rounded hover:bg-gray-100 transition-colors ${
          canRedo ? 'text-gray-700' : 'text-gray-300 cursor-not-allowed'
        }`}
        title="Redo (Cmd+Shift+Z)"
        aria-label="Redo"
      >
        <Redo2 className="w-4 h-4" />
      </button>
    </div>
  );
};

/**
 * Hook for undo/redo state and actions.
 */
export function useUndoRedo(editor: Editor | null) {
  const undo = useCallback(() => {
    editor?.chain().focus().undo().run();
  }, [editor]);

  const redo = useCallback(() => {
    editor?.chain().focus().redo().run();
  }, [editor]);

  return {
    undo,
    redo,
    canUndo: editor?.can().undo() ?? false,
    canRedo: editor?.can().redo() ?? false,
  };
}

export default UndoRedo;
