/**
 * Main TipTap Editor Component.
 * 
 * Rich text editor with CRDT synchronization and auto-save.
 */

import React, { useEffect, useCallback, useMemo } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { createEditorExtensions } from './extensions';
import { Toolbar } from './Toolbar';
import { AutoSaveProvider, useAutoSaveContext, SaveStatusIndicator } from './AutoSaveProvider';
import { useEditorStore } from '../../stores/editor';
import { useDocumentStore } from '../../stores/document';
import { YjsProvider } from '../../services/sync/yjs-provider';
import type { JSONContent } from '@tiptap/core';

interface EditorProps {
  documentId: string;
  yjsProvider?: YjsProvider;
  readOnly?: boolean;
  className?: string;
  onReady?: () => void;
}

function EditorInner({
  documentId,
  yjsProvider,
  readOnly = false,
  className = '',
  onReady,
}: EditorProps) {
  const { setEditor, setContent, setSelection, updateStats, markDirty } = useEditorStore();
  const { saveContent } = useAutoSaveContext();
  
  // Create extensions
  const extensions = useMemo(() => {
    if (yjsProvider) {
      return createEditorExtensions({
        placeholder: 'Start writing your story...',
        collaborativeMode: true,
        yDoc: yjsProvider.getDoc(),
        awareness: yjsProvider.getAwareness(),
      });
    }
    return createEditorExtensions({
      placeholder: 'Start writing your story...',
    });
  }, [yjsProvider]);

  // Initialize editor
  const editor = useEditor({
    extensions,
    editable: !readOnly,
    autofocus: 'end',
    editorProps: {
      attributes: {
        class: 'prose prose-lg dark:prose-invert max-w-none focus:outline-none min-h-[500px] px-8 py-6',
      },
    },
    onUpdate: ({ editor }) => {
      const json = editor.getJSON();
      const html = editor.getHTML();
      const text = editor.getText();
      
      // Update store
      setContent(json);
      markDirty();
      
      // Calculate stats
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      const characters = text.length;
      updateStats({ wordCount: words, characterCount: characters });
      
      // Trigger auto-save
      saveContent(json, html);
    },
    onSelectionUpdate: ({ editor }) => {
      const { from, to } = editor.state.selection;
      setSelection({ from, to });
    },
  });

  // Store editor reference
  useEffect(() => {
    if (editor) {
      setEditor(editor);
      onReady?.();
    }
    
    return () => {
      setEditor(null);
    };
  }, [editor, setEditor, onReady]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Save shortcut
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        // Force save is handled by AutoSaveProvider
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className={`flex flex-col h-full bg-white dark:bg-gray-950 ${className}`}>
      {/* Toolbar */}
      <Toolbar editor={editor} />
      
      {/* Editor Content */}
      <div className="flex-1 overflow-y-auto">
        <EditorContent 
          editor={editor} 
          className="h-full"
        />
      </div>
      
      {/* Status Bar */}
      <EditorStatusBar />
    </div>
  );
}

/**
 * Editor status bar with word count and save status.
 */
function EditorStatusBar() {
  const { wordCount, characterCount } = useEditorStore();
  
  return (
    <div className="flex items-center justify-between px-4 py-2 border-t border-gray-200 dark:border-gray-800 text-sm text-gray-500 dark:text-gray-400">
      <div className="flex items-center gap-4">
        <span>{wordCount.toLocaleString()} words</span>
        <span>{characterCount.toLocaleString()} characters</span>
      </div>
      <SaveStatusIndicator />
    </div>
  );
}

/**
 * Main Editor component with AutoSave wrapper.
 */
export function Editor(props: EditorProps) {
  return (
    <AutoSaveProvider 
      documentId={props.documentId}
      onSaveError={(error) => console.error('Save error:', error)}
    >
      <EditorInner {...props} />
    </AutoSaveProvider>
  );
}

/**
 * Title editor component for inline editing.
 */
interface TitleEditorProps {
  value: string;
  onChange: (title: string) => void;
  placeholder?: string;
}

export function TitleEditor({ value, onChange, placeholder = 'Untitled' }: TitleEditorProps) {
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  }, [onChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      // Move focus to editor
      const editorElement = document.querySelector('[contenteditable="true"]');
      if (editorElement instanceof HTMLElement) {
        editorElement.focus();
      }
    }
  }, []);

  return (
    <input
      type="text"
      value={value}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      placeholder={placeholder}
      className="w-full text-3xl font-bold text-gray-900 dark:text-white bg-transparent border-none outline-none placeholder-gray-400 dark:placeholder-gray-600"
    />
  );
}
