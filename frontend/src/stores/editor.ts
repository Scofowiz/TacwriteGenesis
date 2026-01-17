/**
 * Editor store for TipTap editor state management.
 */

import { create } from 'zustand';
import { devtools, subscribeWithSelector } from 'zustand/middleware';
import type { Editor } from '@tiptap/react';
import type { JSONContent } from '@tiptap/core';

interface TextSelection {
  from: number;
  to: number;
  text: string;
  isEmpty: boolean;
}

interface EditorStats {
  wordCount: number;
  characterCount: number;
  paragraphCount: number;
  sentenceCount: number;
  readingTimeMinutes: number;
}

interface EditorState {
  // Editor instance
  editor: Editor | null;
  
  // Content state
  content: JSONContent | null;
  isDirty: boolean;
  lastSavedAt: Date | null;
  
  // Selection state
  selection: TextSelection | null;
  
  // Statistics
  stats: EditorStats;
  
  // UI state
  isFullscreen: boolean;
  isFocusMode: boolean;
  showToolbar: boolean;
  showSidebar: boolean;
  
  // Actions
  setEditor: (editor: Editor | null) => void;
  setContent: (content: JSONContent | null) => void;
  setDirty: (isDirty: boolean) => void;
  markSaved: () => void;
  setSelection: (selection: TextSelection | null) => void;
  updateStats: (stats: Partial<EditorStats>) => void;
  toggleFullscreen: () => void;
  toggleFocusMode: () => void;
  toggleToolbar: () => void;
  toggleSidebar: () => void;
  resetEditor: () => void;
}

const initialStats: EditorStats = {
  wordCount: 0,
  characterCount: 0,
  paragraphCount: 0,
  sentenceCount: 0,
  readingTimeMinutes: 0,
};

const initialState = {
  editor: null,
  content: null,
  isDirty: false,
  lastSavedAt: null,
  selection: null,
  stats: initialStats,
  isFullscreen: false,
  isFocusMode: false,
  showToolbar: true,
  showSidebar: true,
};

export const useEditorStore = create<EditorState>()(
  devtools(
    subscribeWithSelector((set, get) => ({
      ...initialState,

      setEditor: editor =>
        set({ editor }, false, 'editor/setEditor'),

      setContent: content =>
        set({ content, isDirty: true }, false, 'editor/setContent'),

      setDirty: isDirty =>
        set({ isDirty }, false, 'editor/setDirty'),

      markSaved: () =>
        set(
          { isDirty: false, lastSavedAt: new Date() },
          false,
          'editor/markSaved'
        ),

      setSelection: selection =>
        set({ selection }, false, 'editor/setSelection'),

      updateStats: stats =>
        set(
          state => ({
            stats: { ...state.stats, ...stats },
          }),
          false,
          'editor/updateStats'
        ),

      toggleFullscreen: () =>
        set(
          state => ({ isFullscreen: !state.isFullscreen }),
          false,
          'editor/toggleFullscreen'
        ),

      toggleFocusMode: () =>
        set(
          state => ({
            isFocusMode: !state.isFocusMode,
            showToolbar: state.isFocusMode, // Show toolbar when exiting focus mode
            showSidebar: state.isFocusMode, // Show sidebar when exiting focus mode
          }),
          false,
          'editor/toggleFocusMode'
        ),

      toggleToolbar: () =>
        set(
          state => ({ showToolbar: !state.showToolbar }),
          false,
          'editor/toggleToolbar'
        ),

      toggleSidebar: () =>
        set(
          state => ({ showSidebar: !state.showSidebar }),
          false,
          'editor/toggleSidebar'
        ),

      resetEditor: () =>
        set(initialState, false, 'editor/resetEditor'),
    })),
    { name: 'EditorStore' }
  )
);

// Selectors
export const selectEditor = (state: EditorState) => state.editor;
export const selectContent = (state: EditorState) => state.content;
export const selectIsDirty = (state: EditorState) => state.isDirty;
export const selectLastSavedAt = (state: EditorState) => state.lastSavedAt;
export const selectSelection = (state: EditorState) => state.selection;
export const selectStats = (state: EditorState) => state.stats;
export const selectIsFullscreen = (state: EditorState) => state.isFullscreen;
export const selectIsFocusMode = (state: EditorState) => state.isFocusMode;
export const selectShowToolbar = (state: EditorState) => state.showToolbar;
export const selectShowSidebar = (state: EditorState) => state.showSidebar;

// Helper to calculate reading time from word count
export const calculateReadingTime = (wordCount: number): number => {
  const wordsPerMinute = 200;
  return Math.ceil(wordCount / wordsPerMinute);
};

// Helper to calculate speaking time from word count
export const calculateSpeakingTime = (wordCount: number): number => {
  const wordsPerMinute = 150;
  return Math.ceil(wordCount / wordsPerMinute);
};
