/**
 * Theme System - T213
 * 
 * Comprehensive theming support including light, dark, sepia, and custom themes.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'sepia' | 'system' | 'custom';

export interface ThemeColors {
  // Background colors
  bgPrimary: string;
  bgSecondary: string;
  bgTertiary: string;
  bgAccent: string;
  
  // Text colors
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textAccent: string;
  
  // UI elements
  border: string;
  borderActive: string;
  
  // Interactive
  buttonPrimary: string;
  buttonPrimaryHover: string;
  buttonSecondary: string;
  buttonSecondaryHover: string;
  
  // Status
  success: string;
  warning: string;
  error: string;
  info: string;
  
  // Editor specific
  editorBg: string;
  editorText: string;
  editorCursor: string;
  editorSelection: string;
  editorLineHighlight: string;
  editorGutter: string;
}

export interface Theme {
  id: string;
  name: string;
  mode: 'light' | 'dark';
  colors: ThemeColors;
  fonts?: {
    editor?: string;
    ui?: string;
  };
}

// Built-in themes
export const THEMES: Record<string, Theme> = {
  light: {
    id: 'light',
    name: 'Light',
    mode: 'light',
    colors: {
      bgPrimary: '#ffffff',
      bgSecondary: '#f9fafb',
      bgTertiary: '#f3f4f6',
      bgAccent: '#eef2ff',
      
      textPrimary: '#111827',
      textSecondary: '#4b5563',
      textMuted: '#9ca3af',
      textAccent: '#4f46e5',
      
      border: '#e5e7eb',
      borderActive: '#4f46e5',
      
      buttonPrimary: '#4f46e5',
      buttonPrimaryHover: '#4338ca',
      buttonSecondary: '#f3f4f6',
      buttonSecondaryHover: '#e5e7eb',
      
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      info: '#3b82f6',
      
      editorBg: '#ffffff',
      editorText: '#1f2937',
      editorCursor: '#4f46e5',
      editorSelection: 'rgba(79, 70, 229, 0.2)',
      editorLineHighlight: 'rgba(0, 0, 0, 0.02)',
      editorGutter: '#f9fafb'
    }
  },
  
  dark: {
    id: 'dark',
    name: 'Dark',
    mode: 'dark',
    colors: {
      bgPrimary: '#111827',
      bgSecondary: '#1f2937',
      bgTertiary: '#374151',
      bgAccent: '#312e81',
      
      textPrimary: '#f9fafb',
      textSecondary: '#d1d5db',
      textMuted: '#6b7280',
      textAccent: '#818cf8',
      
      border: '#374151',
      borderActive: '#818cf8',
      
      buttonPrimary: '#6366f1',
      buttonPrimaryHover: '#4f46e5',
      buttonSecondary: '#374151',
      buttonSecondaryHover: '#4b5563',
      
      success: '#34d399',
      warning: '#fbbf24',
      error: '#f87171',
      info: '#60a5fa',
      
      editorBg: '#1f2937',
      editorText: '#e5e7eb',
      editorCursor: '#818cf8',
      editorSelection: 'rgba(129, 140, 248, 0.3)',
      editorLineHighlight: 'rgba(255, 255, 255, 0.02)',
      editorGutter: '#111827'
    }
  },
  
  sepia: {
    id: 'sepia',
    name: 'Sepia',
    mode: 'light',
    colors: {
      bgPrimary: '#faf6f1',
      bgSecondary: '#f5ebe0',
      bgTertiary: '#edddcb',
      bgAccent: '#e8d8c8',
      
      textPrimary: '#433422',
      textSecondary: '#5c4933',
      textMuted: '#8b7355',
      textAccent: '#8b5a2b',
      
      border: '#ddd0c0',
      borderActive: '#8b5a2b',
      
      buttonPrimary: '#8b5a2b',
      buttonPrimaryHover: '#704721',
      buttonSecondary: '#edddcb',
      buttonSecondaryHover: '#e8d8c8',
      
      success: '#2e7d32',
      warning: '#ed6c02',
      error: '#d32f2f',
      info: '#0288d1',
      
      editorBg: '#faf8f5',
      editorText: '#433422',
      editorCursor: '#8b5a2b',
      editorSelection: 'rgba(139, 90, 43, 0.15)',
      editorLineHighlight: 'rgba(139, 90, 43, 0.05)',
      editorGutter: '#f5ebe0'
    },
    fonts: {
      editor: 'Georgia, serif'
    }
  },
  
  midnight: {
    id: 'midnight',
    name: 'Midnight',
    mode: 'dark',
    colors: {
      bgPrimary: '#0f0f23',
      bgSecondary: '#1a1a2e',
      bgTertiary: '#16213e',
      bgAccent: '#1f4068',
      
      textPrimary: '#e8e8e8',
      textSecondary: '#b8b8b8',
      textMuted: '#666680',
      textAccent: '#00d9ff',
      
      border: '#2a2a4a',
      borderActive: '#00d9ff',
      
      buttonPrimary: '#00d9ff',
      buttonPrimaryHover: '#00b8d4',
      buttonSecondary: '#1a1a2e',
      buttonSecondaryHover: '#16213e',
      
      success: '#00e676',
      warning: '#ffab00',
      error: '#ff5252',
      info: '#448aff',
      
      editorBg: '#0f0f23',
      editorText: '#e8e8e8',
      editorCursor: '#00d9ff',
      editorSelection: 'rgba(0, 217, 255, 0.2)',
      editorLineHighlight: 'rgba(255, 255, 255, 0.02)',
      editorGutter: '#0a0a1a'
    }
  },
  
  forest: {
    id: 'forest',
    name: 'Forest',
    mode: 'dark',
    colors: {
      bgPrimary: '#1a2f1a',
      bgSecondary: '#243524',
      bgTertiary: '#2d402d',
      bgAccent: '#3d5a3d',
      
      textPrimary: '#e8f5e9',
      textSecondary: '#a5d6a7',
      textMuted: '#66bb6a',
      textAccent: '#81c784',
      
      border: '#3d5a3d',
      borderActive: '#81c784',
      
      buttonPrimary: '#4caf50',
      buttonPrimaryHover: '#43a047',
      buttonSecondary: '#2d402d',
      buttonSecondaryHover: '#3d5a3d',
      
      success: '#69f0ae',
      warning: '#ffd54f',
      error: '#ff8a80',
      info: '#80d8ff',
      
      editorBg: '#1a2f1a',
      editorText: '#e8f5e9',
      editorCursor: '#81c784',
      editorSelection: 'rgba(129, 199, 132, 0.2)',
      editorLineHighlight: 'rgba(255, 255, 255, 0.02)',
      editorGutter: '#152215'
    }
  }
};

// Theme store
interface ThemeState {
  currentTheme: ThemeMode;
  customTheme: Theme | null;
  
  // Actions
  setTheme: (theme: ThemeMode) => void;
  setCustomTheme: (theme: Theme) => void;
  getActiveTheme: () => Theme;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      currentTheme: 'system',
      customTheme: null,
      
      setTheme: (theme) => {
        set({ currentTheme: theme });
        applyTheme(theme, get().customTheme);
      },
      
      setCustomTheme: (theme) => {
        set({ customTheme: theme });
        if (get().currentTheme === 'custom') {
          applyTheme('custom', theme);
        }
      },
      
      getActiveTheme: () => {
        const { currentTheme, customTheme } = get();
        
        if (currentTheme === 'custom' && customTheme) {
          return customTheme;
        }
        
        if (currentTheme === 'system') {
          const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
          return THEMES[prefersDark ? 'dark' : 'light'];
        }
        
        return THEMES[currentTheme] || THEMES.light;
      }
    }),
    {
      name: 'tacwrite-theme'
    }
  )
);

// Apply theme to document
function applyTheme(mode: ThemeMode, customTheme: Theme | null) {
  let theme: Theme;
  
  if (mode === 'custom' && customTheme) {
    theme = customTheme;
  } else if (mode === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    theme = THEMES[prefersDark ? 'dark' : 'light'];
  } else {
    theme = THEMES[mode] || THEMES.light;
  }
  
  // Set CSS variables
  const root = document.documentElement;
  
  Object.entries(theme.colors).forEach(([key, value]) => {
    root.style.setProperty(`--color-${camelToKebab(key)}`, value);
  });
  
  // Set dark mode class
  if (theme.mode === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  
  // Set font families
  if (theme.fonts?.editor) {
    root.style.setProperty('--font-editor', theme.fonts.editor);
  }
  if (theme.fonts?.ui) {
    root.style.setProperty('--font-ui', theme.fonts.ui);
  }
  
  // Set meta theme color
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme.colors.bgPrimary);
  }
}

// Helper to convert camelCase to kebab-case
function camelToKebab(str: string): string {
  return str.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

// Listen for system theme changes
if (typeof window !== 'undefined') {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    const state = useThemeStore.getState();
    if (state.currentTheme === 'system') {
      applyTheme('system', state.customTheme);
    }
  });
}

// Initialize theme on load
if (typeof window !== 'undefined') {
  const state = useThemeStore.getState();
  applyTheme(state.currentTheme, state.customTheme);
}

export default useThemeStore;
