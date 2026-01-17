/**
 * TipTap Editor Extensions configuration.
 * 
 * Configures all extensions for rich text editing.
 */

import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import Typography from '@tiptap/extension-typography';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import type { Extensions } from '@tiptap/core';
import type { Doc as YDoc } from 'yjs';
import type { Awareness } from 'y-protocols/awareness';

export interface EditorExtensionsOptions {
  placeholder?: string;
  characterLimit?: number;
  yDoc?: YDoc;
  awareness?: Awareness;
  userName?: string;
  userColor?: string;
  collaborativeMode?: boolean;
}

/**
 * Create editor extensions with optional collaboration support.
 */
export function createEditorExtensions(options: EditorExtensionsOptions = {}): Extensions {
  const {
    placeholder = 'Start writing...',
    characterLimit,
    yDoc,
    awareness,
    userName = 'Anonymous',
    userColor = '#666',
    collaborativeMode = false,
  } = options;

  const extensions: Extensions = [
    // Starter kit includes common extensions
    StarterKit.configure({
      // Disable history if using collaboration (Yjs handles this)
      history: collaborativeMode ? false : undefined,
      // Configure heading levels
      heading: {
        levels: [1, 2, 3, 4, 5, 6],
      },
      // Configure code block
      codeBlock: {
        HTMLAttributes: {
          class: 'code-block',
        },
      },
    }),
    
    // Placeholder text
    Placeholder.configure({
      placeholder,
      emptyEditorClass: 'is-editor-empty',
      emptyNodeClass: 'is-node-empty',
    }),
    
    // Character count (with optional limit)
    CharacterCount.configure({
      limit: characterLimit,
    }),
    
    // Typography improvements (smart quotes, etc.)
    Typography,
    
    // Underline support
    Underline,
    
    // Text alignment
    TextAlign.configure({
      types: ['heading', 'paragraph'],
      alignments: ['left', 'center', 'right', 'justify'],
    }),
    
    // Highlight/mark text
    Highlight.configure({
      multicolor: true,
    }),
    
    // Link support
    Link.configure({
      openOnClick: false,
      HTMLAttributes: {
        class: 'text-link',
        rel: 'noopener noreferrer nofollow',
      },
    }),
    
    // Task lists
    TaskList,
    TaskItem.configure({
      nested: true,
    }),
  ];

  // Add collaboration extensions if Yjs document is provided
  if (collaborativeMode && yDoc) {
    extensions.push(
      Collaboration.configure({
        document: yDoc,
        field: 'content',
      })
    );

    if (awareness) {
      extensions.push(
        CollaborationCursor.configure({
          provider: awareness as any,
          user: {
            name: userName,
            color: userColor,
          },
        })
      );
    }
  }

  return extensions;
}

/**
 * Default keyboard shortcuts reference.
 */
export const KEYBOARD_SHORTCUTS = {
  // Formatting
  bold: 'Mod-b',
  italic: 'Mod-i',
  underline: 'Mod-u',
  strikethrough: 'Mod-Shift-x',
  code: 'Mod-e',
  highlight: 'Mod-Shift-h',
  
  // Headings
  heading1: 'Mod-Alt-1',
  heading2: 'Mod-Alt-2',
  heading3: 'Mod-Alt-3',
  paragraph: 'Mod-Alt-0',
  
  // Lists
  bulletList: 'Mod-Shift-8',
  orderedList: 'Mod-Shift-7',
  taskList: 'Mod-Shift-9',
  
  // Blocks
  blockquote: 'Mod-Shift-b',
  codeBlock: 'Mod-Alt-c',
  horizontalRule: 'Mod-Enter',
  
  // Editing
  undo: 'Mod-z',
  redo: 'Mod-Shift-z',
  selectAll: 'Mod-a',
  
  // Links
  link: 'Mod-k',
  
  // Alignment
  alignLeft: 'Mod-Shift-l',
  alignCenter: 'Mod-Shift-e',
  alignRight: 'Mod-Shift-r',
  alignJustify: 'Mod-Shift-j',
} as const;

/**
 * Formatting button configuration for toolbar.
 */
export const TOOLBAR_BUTTONS = [
  {
    group: 'formatting',
    items: [
      { name: 'bold', label: 'Bold', shortcut: 'Mod+B', icon: 'bold' },
      { name: 'italic', label: 'Italic', shortcut: 'Mod+I', icon: 'italic' },
      { name: 'underline', label: 'Underline', shortcut: 'Mod+U', icon: 'underline' },
      { name: 'strike', label: 'Strikethrough', shortcut: 'Mod+Shift+X', icon: 'strikethrough' },
    ],
  },
  {
    group: 'headings',
    items: [
      { name: 'heading1', label: 'Heading 1', shortcut: 'Mod+Alt+1', icon: 'h1' },
      { name: 'heading2', label: 'Heading 2', shortcut: 'Mod+Alt+2', icon: 'h2' },
      { name: 'heading3', label: 'Heading 3', shortcut: 'Mod+Alt+3', icon: 'h3' },
    ],
  },
  {
    group: 'lists',
    items: [
      { name: 'bulletList', label: 'Bullet List', shortcut: 'Mod+Shift+8', icon: 'list' },
      { name: 'orderedList', label: 'Numbered List', shortcut: 'Mod+Shift+7', icon: 'listOrdered' },
      { name: 'taskList', label: 'Task List', shortcut: 'Mod+Shift+9', icon: 'listTodo' },
    ],
  },
  {
    group: 'blocks',
    items: [
      { name: 'blockquote', label: 'Quote', shortcut: 'Mod+Shift+B', icon: 'quote' },
      { name: 'codeBlock', label: 'Code Block', shortcut: 'Mod+Alt+C', icon: 'code' },
      { name: 'horizontalRule', label: 'Divider', icon: 'minus' },
    ],
  },
  {
    group: 'alignment',
    items: [
      { name: 'alignLeft', label: 'Align Left', icon: 'alignLeft' },
      { name: 'alignCenter', label: 'Align Center', icon: 'alignCenter' },
      { name: 'alignRight', label: 'Align Right', icon: 'alignRight' },
    ],
  },
] as const;
